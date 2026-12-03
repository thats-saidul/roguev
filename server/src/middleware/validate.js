// server/src/middleware/validate.js
import { HttpError } from "../utils/httpError.js";

// Validates req.body with a Zod schema and replaces it with the cleaned data
export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    throw new HttpError(
      400,
      "Please check the form",
      result.error.flatten().fieldErrors,
    );
  }
  req.body = result.data;
  next();
};
