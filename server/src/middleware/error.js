// server/src/middleware/error.js
import { HttpError } from "../utils/httpError.js";

export function notFound(req, _res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  if (err.code === "ER_DUP_ENTRY") {
    status = 409;
    message = "This value already exists (duplicate)";
  }

  // Never show internal error details to users
  if (status >= 500) {
    console.error(err);
    message = "Something went wrong on the server";
  }

  res.status(status).json({ message, details: err.details });
}
