// server/src/routes/admin/employee.routes.js
// Admin only: create employees, edit them, turn access on/off and reset passwords.
import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "../../config/db.js";
import { validate } from "../../middleware/validate.js";
import {
  employeeCreateSchema,
  employeeUpdateSchema,
  employeePasswordSchema,
} from "../../validators/schemas.js";
import { HttpError } from "../../utils/httpError.js";
import { assertAvailable } from "../../services/auth.service.js";

const router = Router();

const FIELDS = "id, name, email, phone, is_active, last_login_at, created_at";

async function findEmployee(id) {
  const [[row]] = await pool.query(
    `SELECT ${FIELDS} FROM users WHERE id = ? AND role = 'staff'`,
    [id],
  );
  if (!row) throw new HttpError(404, "Employee not found");
  return row;
}

// GET /api/admin/employees
router.get("/employees", async (_req, res) => {
  const [employees] = await pool.query(
    `SELECT ${FIELDS} FROM users WHERE role = 'staff' ORDER BY is_active DESC, name ASC`,
  );
  res.json({ employees });
});

// POST /api/admin/employees  { name, email, phone, password }
router.post("/employees", validate(employeeCreateSchema), async (req, res) => {
  const { name, email, phone, password } = req.body;
  await assertAvailable(pool, { email, phone });

  const hash = await bcrypt.hash(password, 10);
  const [r] = await pool.query(
    "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'staff')",
    [name, email, phone, hash],
  );
  res.status(201).json({ employee: await findEmployee(r.insertId) });
});

// PATCH /api/admin/employees/:id  { name, email, phone, isActive }
router.patch(
  "/employees/:id",
  validate(employeeUpdateSchema),
  async (req, res) => {
    const employee = await findEmployee(req.params.id);
    const { name, email, phone, isActive } = req.body;
    await assertAvailable(pool, { email, phone, exceptId: employee.id });

    const changes = {};
    if (name !== undefined) changes.name = name;
    if (email !== undefined) changes.email = email;
    if (phone !== undefined) changes.phone = phone;
    if (isActive !== undefined) changes.is_active = isActive ? 1 : 0;

    if (Object.keys(changes).length > 0) {
      await pool.query("UPDATE users SET ? WHERE id = ?", [
        changes,
        employee.id,
      ]);
    }
    // Turning access off logs the employee out everywhere at once
    if (isActive === false) {
      await pool.query(
        "UPDATE users SET token_version = token_version + 1 WHERE id = ?",
        [employee.id],
      );
    }
    res.json({ employee: await findEmployee(employee.id) });
  },
);

// POST /api/admin/employees/:id/password  { password }
// For an employee who forgot the password. Their old sessions stop working.
router.post(
  "/employees/:id/password",
  validate(employeePasswordSchema),
  async (req, res) => {
    const employee = await findEmployee(req.params.id);
    const hash = await bcrypt.hash(req.body.password, 10);
    await pool.query(
      "UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?",
      [hash, employee.id],
    );
    res.json({ ok: true });
  },
);

export default router;
