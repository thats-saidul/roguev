// server/src/config/db.js
import mysql from "mysql2/promise";

const useSSL = process.env.DB_SSL === "true";

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_LIMIT || 5),
  decimalNumbers: true, // return DECIMAL columns as numbers, not strings
  timezone: "Z", // read and write JS dates as UTC
  ssl: useSSL ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
  // Local MySQL 8 only: allow fetching the server RSA key (never enable on a public network)
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
});

// Keep every DB session in UTC so local MySQL and cloud DB behave the same
pool.on("connection", (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

// Run several queries as one unit: all succeed or all are rolled back
export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
