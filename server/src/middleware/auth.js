// server/src/middleware/auth.js
import jwt from "jsonwebtoken";
import { HttpError } from "../utils/httpError.js";

// Checks the "Authorization: Bearer <token>" header and puts the user on req.user
export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Please log in");
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, "Session expired, please log in again");
  }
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
