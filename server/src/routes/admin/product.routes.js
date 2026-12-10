// server/src/routes/admin/product.routes.js
import { Router } from "express";
import { pool, withTransaction } from "../../config/db.js";
import { validate } from "../../middleware/validate.js";
import { HttpError } from "../../utils/httpError.js";
import { slugify } from "../../utils/helpers.js";
import { listImages } from "./image.routes.js";
import {
  productSchema,
  productUpdateSchema,
  variantSchema,
  variantUpdateSchema,
  stockAdjustSchema,
} from "../../validators/schemas.js";

const router = Router();

// Inserts one variant and logs its opening stock
async function insertVariant(conn, productId, v, userId) {
  const sku =
    v.sku ||
    `RV${productId}-${v.size}-${v.color}`
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, "");
  const [r] = await conn.query(
    `INSERT INTO product_variants (product_id, sku, size, color, price, stock, low_stock_threshold)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      productId,
      sku,
      v.size,
      v.color,
      v.price ?? null,
      v.stock,
      v.lowStockThreshold,
    ],
  );
  if (v.stock > 0) {
    await conn.query(
      "INSERT INTO stock_movements (variant_id, type, quantity, note, created_by) VALUES (?, ?, ?, ?, ?)",
      [r.insertId, "initial", v.stock, "Initial stock", userId],
    );
  }
  return r.insertId;
}

// GET /api/admin/products
router.get("/products", async (_req, res) => {
  const [products] = await pool.query(
    `SELECT p.id, p.name, p.slug, p.category, p.base_price, p.image_url, p.is_active, p.created_at,
            COUNT(v.id) AS variant_count,
            COALESCE(SUM(v.stock), 0) AS total_stock,
            COALESCE(SUM(CASE WHEN v.is_active = 1 AND v.stock <= v.low_stock_threshold THEN 1 ELSE 0 END), 0) AS low_stock_variants
     FROM products p
     LEFT JOIN product_variants v ON v.product_id = p.id
     GROUP BY p.id, p.name, p.slug, p.category, p.base_price, p.image_url, p.is_active, p.created_at
     ORDER BY p.created_at DESC`,
  );
  res.json({ products });
});

// GET /api/admin/products/:id
router.get("/products/:id", async (req, res) => {
  const [[product]] = await pool.query("SELECT * FROM products WHERE id = ?", [
    req.params.id,
  ]);
  if (!product) throw new HttpError(404, "Product not found");
  const [variants] = await pool.query(
    "SELECT * FROM product_variants WHERE product_id = ? ORDER BY id",
    [product.id],
  );
  const images = await listImages(pool, product.id);
  res.json({ product: { ...product, variants, images } });
});

// POST /api/admin/products
router.post("/products", validate(productSchema), async (req, res) => {
  const b = req.body;
  const product = await withTransaction(async (conn) => {
    const slug = `${slugify(b.name)}-${Date.now().toString(36)}`;
    const [r] = await conn.query(
      `INSERT INTO products (name, slug, description, category, department, base_price, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        b.name,
        slug,
        b.description,
        b.category,
        b.department,
        b.basePrice,
        b.isActive ? 1 : 0,
      ],
    );
    for (const v of b.variants)
      await insertVariant(conn, r.insertId, v, req.user.id);
    return { id: r.insertId, slug };
  });
  res.status(201).json({ product });
});

// PUT /api/admin/products/:id
router.put("/products/:id", validate(productUpdateSchema), async (req, res) => {
  const b = req.body;
  const [r] = await pool.query(
    `UPDATE products
          SET name = ?, description = ?, category = ?, department = ?, base_price = ?, is_active = ?
     WHERE id = ?`,
    [
      b.name,
      b.description,
      b.category,
      b.department,
      b.basePrice,
      b.isActive ? 1 : 0,
      req.params.id,
    ],
  );
  if (!r.affectedRows) throw new HttpError(404, "Product not found");
  res.json({ ok: true });
});

// POST /api/admin/products/:id/variants
router.post(
  "/products/:id/variants",
  validate(variantSchema),
  async (req, res) => {
    const id = await withTransaction((conn) =>
      insertVariant(conn, Number(req.params.id), req.body, req.user.id),
    );
    res.status(201).json({ id });
  },
);

// GET /api/admin/variants?search=
// Used when admin adds products to a manual (Facebook/Instagram) order
router.get("/variants", async (req, res) => {
  const s = `%${String(req.query.search || "").trim()}%`;
  const [variants] = await pool.query(
    `SELECT v.id, v.sku, v.size, v.color, v.stock, COALESCE(v.price, p.base_price) AS price, p.name AS product_name
     FROM product_variants v JOIN products p ON p.id = v.product_id
     WHERE v.is_active = 1 AND p.is_active = 1 AND (p.name LIKE ? OR v.sku LIKE ?)
     ORDER BY p.name, v.color, v.size
     LIMIT 30`,
    [s, s],
  );
  res.json({ variants });
});

// PUT /api/admin/variants/:id
// Updates variant details. Stock is NOT changed here (use the stock endpoint below).
router.put("/variants/:id", validate(variantUpdateSchema), async (req, res) => {
  const b = req.body;
  const fields = {
    size: b.size,
    color: b.color,
    price: b.price ?? null,
    low_stock_threshold: b.lowStockThreshold,
  };
  if (b.sku) fields.sku = b.sku;
  if (b.isActive !== undefined) fields.is_active = b.isActive ? 1 : 0;

  const [r] = await pool.query("UPDATE product_variants SET ? WHERE id = ?", [
    fields,
    req.params.id,
  ]);
  if (!r.affectedRows) throw new HttpError(404, "Variant not found");
  res.json({ ok: true });
});

// POST /api/admin/variants/:id/stock   body: { change: 10 or -2, type: 'restock' | 'adjustment', note }
router.post(
  "/variants/:id/stock",
  validate(stockAdjustSchema),
  async (req, res) => {
    const { change, type, note } = req.body;
    const stock = await withTransaction(async (conn) => {
      // Lock the row so two admins cannot change the same stock at the same time
      const [[v]] = await conn.query(
        "SELECT id, stock FROM product_variants WHERE id = ? FOR UPDATE",
        [req.params.id],
      );
      if (!v) throw new HttpError(404, "Variant not found");
      if (v.stock + change < 0)
        throw new HttpError(
          400,
          `Stock cannot go below 0 (current: ${v.stock})`,
        );

      await conn.query(
        "UPDATE product_variants SET stock = stock + ? WHERE id = ?",
        [change, v.id],
      );
      await conn.query(
        "INSERT INTO stock_movements (variant_id, type, quantity, note, created_by) VALUES (?, ?, ?, ?, ?)",
        [v.id, type, change, note || null, req.user.id],
      );
      return v.stock + change;
    });
    res.json({ stock });
  },
);

// GET /api/admin/variants/:id/movements
router.get("/variants/:id/movements", async (req, res) => {
  const [movements] = await pool.query(
    `SELECT m.*, o.order_no, u.name AS created_by_name
     FROM stock_movements m
     LEFT JOIN orders o ON o.id = m.order_id
     LEFT JOIN users u ON u.id = m.created_by
     WHERE m.variant_id = ?
     ORDER BY m.created_at DESC, m.id DESC
     LIMIT 100`,
    [req.params.id],
  );
  res.json({ movements });
});

export default router;
