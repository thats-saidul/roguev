// server/src/routes/admin/order.routes.js
import { Router } from "express";
import { pool, withTransaction } from "../../config/db.js";
import { validate } from "../../middleware/validate.js";
import { HttpError } from "../../utils/httpError.js";
import { round2, paymentStatus } from "../../utils/helpers.js";
import {
  manualOrderSchema,
  statusSchema,
  shippingSchema,
  paymentSchema,
} from "../../validators/schemas.js";
import { findOrCreateCustomer } from "../../services/customer.service.js";
import {
  buildOrderLines,
  insertOrder,
  changeOrderStatus,
  markReturnReceived,
  buildOrderFilters,
} from "../../services/order.service.js";

const router = Router();
const PAGE_SIZE = 20;

// GET /api/admin/orders?status=&source=&search=&from=&to=&page=
router.get("/orders", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const { whereSql, params } = buildOrderFilters(req.query);

  const [orders] = await pool.query(
    `SELECT o.id, o.order_no, o.source, o.status, o.shipping_name, o.shipping_phone, o.total, o.due_amount,
            o.payment_status, o.courier_name, o.tracking_id, o.created_at
     FROM orders o ${whereSql}
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE],
  );
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM orders o ${whereSql}`,
    params,
  );

  res.json({
    orders,
    pagination: {
      page,
      pageSize: PAGE_SIZE,
      total,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    },
  });
});

// GET /api/admin/orders/:id
router.get("/orders/:id", async (req, res) => {
  const [[order]] = await pool.query(
    `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone
     FROM orders o JOIN customers c ON c.id = o.customer_id
     WHERE o.id = ?`,
    [req.params.id],
  );
  if (!order) throw new HttpError(404, "Order not found");

  const [items] = await pool.query(
    "SELECT * FROM order_items WHERE order_id = ?",
    [order.id],
  );
  const [history] = await pool.query(
    `SELECT h.*, u.name AS changed_by_name
     FROM order_status_history h
     LEFT JOIN users u ON u.id = h.changed_by
     WHERE h.order_id = ?
     ORDER BY h.created_at, h.id`,
    [order.id],
  );

  // Past behaviour of this customer helps spot fake orders
  const [[customerStats]] = await pool.query(
    `SELECT COUNT(*) AS total_orders,
            COALESCE(SUM(status = 'delivered'), 0) AS delivered,
            COALESCE(SUM(status = 'returned'), 0) AS returned,
            COALESCE(SUM(status = 'cancelled'), 0) AS cancelled
     FROM orders WHERE customer_id = ?`,
    [order.customer_id],
  );

  res.json({ order: { ...order, items, history }, customerStats });
});

// POST /api/admin/orders - add a Facebook / Instagram / phone order manually
router.post("/orders", validate(manualOrderSchema), async (req, res) => {
  const b = req.body;
  const order = await withTransaction(async (conn) => {
    const customerId = await findOrCreateCustomer(conn, {
      name: b.customerName,
      phone: b.customerPhone,
      address: b.shippingAddress,
    });
    const { lines, subtotal } = await buildOrderLines(conn, b.items);
    const created = await insertOrder(conn, {
      customerId,
      source: b.source,
      shippingName: b.customerName,
      shippingPhone: b.customerPhone,
      shippingAddress: b.shippingAddress,
      lines,
      subtotal,
      deliveryCharge: b.deliveryCharge,
      discount: b.discount,
      paidAmount: b.paidAmount,
      paymentMethod: b.paymentMethod,
      note: b.note,
      createdBy: req.user.id,
    });

    // Already confirmed in Messenger? Confirm now and take stock out immediately.
    if (b.confirmNow) {
      await changeOrderStatus(
        conn,
        created.id,
        { status: "confirmed", note: "Confirmed while creating" },
        req.user.id,
      );
    }
    return created;
  });
  res.status(201).json({ order });
});

// PATCH /api/admin/orders/:id/status
router.patch("/orders/:id/status", validate(statusSchema), async (req, res) => {
  await withTransaction((conn) =>
    changeOrderStatus(conn, Number(req.params.id), req.body, req.user.id),
  );
  res.json({ ok: true });
});

// PATCH /api/admin/orders/:id/return-received
router.patch("/orders/:id/return-received", async (req, res) => {
  await withTransaction((conn) =>
    markReturnReceived(conn, Number(req.params.id), req.user.id),
  );
  res.json({ ok: true });
});

// PATCH /api/admin/orders/:id/shipping
router.patch(
  "/orders/:id/shipping",
  validate(shippingSchema),
  async (req, res) => {
    const [r] = await pool.query(
      "UPDATE orders SET courier_name = ?, tracking_id = ? WHERE id = ?",
      [req.body.courierName, req.body.trackingId || null, req.params.id],
    );
    if (!r.affectedRows) throw new HttpError(404, "Order not found");
    res.json({ ok: true });
  },
);

// PATCH /api/admin/orders/:id/payment
router.patch(
  "/orders/:id/payment",
  validate(paymentSchema),
  async (req, res) => {
    const b = req.body;
    await withTransaction(async (conn) => {
      const [[order]] = await conn.query(
        "SELECT subtotal, payment_method FROM orders WHERE id = ? FOR UPDATE",
        [req.params.id],
      );
      if (!order) throw new HttpError(404, "Order not found");

      const total = round2(order.subtotal + b.deliveryCharge - b.discount);
      if (total < 0)
        throw new HttpError(400, "Discount is larger than the order total");
      if (b.paidAmount > total)
        throw new HttpError(400, "Paid amount is larger than the order total");

      await conn.query("UPDATE orders SET ? WHERE id = ?", [
        {
          delivery_charge: b.deliveryCharge,
          discount: b.discount,
          total,
          paid_amount: b.paidAmount,
          due_amount: round2(total - b.paidAmount),
          payment_status: paymentStatus(total, b.paidAmount),
          payment_method: b.paymentMethod || order.payment_method,
        },
        req.params.id,
      ]);
    });
    res.json({ ok: true });
  },
);

export default router;
