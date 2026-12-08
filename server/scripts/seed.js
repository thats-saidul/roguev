// server/scripts/seed.js
import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool } from "../src/config/db.js";

const DEMO_PRODUCTS = [
  {
    name: "Rogue Oversized Tee",
    category: "T-Shirt",
    price: 650,
    variants: [
      ["M", "Black", 12],
      ["L", "Black", 8],
      ["XL", "Black", 3],
      ["M", "White", 10],
      ["L", "White", 2],
    ],
  },
  {
    name: "Street Cargo Pant",
    category: "Pant",
    price: 1450,
    variants: [
      ["30", "Olive", 6],
      ["32", "Olive", 9],
      ["34", "Black", 4],
    ],
  },
  {
    name: "Night Rider Hoodie",
    category: "Hoodie",
    price: 1850,
    variants: [
      ["M", "Charcoal", 5],
      ["L", "Charcoal", 7],
      ["XL", "Maroon", 1],
    ],
  },
];

async function upsertUser({ name, email, phone, password, role }) {
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = VALUES(role)`,
    [name, email.toLowerCase(), phone, hash, role],
  );
  const [[user]] = await pool.query("SELECT id FROM users WHERE email = ?", [
    email.toLowerCase(),
  ]);
  return user.id;
}

async function main() {
  const {
    ADMIN_NAME = "RogueV Admin",
    ADMIN_EMAIL,
    ADMIN_PASSWORD,
  } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD)
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env");

  const adminId = await upsertUser({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    phone: null,
    password: ADMIN_PASSWORD,
    role: "admin",
  });
  console.log(`Admin ready: ${ADMIN_EMAIL}`);

  const customerUserId = await upsertUser({
    name: "Demo Customer",
    email: "customer@roguev.com",
    phone: "01700000000",
    password: "Customer@123",
    role: "customer",
  });
  await pool.query(
    `INSERT INTO customers (user_id, name, phone, address)
     VALUES (?, 'Demo Customer', '01700000000', 'House 1, Road 2, Dhanmondi, Dhaka')
     ON DUPLICATE KEY UPDATE user_id = VALUES(user_id)`,
    [customerUserId],
  );
  console.log("Demo customer ready: customer@roguev.com / Customer@123");

  const [[{ count }]] = await pool.query(
    "SELECT COUNT(*) AS count FROM products",
  );
  if (count > 0) {
    console.log("Products already exist, skipping demo products");
  } else {
    for (const p of DEMO_PRODUCTS) {
      const slug = `${p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
      const image = `https://placehold.co/600x750/111111/FFFFFF?text=${encodeURIComponent(p.name)}`;
      const [r] = await pool.query(
        "INSERT INTO products (name, slug, description, category, department, base_price, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          p.name,
          slug,
          `${p.name} by RogueV. Premium fabric, street-ready fit.`,
          p.category,
          "men",
          p.price,
          image,
        ],
      );
      for (const [size, color, stock] of p.variants) {
        const sku = `RV${r.insertId}-${size}-${color}`.toUpperCase();
        const [v] = await pool.query(
          "INSERT INTO product_variants (product_id, sku, size, color, stock) VALUES (?, ?, ?, ?, ?)",
          [r.insertId, sku, size, color, stock],
        );
        await pool.query(
          "INSERT INTO stock_movements (variant_id, type, quantity, note, created_by) VALUES (?, ?, ?, ?, ?)",
          [v.insertId, "initial", stock, "Seed data", adminId],
        );
      }
    }
    console.log(`${DEMO_PRODUCTS.length} demo products created`);
  }

  await pool.end();
}

main().catch(async (err) => {
  console.error("Seed failed:", err.message);
  await pool.end();
  process.exit(1);
});
