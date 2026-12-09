// server/src/routes/auth.routes.js
import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool, withTransaction } from "../config/db.js";
import { validate } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import {
  registerSchema,
  registerVerifySchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  profileSchema,
} from "../validators/schemas.js";
import { HttpError } from "../utils/httpError.js";
import {
  assertAvailable,
  findUserById,
  findUserByIdentifier,
  publicUser,
  signToken,
} from "../services/auth.service.js";
import {
  OTP_RESEND_SECONDS,
  OTP_TTL_MINUTES,
  checkOtp,
  consumeOtp,
  createOtp,
  sendOtpSms,
  showCodeInResponse,
} from "../services/otp.service.js";

const router = Router();

const session = (user) => ({ token: signToken(user), user: publicUser(user) });
const codeInfo = {
  expiresIn: OTP_TTL_MINUTES * 60,
  resendIn: OTP_RESEND_SECONDS,
};

// ---------- Registration (customers only) ----------

// POST /api/auth/register  { phone, email, password }
// Checks the data and sends a code to the phone. Nothing is saved as an account yet.
router.post("/register", validate(registerSchema), async (req, res) => {
  const { phone, email, password } = req.body;
  await assertAvailable(pool, { email, phone });

  const passwordHash = await bcrypt.hash(password, 10);
  const code = await createOtp(pool, {
    purpose: "register",
    target: phone,
    payload: { email, passwordHash },
  });
  await sendOtpSms(phone, code);

  res.status(202).json({
    phone,
    ...codeInfo,
    ...(showCodeInResponse() ? { devCode: code } : {}),
  });
});

// POST /api/auth/register/verify  { phone, code }
// Creates the customer account after the phone code is correct, then logs the user in.
router.post(
  "/register/verify",
  validate(registerVerifySchema),
  async (req, res) => {
    const { phone, code } = req.body;
    const otp = await checkOtp(pool, {
      purpose: "register",
      target: phone,
      code,
    });
    const { email, passwordHash } = JSON.parse(otp.payload || "{}");
    if (!email || !passwordHash) {
      throw new HttpError(400, "Please fill in the registration form again");
    }

    const user = await withTransaction(async (conn) => {
      await consumeOtp(conn, otp.id);
      await assertAvailable(conn, { email, phone });

      // Someone may have ordered before by phone or Facebook: reuse that customer and their old orders
      const [[customer]] = await conn.query(
        "SELECT id, name, user_id FROM customers WHERE phone = ? FOR UPDATE",
        [phone],
      );
      const name = customer?.name || "";

      const [r] = await conn.query(
        `INSERT INTO users (name, email, phone, password_hash, role, phone_verified_at, last_login_at)
       VALUES (?, ?, ?, ?, 'customer', ?, ?)`,
        [name, email, phone, passwordHash, new Date(), new Date()],
      );

      if (customer) {
        await conn.query("UPDATE customers SET user_id = ? WHERE id = ?", [
          r.insertId,
          customer.id,
        ]);
      } else {
        await conn.query(
          "INSERT INTO customers (user_id, name, phone) VALUES (?, ?, ?)",
          [r.insertId, name, phone],
        );
      }
      return findUserById(conn, r.insertId);
    });

    res.status(201).json(session(user));
  },
);

// ---------- Login ----------

// POST /api/auth/login  { identifier (email or phone), password }
router.post("/login", validate(loginSchema), async (req, res) => {
  const { identifier, password } = req.body;
  const user = await findUserByIdentifier(pool, identifier);
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) throw new HttpError(401, "Wrong email/phone or password");
  if (!user.is_active) {
    throw new HttpError(
      403,
      "This account has been disabled. Please contact the admin.",
    );
  }

  await pool.query("UPDATE users SET last_login_at = ? WHERE id = ?", [
    new Date(),
    user.id,
  ]);
  res.json(session(user));
});

// ---------- Forgot password (customers, by phone code) ----------
// Employees and the admin do not use this: the admin resets employee passwords,
// and the admin account is reset with "npm run admin:reset".

const RESET_SENT =
  "If this account exists, a code has been sent to its phone number.";

// POST /api/auth/password/forgot  { identifier }
router.post(
  "/password/forgot",
  validate(forgotPasswordSchema),
  async (req, res) => {
    const user = await findUserByIdentifier(pool, req.body.identifier);

    // Same answer whether the account exists or not, so nobody can test which emails are registered
    if (user && user.role === "customer" && user.is_active && user.phone) {
      const code = await createOtp(pool, {
        purpose: "reset_password",
        target: user.phone,
        userId: user.id,
      });
      await sendOtpSms(user.phone, code);
    }
    res.json({ message: RESET_SENT, ...codeInfo });
  },
);

// POST /api/auth/password/reset  { identifier, code, password }
router.post(
  "/password/reset",
  validate(resetPasswordSchema),
  async (req, res) => {
    const { identifier, code, password } = req.body;
    const user = await findUserByIdentifier(pool, identifier);
    if (!user || user.role !== "customer" || !user.phone || !user.is_active) {
      throw new HttpError(
        400,
        "The code has expired. Please ask for a new code.",
      );
    }

    const otp = await checkOtp(pool, {
      purpose: "reset_password",
      target: user.phone,
      code,
    });
    const hash = await bcrypt.hash(password, 10);

    const updated = await withTransaction(async (conn) => {
      await consumeOtp(conn, otp.id);
      // token_version + 1 logs out every other device
      await conn.query(
        `UPDATE users SET password_hash = ?, token_version = token_version + 1,
         phone_verified_at = COALESCE(phone_verified_at, ?), last_login_at = ?
       WHERE id = ?`,
        [hash, new Date(), new Date(), user.id],
      );
      return findUserById(conn, user.id);
    });

    res.json(session(updated));
  },
);

// ---------- Logged-in user ----------

// GET /api/auth/me
router.get("/me", requireAuth, async (req, res) => {
  const user = await findUserById(pool, req.user.id);
  if (!user) throw new HttpError(404, "User not found");
  res.json({ user: publicUser(user) });
});

// PATCH /api/auth/me  { name, email, currentPassword }
// Employees can change their name only. Their email is managed by the admin.
router.patch("/me", requireAuth, validate(profileSchema), async (req, res) => {
  const { name, email, currentPassword } = req.body;
  const user = await findUserById(pool, req.user.id);

  const emailChanged = email !== user.email;
  if (emailChanged) {
    if (user.role === "staff") {
      throw new HttpError(403, "Please ask the admin to change your email");
    }
    const ok = await bcrypt.compare(currentPassword, user.password_hash);
    if (!ok) throw new HttpError(400, "Current password is wrong");
    await assertAvailable(pool, { email, exceptId: user.id });
  }

  await pool.query("UPDATE users SET name = ?, email = ? WHERE id = ?", [
    name,
    email,
    user.id,
  ]);
  if (user.customerId) {
    await pool.query("UPDATE customers SET name = ? WHERE id = ?", [
      name,
      user.customerId,
    ]);
  }

  res.json({ user: publicUser(await findUserById(pool, user.id)) });
});

// POST /api/auth/change-password  { currentPassword, newPassword }
// Returns a new token: this device stays logged in, other devices are logged out.
router.post(
  "/change-password",
  requireAuth,
  validate(changePasswordSchema),
  async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await findUserById(pool, req.user.id);

    const ok = await bcrypt.compare(currentPassword, user.password_hash);
    if (!ok) throw new HttpError(400, "Current password is wrong");
    if (currentPassword === newPassword) {
      throw new HttpError(
        400,
        "New password must be different from the current one",
      );
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      "UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?",
      [hash, user.id],
    );
    res.json(session(await findUserById(pool, user.id)));
  },
);

export default router;
