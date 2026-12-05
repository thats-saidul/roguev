// server/src/services/order.service.js
import { HttpError } from "../utils/httpError.js";
import { round2, paymentStatus } from "../utils/helpers.js";

// Allowed status changes: current status -> list of next statuses
export const TRANSITIONS = {
  new: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  returned: [],
  cancelled: [],
};

// Builds order lines using prices from the database.
// Never trust prices sent by the browser.
export async function buildOrderLines(conn, items) {
  // Merge duplicate variants (e.g. same item added twice)
  const merged = new Map();
  for (const it of items)
    merged.set(it.variantId, (merged.get(it.variantId) || 0) + it.quantity);
  const ids = [...merged.keys()];

  const [rows] = await conn.query(
    `SELECT v.id, v.size, v.color, v.stock, v.is_active, COALESCE(v.price, p.base_price) AS price,
            p.name AS product_name, p.is_active AS product_active
     FROM product_variants v JOIN products p ON p.id = v.product_id
     WHERE v.id IN (?)`,
    [ids],
  );
  if (rows.length !== ids.length)
    throw new HttpError(400, "One or more products were not found");

  const lines = rows.map((r) => {
    const quantity = merged.get(r.id);
    if (!r.is_active || !r.product_active)
      throw new HttpError(400, `${r.product_name} is not available now`);
    if (r.stock < quantity) {
      throw new HttpError(
        400,
        `${r.product_name} (${r.size}/${r.color}) - only ${r.stock} left in stock`,
      );
    }
    return {
      variantId: r.id,
      productName: r.product_name,
      size: r.size,
      color: r.color,
      unitPrice: r.price,
      quantity,
      lineTotal: round2(r.price * quantity),
    };
  });

  const subtotal = round2(lines.reduce((sum, l) => sum + l.lineTotal, 0));
  return { lines, subtotal };
}

// Inserts the order, its items and the first history row
export async function insertOrder(conn, o) {
  const total = round2(o.subtotal + o.deliveryCharge - o.discount);
  if (total < 0)
    throw new HttpError(400, "Discount is larger than the order total");
  const paid = round2(o.paidAmount || 0);
  if (paid > total)
    throw new HttpError(400, "Paid amount is larger than the order total");
  const due = round2(total - paid);

  const [r] = await conn.query(
    `INSERT INTO orders (customer_id, source, status, shipping_name, shipping_phone, shipping_address,
       subtotal, delivery_charge, discount, total, paid_amount, due_amount, payment_method, payment_status, note, created_by)
     VALUES (?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      o.customerId,
      o.source,
      o.shippingName,
      o.shippingPhone,
      o.shippingAddress,
      o.subtotal,
      o.deliveryCharge,
      o.discount,
      total,
      paid,
      due,
      o.paymentMethod || "cod",
      paymentStatus(total, paid),
      o.note || null,
      o.createdBy || null,
    ],
  );

  const orderId = r.insertId;
  const orderNo = `RV${String(orderId).padStart(6, "0")}`;
  await conn.query("UPDATE orders SET order_no = ? WHERE id = ?", [
    orderNo,
    orderId,
  ]);

  const values = o.lines.map((l) => [
    orderId,
    l.variantId,
    l.productName,
    l.size,
    l.color,
    l.unitPrice,
    l.quantity,
    l.lineTotal,
  ]);
  await conn.query(
    "INSERT INTO order_items (order_id, variant_id, product_name, size, color, unit_price, quantity, line_total) VALUES ?",
    [values],
  );

  await conn.query(
    "INSERT INTO order_status_history (order_id, from_status, to_status, note, changed_by) VALUES (?, NULL, ?, ?, ?)",
    [orderId, "new", `Order created (${o.source})`, o.createdBy || null],
  );

  return { id: orderId, orderNo, total, due };
}

// direction -1 = take stock out, +1 = put stock back
async function moveStock(conn, items, { orderId, userId, direction, type }) {
  for (const it of items) {
    // Lock the variant row until the transaction ends
    const [[v]] = await conn.query(
      "SELECT id, stock FROM product_variants WHERE id = ? FOR UPDATE",
      [it.variant_id],
    );
    if (!v) throw new HttpError(400, `Variant #${it.variant_id} not found`);

    const change = direction * it.quantity;
    if (v.stock + change < 0) {
      throw new HttpError(
        400,
        `Not enough stock for ${it.product_name} (${it.size}/${it.color}). Available: ${v.stock}`,
      );
    }

    await conn.query(
      "UPDATE product_variants SET stock = stock + ? WHERE id = ?",
      [change, v.id],
    );
    await conn.query(
      "INSERT INTO stock_movements (variant_id, order_id, type, quantity, created_by) VALUES (?, ?, ?, ?, ?)",
      [v.id, orderId, type, change, userId],
    );
  }
}

async function getItems(conn, orderId) {
  const [items] = await conn.query(
    "SELECT variant_id, quantity, product_name, size, color FROM order_items WHERE order_id = ?",
    [orderId],
  );
  return items;
}

async function addHistory(conn, orderId, from, to, note, userId) {
  await conn.query(
    "INSERT INTO order_status_history (order_id, from_status, to_status, note, changed_by) VALUES (?, ?, ?, ?, ?)",
    [orderId, from, to, note || null, userId],
  );
}

// Changes order status and updates stock automatically
export async function changeOrderStatus(conn, orderId, input, userId) {
  const [[order]] = await conn.query(
    "SELECT * FROM orders WHERE id = ? FOR UPDATE",
    [orderId],
  );
  if (!order) throw new HttpError(404, "Order not found");

  const next = input.status;
  if (!TRANSITIONS[order.status].includes(next)) {
    throw new HttpError(
      400,
      `Status cannot change from "${order.status}" to "${next}"`,
    );
  }

  const items = await getItems(conn, orderId);
  const now = new Date();
  const update = { status: next };

  if (next === "confirmed") {
    await moveStock(conn, items, {
      orderId,
      userId,
      direction: -1,
      type: "order_confirmed",
    });
    Object.assign(update, { stock_deducted: 1, confirmed_at: now });
  }

  if (next === "shipped") {
    const courier = input.courierName || order.courier_name;
    if (!courier)
      throw new HttpError(400, "Add a courier name before marking as shipped");
    Object.assign(update, {
      courier_name: courier,
      tracking_id: input.trackingId || order.tracking_id,
      shipped_at: now,
    });
  }

  if (next === "delivered") {
    // Courier collected the COD amount, so the order is fully paid
    Object.assign(update, {
      delivered_at: now,
      paid_amount: order.total,
      due_amount: 0,
      payment_status: "paid",
    });
  }

  if (next === "cancelled") {
    if (order.stock_deducted) {
      await moveStock(conn, items, {
        orderId,
        userId,
        direction: 1,
        type: "order_cancelled",
      });
      update.stock_deducted = 0;
    }
    update.cancelled_at = now;
  }

  if (next === "returned") {
    // If not specified, assume the product is already back in the shop
    const received = input.returnReceived !== false;
    Object.assign(update, {
      returned_at: now,
      return_received: received ? 1 : 0,
    });
    if (received && order.stock_deducted) {
      await moveStock(conn, items, {
        orderId,
        userId,
        direction: 1,
        type: "order_returned",
      });
      update.stock_deducted = 0;
    }
  }

  await conn.query("UPDATE orders SET ? WHERE id = ?", [update, orderId]);
  await addHistory(conn, orderId, order.status, next, input.note, userId);
}

// Called later when a returned parcel actually arrives at the shop
export async function markReturnReceived(conn, orderId, userId) {
  const [[order]] = await conn.query(
    "SELECT * FROM orders WHERE id = ? FOR UPDATE",
    [orderId],
  );
  if (!order) throw new HttpError(404, "Order not found");
  if (order.status !== "returned")
    throw new HttpError(400, "Order is not in returned status");
  if (order.return_received)
    throw new HttpError(400, "Return already received");

  if (order.stock_deducted) {
    const items = await getItems(conn, orderId);
    await moveStock(conn, items, {
      orderId,
      userId,
      direction: 1,
      type: "order_returned",
    });
  }
  await conn.query(
    "UPDATE orders SET return_received = 1, stock_deducted = 0 WHERE id = ?",
    [orderId],
  );
  await addHistory(
    conn,
    orderId,
    "returned",
    "returned",
    "Returned product received in shop",
    userId,
  );
}

// Adds an "items" array to each order in a list
export async function attachItems(db, orders) {
  if (!orders.length) return orders;
  const [items] = await db.query(
    "SELECT * FROM order_items WHERE order_id IN (?)",
    [orders.map((o) => o.id)],
  );
  return orders.map((o) => ({
    ...o,
    items: items.filter((i) => i.order_id === o.id),
  }));
}

// Shared filters for the admin order list and CSV export
export function buildOrderFilters(query) {
  const where = [];
  const params = [];

  if (query.status) {
    where.push("o.status = ?");
    params.push(query.status);
  }
  if (query.source) {
    where.push("o.source = ?");
    params.push(query.source);
  }
  if (query.search) {
    const s = `%${String(query.search).trim()}%`;
    where.push(
      "(o.order_no LIKE ? OR o.shipping_phone LIKE ? OR o.shipping_name LIKE ? OR o.tracking_id LIKE ?)",
    );
    params.push(s, s, s, s);
  }
  if (query.from) {
    where.push("o.created_at >= ?");
    params.push(new Date(`${query.from}T00:00:00+06:00`));
  }
  if (query.to) {
    where.push("o.created_at < ?");
    params.push(
      new Date(new Date(`${query.to}T00:00:00+06:00`).getTime() + 86400000),
    );
  }

  return {
    whereSql: where.length ? `WHERE ${where.join(" AND ")}` : "",
    params,
  };
}
