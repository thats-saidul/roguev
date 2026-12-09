// server/src/routes/admin/work.routes.js
// Used by employees (and the admin): today's work, without sales or profit numbers.
import { Router } from "express";
import { pool } from "../../config/db.js";
import { HttpError } from "../../utils/httpError.js";
import { dhakaDayStart } from "../../utils/helpers.js";

const router = Router();

// GET /api/admin/work-summary
router.get("/work-summary", async (req, res) => {
  const todayStart = dhakaDayStart();

  const [[counts]] = await pool.query(
    `SELECT
       COALESCE(SUM(status = 'new'), 0) AS to_confirm,
       COALESCE(SUM(status = 'confirmed'), 0) AS to_ship,
       COALESCE(SUM(status = 'shipped'), 0) AS in_transit,
       COALESCE(SUM(status = 'returned' AND return_received = 0), 0) AS returns_to_receive
     FROM orders`,
  );

  const [[mine]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM order_status_history WHERE changed_by = ? AND created_at >= ?) AS status_updates,
       (SELECT COUNT(*) FROM orders WHERE created_by = ? AND source <> 'website' AND created_at >= ?) AS orders_created`,
    [req.user.id, todayStart, req.user.id, todayStart],
  );

  // Oldest first: these customers have waited the longest
  const [waiting] = await pool.query(
    `SELECT id, order_no, source, shipping_name, shipping_phone, total, created_at
     FROM orders WHERE status = 'new' ORDER BY created_at ASC, id ASC LIMIT 10`,
  );

  const [lowStock] = await pool.query(
    `SELECT v.id, v.size, v.color, v.stock, p.id AS product_id, p.name AS product_name
     FROM product_variants v JOIN products p ON p.id = v.product_id
     WHERE v.is_active = 1 AND p.is_active = 1 AND v.stock <= v.low_stock_threshold
     ORDER BY v.stock ASC
     LIMIT 15`,
  );

  res.json({ counts, mine, waiting, lowStock });
});

// GET /api/admin/customer-lookup?phone=01XXXXXXXXX
// New order form: fills in name and address of a returning customer (exact phone only).
router.get("/customer-lookup", async (req, res) => {
  const phone = String(req.query.phone || "").trim();
  if (!/^01[3-9]\d{8}$/.test(phone))
    throw new HttpError(400, "Enter a valid phone number");

  const [[customer]] = await pool.query(
    `SELECT c.id, c.name, c.phone, c.address,
            COUNT(o.id) AS order_count,
            COALESCE(SUM(o.status = 'returned'), 0) AS return_count
     FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
     WHERE c.phone = ?
     GROUP BY c.id, c.name, c.phone, c.address`,
    [phone],
  );
  res.json({ customer: customer || null });
});

export default router;
