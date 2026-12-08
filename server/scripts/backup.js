// server/scripts/backup.js
// Saves every table of the database as JSON into server/backups/<date-time>/
// Run before risky migrations. Backups contain customer data: never commit them.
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
  DB_ALLOW_PUBLIC_KEY_RETRIEVAL,
} = process.env;

const conn = await mysql.createConnection({
  host: DB_HOST,
  port: Number(DB_PORT),
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  dateStrings: true, // keep dates exactly as stored
  ssl:
    DB_SSL === "true"
      ? { minVersion: "TLSv1.2", rejectUnauthorized: true }
      : undefined,
  allowPublicKeyRetrieval: DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
});

try {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const folder = new URL(`../backups/${DB_NAME}-${stamp}/`, import.meta.url);
  await fs.mkdir(folder, { recursive: true });

  const [tables] = await conn.query("SHOW TABLES");
  for (const row of tables) {
    const table = Object.values(row)[0];
    const [data] = await conn.query(`SELECT * FROM \`${table}\``);
    await fs.writeFile(
      new URL(`${table}.json`, folder),
      JSON.stringify(data, null, 2),
    );
    console.log(`  ${table}: ${data.length} rows`);
  }
  console.log(`Backup saved in server/backups/${DB_NAME}-${stamp}/`);
} catch (err) {
  console.error("Backup failed:", err.message);
  process.exitCode = 1;
} finally {
  await conn.end();
}
