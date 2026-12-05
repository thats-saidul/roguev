// server/src/routes/admin/report.routes.js
import { Router } from "express";
import { pool } from "../../config/db.js";
import { buildOrderFilters } from "../../services/order.service.js";
import {
  dhakaDateString,
  dhakaDayStart,
  dhakaMonthStart,
  formatDhaka,
  toCsv,
} from "../../utils/helpers.js";

const router = Router();

// GET /api/admin/dashboard
router.get("/dashboard", async (_req, res) => {
  const todayStart = dhakaDayStart();
  const monthStart = dhakaMonthStart();

  const [[summary]] = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN created_at >= ? AND status <> 'cancelled' THEN 1 ELSE 0 END), 0) AS today_orders,
       COALESCE(SUM(CASE WHEN created_at >= ? AND status NOT IN ('cancelled','returned') THEN total END), 0) AS today_sales,
       COALESCE(SUM(CASE WHEN status = 'delivered' AND delivered_at >= ? THEN total END), 0) AS month_delivered_sales,
       COALESCE(SUM(CASE WHEN status IN ('new','confirmed') THEN 1 ELSE 0 END), 0) AS pending_orders,
       COALESCE(SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END), 0) AS in_transit,
       COALESCE(SUM(CASE WHEN status = 'returned' AND returned_at >= ? THEN 1 ELSE 0 END), 0) AS month_returns,
       COALESCE(SUM(CASE WHEN status IN ('confirmed','shipped') THEN due_amount END), 0) AS cod_to_collect
     FROM orders`,
    [todayStart, todayStart, monthStart, monthStart],
  );

  const [statusRows] = await pool.query(
    "SELECT status, COUNT(*) AS count FROM orders GROUP BY status",
  );
  const statusCounts = Object.fromEntries(
    statusRows.map((r) => [r.status, r.count]),
  );

  // Sales for the last 7 days, grouped by Dhaka date
  const days = [];
  for (let i = 6; i >= 0; i--)
    days.push(dhakaDateString(new Date(Date.now() - i * 86400000)));

  const [dayRows] = await pool.query(
    `SELECT DATE_FORMAT(DATE_ADD(created_at, INTERVAL 6 HOUR), '%Y-%m-%d') AS day,
            COUNT(*) AS orders, COALESCE(SUM(total), 0) AS sales
     FROM orders
     WHERE created_at >= ? AND status NOT IN ('cancelled','returned')
     GROUP BY day`,
    [dhakaDayStart(days[0])],
  );
  const byDay = new Map(dayRows.map((r) => [r.day, r]));
  const last7Days = days.map((day) => ({
    day,
    orders: Number(byDay.get(day)?.orders || 0),
    sales: Number(byDay.get(day)?.sales || 0),
  }));

  const [lowStock] = await pool.query(
    `SELECT v.id, v.sku, v.size, v.color, v.stock, v.low_stock_threshold, p.id AS product_id, p.name AS product_name
     FROM product_variants v JOIN products p ON p.id = v.product_id
     WHERE v.is_active = 1 AND p.is_active = 1 AND v.stock <= v.low_stock_threshold
     ORDER BY v.stock ASC
     LIMIT 20`,
  );

  const [recentOrders] = await pool.query(
    `SELECT id, order_no, source, status, shipping_name, total, created_at
     FROM orders ORDER BY created_at DESC, id DESC LIMIT 8`,
  );

  res.json({ summary, statusCounts, last7Days, lowStock, recentOrders });
});

// GET /api/admin/export/orders.csv?status=&source=&search=&from=&to=
router.get("/export/orders.csv", async (req, res) => {
  const { whereSql, params } = buildOrderFilters(req.query);
  const [rows] = await pool.query(
    `SELECT o.order_no, o.created_at, o.source, o.status, o.shipping_name, o.shipping_phone, o.shipping_address,
            (SELECT GROUP_CONCAT(CONCAT(oi.product_name, ' (', oi.size, '/', oi.color, ') x', oi.quantity) SEPARATOR '; ')
               FROM order_items oi WHERE oi.order_id = o.id) AS items,
            o.subtotal, o.delivery_charge, o.discount, o.total, o.paid_amount, o.due_amount,
            o.payment_method, o.payment_status, o.courier_name, o.tracking_id
     FROM orders o ${whereSql}
     ORDER BY o.created_at DESC`,
    params,
  );

  const data = rows.map((r) => ({
    ...r,
    created_at: formatDhaka(r.created_at),
  }));
  const csv = toCsv(data, [
    { key: "order_no", label: "Order No" },
    { key: "created_at", label: "Date" },
    { key: "source", label: "Source" },
    { key: "status", label: "Status" },
    { key: "shipping_name", label: "Customer" },
    { key: "shipping_phone", label: "Phone" },
    { key: "shipping_address", label: "Address" },
    { key: "items", label: "Items" },
    { key: "subtotal", label: "Subtotal" },
    { key: "delivery_charge", label: "Delivery" },
    { key: "discount", label: "Discount" },
    { key: "total", label: "Total" },
    { key: "paid_amount", label: "Paid" },
    { key: "due_amount", label: "Due (COD)" },
    { key: "payment_method", label: "Payment Method" },
    { key: "payment_status", label: "Payment Status" },
    { key: "courier_name", label: "Courier" },
    { key: "tracking_id", label: "Tracking ID" },
  ]);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="roguev-orders-${dhakaDateString()}.csv"`,
  );
  res.send(csv);
});

// GET /api/admin/export/stock.csv
router.get("/export/stock.csv", async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT p.name AS product, p.category, v.sku, v.size, v.color, COALESCE(v.price, p.base_price) AS price,
            v.stock, v.low_stock_threshold, IF(v.stock <= v.low_stock_threshold, 'LOW', '') AS alert
     FROM product_variants v JOIN products p ON p.id = v.product_id
     WHERE v.is_active = 1
     ORDER BY p.name, v.color, v.size`,
  );

  const csv = toCsv(rows, [
    { key: "product", label: "Product" },
    { key: "category", label: "Category" },
    { key: "sku", label: "SKU" },
    { key: "size", label: "Size" },
    { key: "color", label: "Color" },
    { key: "price", label: "Price" },
    { key: "stock", label: "Stock" },
    { key: "low_stock_threshold", label: "Low Stock Limit" },
    { key: "alert", label: "Alert" },
  ]);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="roguev-stock-${dhakaDateString()}.csv"`,
  );
  res.send(csv);
});

export default router;
