// server/src/services/otp.service.js
import crypto from "node:crypto";
import { HttpError } from "../utils/httpError.js";
import { sendSms } from "./sms.service.js";

export const OTP_TTL_MINUTES = 5;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_SECONDS = 60;
const MAX_CODES_PER_HOUR = 5;

const hashCode = (code) =>
  crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(String(code))
    .digest("hex");

// Test helper: when true, the registration code is also returned to the browser.
// Keep it false for a real shop.
export const showCodeInResponse = () =>
  process.env.OTP_DEV_SHOW_CODE === "true";

// Creates a new 6-digit code for (purpose, target) and returns it.
// Limits: one code per 60 seconds and 5 codes per hour for the same phone.
export async function createOtp(
  db,
  { purpose, target, userId = null, payload = null },
) {
  const now = Date.now();
  const [[recent]] = await db.query(
    `SELECT COUNT(*) AS total, MAX(created_at) AS last_at
     FROM otp_codes WHERE purpose = ? AND target = ? AND created_at >= ?`,
    [purpose, target, new Date(now - 60 * 60 * 1000)],
  );

  if (recent.last_at) {
    const waitMs =
      OTP_RESEND_SECONDS * 1000 - (now - new Date(recent.last_at).getTime());
    if (waitMs > 0) {
      throw new HttpError(
        429,
        `Please wait ${Math.ceil(waitMs / 1000)} seconds before asking for a new code`,
      );
    }
  }
  if (recent.total >= MAX_CODES_PER_HOUR) {
    throw new HttpError(
      429,
      "Too many codes requested. Please try again after one hour.",
    );
  }

  // Older codes for the same phone stop working
  await db.query(
    "UPDATE otp_codes SET used_at = ? WHERE purpose = ? AND target = ? AND used_at IS NULL",
    [new Date(now), purpose, target],
  );

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await db.query(
    `INSERT INTO otp_codes (purpose, target, user_id, code_hash, payload, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      purpose,
      target,
      userId,
      hashCode(code),
      payload ? JSON.stringify(payload) : null,
      new Date(now + OTP_TTL_MINUTES * 60 * 1000),
      new Date(now),
    ],
  );
  return code;
}

export async function sendOtpSms(phone, code) {
  await sendSms(
    phone,
    `Your RogueV code is ${code}. It is valid for ${OTP_TTL_MINUTES} minutes. Do not share it with anyone.`,
  );
}

// Checks the latest code. Wrong tries are counted (outside any transaction, so they are saved).
// Returns the code row when correct. Call consumeOtp() inside the transaction that uses it.
export async function checkOtp(db, { purpose, target, code }) {
  const [[row]] = await db.query(
    `SELECT * FROM otp_codes
     WHERE purpose = ? AND target = ? AND used_at IS NULL
     ORDER BY id DESC LIMIT 1`,
    [purpose, target],
  );
  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    throw new HttpError(
      400,
      "The code has expired. Please ask for a new code.",
    );
  }
  if (row.attempts >= OTP_MAX_ATTEMPTS) {
    throw new HttpError(
      400,
      "Too many wrong tries. Please ask for a new code.",
    );
  }

  const ok = crypto.timingSafeEqual(
    Buffer.from(hashCode(code)),
    Buffer.from(row.code_hash),
  );
  if (!ok) {
    await db.query(
      "UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?",
      [row.id],
    );
    const left = OTP_MAX_ATTEMPTS - row.attempts - 1;
    throw new HttpError(
      400,
      left > 0
        ? `Wrong code. ${left} ${left === 1 ? "try" : "tries"} left.`
        : "Too many wrong tries. Please ask for a new code.",
    );
  }
  return row;
}

// Marks the code as used. Fails if it was already used (for example, two clicks at once).
export async function consumeOtp(conn, id) {
  const [r] = await conn.query(
    "UPDATE otp_codes SET used_at = ? WHERE id = ? AND used_at IS NULL",
    [new Date(), id],
  );
  if (r.affectedRows !== 1) {
    throw new HttpError(
      400,
      "This code was already used. Please ask for a new code.",
    );
  }
}
