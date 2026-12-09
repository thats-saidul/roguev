// server/src/routes/order.routes.js
import { Router } from "express";
import { pool, withTransaction } from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { checkoutSchema } from "../validators/schemas.js";
import { HttpError } from "../utils/httpError.js";
import {
  buildOrderLines,
  insertOrder,
  attachItems,
  changeOrderStatus,
} from "../services/order.service.js";

const router = Router();

// Only logged-in customers can use these routes
router.use(requireAuth, requireRole("customer"));

// POST /api/orders - website checkout (Cash on Delivery)
router.post("/", validate(checkoutSchema), async (req, res) => {
  const b = req.body;
  const customerId = req.user.customerId;
  if (!customerId) throw new HttpError(400, "Customer profile not found");

  if (!req.user.phoneVerified) {
    throw new HttpError(403, "Please verify your phone number before ordering");
  }

  const deliveryCharge =
    b.deliveryZone === "inside_dhaka"
      ? Number(process.env.DELIVERY_INSIDE_DHAKA || 70)
      : Number(process.env.DELIVERY_OUTSIDE_DHAKA || 130);

  const order = await withTransaction(async (conn) => {
    const { lines, subtotal } = await buildOrderLines(conn, b.items);
    // Save the address. New accounts have no name yet, so take it from the first order.
    await conn.query(
      "UPDATE customers SET address = ?, name = IF(name = '', ?, name) WHERE id = ?",
      [b.shippingAddress, b.shippingName, customerId],
    );
    await conn.query("UPDATE users SET name = ? WHERE id = ? AND name = ''", [
      b.shippingName,
      req.user.id,
    ]);
    return insertOrder(conn, {
      customerId,
      source: "website",
      shippingName: b.shippingName,
      shippingPhone: b.shippingPhone,
      shippingAddress: b.shippingAddress,
      lines,
      subtotal,
      deliveryCharge,
      discount: 0,
      paidAmount: 0,
      paymentMethod: "cod",
      note: b.note,
      createdBy: req.user.id,
    });
  });

  res.status(201).json({ order });
});

// GET /api/orders - the logged-in customer's order history
router.get("/", async (req, res) => {
  const [orders] = await pool.query(
    `SELECT id, order_no, status, total, paid_amount, due_amount, courier_name, tracking_id, created_at
     FROM orders WHERE customer_id = ? ORDER BY created_at DESC`,
    [req.user.customerId],
  );
  res.json({ orders: await attachItems(pool, orders) });
});

// PATCH /api/orders/:id/cancel - customer can cancel only while the order is "new"
router.patch("/:id/cancel", async (req, res) => {
  await withTransaction(async (conn) => {
    const [[order]] = await conn.query(
      "SELECT id, status FROM orders WHERE id = ? AND customer_id = ? FOR UPDATE",
      [req.params.id, req.user.customerId],
    );
    if (!order) throw new HttpError(404, "Order not found");
    if (order.status !== "new") {
      throw new HttpError(
        400,
        "This order can no longer be cancelled. Please contact us.",
      );
    }
    await changeOrderStatus(
      conn,
      order.id,
      { status: "cancelled", note: "Cancelled by customer" },
      req.user.id,
    );
  });
  res.json({ ok: true });
});

export default router;
