// server/src/routes/auth.routes.js
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool, withTransaction } from "../config/db.js";
import { validate } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import { registerSchema, loginSchema } from "../validators/schemas.js";
import { HttpError } from "../utils/httpError.js";

const router = Router();

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      name: user.name,
      customerId: user.customerId ?? null,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );
}

// Never send password_hash to the client
const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  customerId: u.customerId ?? null,
});

const USER_QUERY = `
  SELECT u.id, u.name, u.email, u.phone, u.role, u.password_hash, c.id AS customerId
  FROM users u LEFT JOIN customers c ON c.user_id = u.id`;

// POST /api/auth/register
router.post("/register", validate(registerSchema), async (req, res) => {
  const { name, email, phone, password } = req.body;

  const user = await withTransaction(async (conn) => {
    const [[emailTaken]] = await conn.query(
      "SELECT id FROM users WHERE email = ?",
      [email],
    );
    if (emailTaken)
      throw new HttpError(409, "This email is already registered");

    const [[customer]] = await conn.query(
      "SELECT id, user_id FROM customers WHERE phone = ?",
      [phone],
    );
    if (customer?.user_id)
      throw new HttpError(409, "This phone number already has an account");

    const hash = await bcrypt.hash(password, 10);
    const [r] = await conn.query(
      "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [name, email, phone, hash, "customer"],
    );

    let customerId;
    if (customer) {
      // Customer already ordered via Facebook/Instagram: link old orders to this new account
      await conn.query(
        "UPDATE customers SET user_id = ?, name = ? WHERE id = ?",
        [r.insertId, name, customer.id],
      );
      customerId = customer.id;
    } else {
      const [c] = await conn.query(
        "INSERT INTO customers (user_id, name, phone) VALUES (?, ?, ?)",
        [r.insertId, name, phone],
      );
      customerId = c.insertId;
    }

    return { id: r.insertId, name, email, phone, role: "customer", customerId };
  });

  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

// POST /api/auth/login
router.post("/login", validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  const [[row]] = await pool.query(`${USER_QUERY} WHERE u.email = ?`, [email]);
  const ok = row && (await bcrypt.compare(password, row.password_hash));
  if (!ok) throw new HttpError(401, "Wrong email or password");
  res.json({ token: signToken(row), user: publicUser(row) });
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req, res) => {
  const [[row]] = await pool.query(`${USER_QUERY} WHERE u.id = ?`, [
    req.user.id,
  ]);
  if (!row) throw new HttpError(404, "User not found");
  res.json({ user: publicUser(row) });
});

export default router;
