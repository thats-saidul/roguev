// server/scripts/setup-db.js
import "dotenv/config";
import fs from "node:fs/promises";
import mysql from "mysql2/promise";

const {
  DB_HOST,
  DB_PORT = 3306,
  DB_USER,
  DB_PASSWORD,
  DB_NAME,
  DB_SSL,
} = process.env;

const conn = await mysql.createConnection({
  host: DB_HOST,
  port: Number(DB_PORT),
  user: DB_USER,
  password: DB_PASSWORD,
  multipleStatements: true,
  ssl:
    DB_SSL === "true"
      ? { minVersion: "TLSv1.2", rejectUnauthorized: true }
      : undefined,
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
});

await conn.query(
  `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
);
await conn.query(`USE \`${DB_NAME}\``);

const sql = await fs.readFile(
  new URL("../database/schema.sql", import.meta.url),
  "utf8",
);
await conn.query(sql);

console.log(`Database "${DB_NAME}" and tables are ready`);
await conn.end();
