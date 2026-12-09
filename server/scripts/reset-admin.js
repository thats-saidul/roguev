// server/scripts/reset-admin.js
// Sets the email and password of the ONE admin account from ADMIN_EMAIL and ADMIN_PASSWORD.
// Use it only when the admin password is forgotten. Every admin session is logged out.
// Local: npm run admin:reset     Live: npm run admin:reset:cloud
import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool } from "../src/config/db.js";

async function main() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  const email = (ADMIN_EMAIL || "").trim().toLowerCase();
  const password = ADMIN_PASSWORD || "";

  if (!email || !password)
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in the env file");
  if (
    password.length < 8 ||
    !/[A-Za-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    throw new Error(
      "ADMIN_PASSWORD must be 8+ characters with letters and numbers. In .env files, anything after # is ignored.",
    );
  }

  const [admins] = await pool.query(
    "SELECT id, email FROM users WHERE role = 'admin' ORDER BY id",
  );
  const hash = await bcrypt.hash(password, 10);

  if (admins.length === 0) {
    await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
      [ADMIN_NAME || "RogueV Admin", email, hash],
    );
    console.log(`No admin found. Admin created: ${email}`);
    return;
  }
  if (admins.length > 1) {
    console.warn(
      `Warning: ${admins.length} admin accounts found. Only the first one (${admins[0].email}) is changed.`,
    );
  }

  const admin = admins[0];
  const [[taken]] = await pool.query(
    "SELECT id, role FROM users WHERE email = ? AND id <> ?",
    [email, admin.id],
  );
  if (taken)
    throw new Error(
      `${email} is already used by another account (${taken.role})`,
    );

  await pool.query(
    `UPDATE users SET email = ?, password_hash = ?, is_active = 1, token_version = token_version + 1
     WHERE id = ?`,
    [email, hash, admin.id],
  );
  console.log(`Admin updated: ${email} (password length: ${password.length})`);
}

main()
  .catch((err) => {
    console.error("Admin reset failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
