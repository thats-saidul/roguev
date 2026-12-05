// server/src/routes/admin/customer.routes.js
import { Router } from "express";
import { pool } from "../../config/db.js";
import { HttpError } from "../../utils/httpError.js";
import { attachItems } from "../../services/order.service.js";

const router = Router();

// GET /api/admin/customers?search=
router.get("/customers", async (req, res) => {
  const search = String(req.query.search || "").trim();
  const params = [];
  let whereSql = "";
  if (search) {
    whereSql = "WHERE c.name LIKE ? OR c.phone LIKE ?";
    params.push(`%${search}%`, `%${search}%`);
  }

  const [customers] = await pool.query(
    `SELECT c.id, c.name, c.phone, c.address, c.created_at, (c.user_id IS NOT NULL) AS has_account,
            COUNT(o.id) AS order_count,
            COALESCE(SUM(CASE WHEN o.status = 'delivered' THEN o.total END), 0) AS total_spent,
            COALESCE(SUM(CASE WHEN o.status = 'returned' THEN 1 ELSE 0 END), 0) AS return_count,
            MAX(o.created_at) AS last_order_at
     FROM customers c
     LEFT JOIN orders o ON o.customer_id = c.id
     ${whereSql}
     GROUP BY c.id, c.name, c.phone, c.address, c.created_at, c.user_id
     ORDER BY last_order_at DESC, c.id DESC
     LIMIT 100`,
    params,
  );
  res.json({ customers });
});

// GET /api/admin/customers/:id - customer details with full order history
router.get("/customers/:id", async (req, res) => {
  const [[customer]] = await pool.query(
    "SELECT * FROM customers WHERE id = ?",
    [req.params.id],
  );
  if (!customer) throw new HttpError(404, "Customer not found");

  const [orders] = await pool.query(
    `SELECT id, order_no, source, status, total, due_amount, created_at
     FROM orders WHERE customer_id = ? ORDER BY created_at DESC`,
    [customer.id],
  );
  res.json({ customer, orders: await attachItems(pool, orders) });
});

export default router;
