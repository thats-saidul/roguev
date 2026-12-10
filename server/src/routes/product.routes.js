// server/src/routes/product.routes.js
import { Router } from "express";
import { pool } from "../config/db.js";
import { HttpError } from "../utils/httpError.js";

const router = Router();

// GET /api/products?search=&category=&department=
// sold_count = units sold in confirmed, shipped or delivered orders (used for "Popular Products")
router.get("/", async (req, res) => {
  const search = String(req.query.search || "").trim();
  const category = String(req.query.category || "").trim();
  const department = String(req.query.department || "").trim();
  const where = ["p.is_active = 1"];
  const params = [];

  if (search) {
    where.push("p.name LIKE ?");
    params.push(`%${search}%`);
  }
  if (category) {
    where.push("p.category = ?");
    params.push(category);
  }
  if (department) {
    where.push("p.department = ?");
    params.push(department);
  }

  const [products] = await pool.query(
    `SELECT p.id, p.name, p.slug, p.category, p.department, p.base_price, p.image_url, p.created_at,
            MIN(COALESCE(v.price, p.base_price)) AS min_price,
            COALESCE(SUM(v.stock), 0) AS total_stock,
            (SELECT COALESCE(SUM(oi.quantity), 0)
               FROM order_items oi
               JOIN orders o ON o.id = oi.order_id
               JOIN product_variants pv ON pv.id = oi.variant_id
              WHERE pv.product_id = p.id
                AND o.status IN ('confirmed', 'shipped', 'delivered')) AS sold_count
     FROM products p
     LEFT JOIN product_variants v ON v.product_id = p.id AND v.is_active = 1
     WHERE ${where.join(" AND ")}
     GROUP BY p.id, p.name, p.slug, p.category, p.department, p.base_price, p.image_url, p.created_at
     ORDER BY p.created_at DESC`,
    params,
  );
  res.json({ products });
});

// GET /api/products/categories
// Must be defined before '/:slug', otherwise "categories" is treated as a slug
router.get("/categories", async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT DISTINCT category FROM products WHERE is_active = 1 AND category <> '' ORDER BY category",
  );
  res.json({ categories: rows.map((r) => r.category) });
});

// GET /api/products/:slug
router.get("/:slug", async (req, res) => {
  const [[product]] = await pool.query(
    "SELECT id, name, slug, description, category, base_price, image_url FROM products WHERE slug = ? AND is_active = 1",
    [req.params.slug],
  );
  if (!product) throw new HttpError(404, "Product not found");

  const [variants] = await pool.query(
    `SELECT id, size, color, sku, COALESCE(price, ?) AS price, stock
     FROM product_variants
     WHERE product_id = ? AND is_active = 1
     ORDER BY id`,
    [product.base_price, product.id],
  );
  // All photos in order; the first one is the cover
  const [images] = await pool.query(
    "SELECT id, url, width, height FROM product_images WHERE product_id = ? ORDER BY sort_order, id",
    [product.id],
  );
  res.json({ product: { ...product, variants, images } });
});

export default router;
