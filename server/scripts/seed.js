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

// Weak passwords are refused, and "#" is a common mistake: in .env files it starts a comment
function checkEnvPassword(value, name) {
  if (
    !value ||
    value.length < 8 ||
    !/[A-Za-z]/.test(value) ||
    !/\d/.test(value)
  ) {
    throw new Error(
      `${name} must be 8+ characters with letters and numbers. In .env files, anything after # is ignored.`,
    );
  }
}

// Creates or updates a demo account (local testing and the portfolio demo)
async function upsertDemoUser({ name, email, phone, password, role }) {
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (name, email, phone, password_hash, role, phone_verified_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = VALUES(role),
       is_active = 1, phone_verified_at = VALUES(phone_verified_at)`,
    [name, email, phone, hash, role, phone ? new Date() : null],
  );
  const [[user]] = await pool.query("SELECT id FROM users WHERE email = ?", [
    email,
  ]);
  return user.id;
}

// There is only ONE admin. It is created here only if none exists yet.
// To change the admin email or password later: the admin's "My account" page,
// or "npm run admin:reset" if the password is forgotten.
async function ensureAdmin() {
  const [[admin]] = await pool.query(
    "SELECT id, email FROM users WHERE role = 'admin' ORDER BY id LIMIT 1",
  );
  if (admin) {
    console.log(`Admin already exists: ${admin.email} (not changed)`);
    return admin.id;
  }

  const {
    ADMIN_NAME = "RogueV Admin",
    ADMIN_EMAIL,
    ADMIN_PASSWORD,
  } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in the env file");
  }
  checkEnvPassword(ADMIN_PASSWORD, "ADMIN_PASSWORD");

  const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const [r] = await pool.query(
    "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, NULL, ?, 'admin')",
    [ADMIN_NAME, ADMIN_EMAIL.trim().toLowerCase(), hash],
  );
  console.log(`Admin created: ${ADMIN_EMAIL}`);
  return r.insertId;
}

async function main() {
  const adminId = await ensureAdmin();

  const customerUserId = await upsertDemoUser({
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

  // Demo employee: only when SEED_DEMO_STAFF=true (keep it off for a real shop)
  if (process.env.SEED_DEMO_STAFF === "true") {
    await upsertDemoUser({
      name: "Demo Employee",
      email: "employee@roguev.com",
      phone: null,
      password: "Employee@123",
      role: "staff",
    });
    console.log("Demo employee ready: employee@roguev.com / Employee@123");
  }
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
