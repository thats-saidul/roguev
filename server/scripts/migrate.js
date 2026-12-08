// server/scripts/migrate.js
// Applies pending SQL files from database/migrations in name order and records them
// in the schema_migrations table, so each file runs only once per database.
// Usage: node scripts/migrate.js            -> apply pending migrations
//        node scripts/migrate.js --status   -> only show applied / pending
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
const statusOnly = process.argv.includes("--status");
const migrationsDir = new URL("../database/migrations/", import.meta.url);

const conn = await mysql.createConnection({
  host: DB_HOST,
  port: Number(DB_PORT),
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  multipleStatements: true, // a migration file may contain several statements
  ssl:
    DB_SSL === "true"
      ? { minVersion: "TLSv1.2", rejectUnauthorized: true }
      : undefined,
  allowPublicKeyRetrieval: DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
});

try {
  await conn.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name VARCHAR(255) PRIMARY KEY,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);

  const files = (await fs.readdir(migrationsDir))
    .filter((f) => /^\d{3}_.+\.sql$/.test(f))
    .sort();
  const [rows] = await conn.query("SELECT name FROM schema_migrations");
  const applied = new Set(rows.map((r) => r.name));
  const pending = files.filter((f) => !applied.has(f));

  console.log(`Database: ${DB_NAME} on ${DB_HOST}`);

  if (statusOnly) {
    for (const f of files)
      console.log(`${applied.has(f) ? "  [applied]" : "  [pending]"} ${f}`);
    console.log(
      `${files.length - pending.length} applied, ${pending.length} pending`,
    );
  } else if (pending.length === 0) {
    console.log("Database is up to date. Nothing to apply.");
  } else {
    for (const file of pending) {
      const sql = await fs.readFile(new URL(file, migrationsDir), "utf8");
      process.stdout.write(`Applying ${file} ... `);
      await conn.query(sql);
      await conn.query("INSERT INTO schema_migrations (name) VALUES (?)", [
        file,
      ]);
      console.log("done");
    }
    console.log(`${pending.length} migration(s) applied.`);
  }
} catch (err) {
  console.error("\nMigration failed:", err.message);
  console.error(
    "Fix the SQL file (or the database), then run the command again.",
  );
  process.exitCode = 1;
} finally {
  await conn.end();
}
