// server/src/services/auth.service.js
import jwt from "jsonwebtoken";
import { HttpError } from "../utils/httpError.js";

const BD_PHONE = /^01[3-9]\d{8}$/;

// Same rules as the phone validator: "+880 1712-345678" -> "01712345678"
export const normalizePhone = (value) =>
  String(value || "")
    .replace(/[\s-]/g, "")
    .replace(/^\+?88(?=01)/, "");

// The token only says who the user is. Role and status are read from the database on every request.
export function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, tv: user.token_version ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );
}

// Never send password_hash or internal fields to the browser
export const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  customerId: u.customerId ?? null,
  phoneVerified: Boolean(u.phone_verified_at),
});

const USER_SELECT = `
  SELECT u.id, u.name, u.email, u.phone, u.role, u.password_hash, u.is_active,
         u.phone_verified_at, u.token_version, c.id AS customerId
  FROM users u LEFT JOIN customers c ON c.user_id = u.id`;

export async function findUserById(db, id) {
  const [[row]] = await db.query(`${USER_SELECT} WHERE u.id = ?`, [id]);
  return row || null;
}

// Login and password reset accept either an email or a BD phone number
export async function findUserByIdentifier(db, identifier) {
  const text = String(identifier || "").trim();
  const phone = normalizePhone(text);
  if (BD_PHONE.test(phone)) {
    const [[row]] = await db.query(`${USER_SELECT} WHERE u.phone = ?`, [phone]);
    return row || null;
  }
  const [[row]] = await db.query(`${USER_SELECT} WHERE u.email = ?`, [
    text.toLowerCase(),
  ]);
  return row || null;
}

// Throws a clear message when the email or phone is already used by another account
export async function assertAvailable(db, { email, phone, exceptId = 0 }) {
  if (email) {
    const [[row]] = await db.query(
      "SELECT id FROM users WHERE email = ? AND id <> ?",
      [email, exceptId],
    );
    if (row)
      throw new HttpError(409, "This email is already used by another account");
  }
  if (phone) {
    const [[row]] = await db.query(
      "SELECT id FROM users WHERE phone = ? AND id <> ?",
      [phone, exceptId],
    );
    if (row)
      throw new HttpError(
        409,
        "This phone number already has an account. Please log in.",
      );
  }
}
