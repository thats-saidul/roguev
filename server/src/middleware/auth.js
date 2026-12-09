// server/src/middleware/auth.js
import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";
import { HttpError } from "../utils/httpError.js";

// Checks the "Authorization: Bearer <token>" header, then loads the user from the database.
// Reading the database every time means a disabled employee or a changed password
// takes effect at once, even if an old token is still saved in a browser.
export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Please log in");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, "Session expired, please log in again");
  }

  const [[user]] = await pool.query(
    `SELECT u.id, u.name, u.role, u.is_active, u.token_version, u.phone_verified_at, c.id AS customerId
     FROM users u LEFT JOIN customers c ON c.user_id = u.id
     WHERE u.id = ?`,
    [payload.id],
  );
  if (!user || (payload.tv ?? 0) !== user.token_version) {
    throw new HttpError(401, "Session expired, please log in again");
  }
  if (!user.is_active) {
    throw new HttpError(
      401,
      "This account has been disabled. Please contact the admin.",
    );
  }

  req.user = {
    id: user.id,
    name: user.name,
    role: user.role,
    customerId: user.customerId ?? null,
    phoneVerified: Boolean(user.phone_verified_at),
  };
  next();
}

// Allows the request only if the logged-in user has one of the given roles
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new HttpError(403, "You do not have permission");
    }
    next();
  };
}
