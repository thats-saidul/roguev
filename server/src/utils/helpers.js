// server/src/utils/helpers.js
export const round2 = (n) =>
  Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export function paymentStatus(total, paid) {
  if (paid <= 0) return "unpaid";
  if (paid >= total) return "paid";
  return "partial";
}

// ---- Dhaka time helpers (Bangladesh is always UTC+6, no daylight saving) ----
const dhakaFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export const dhakaDateString = (date = new Date()) =>
  dhakaFormatter.format(date); // "2026-12-03"
export const dhakaDayStart = (ymd = dhakaDateString()) =>
  new Date(`${ymd}T00:00:00+06:00`);
export const dhakaMonthStart = () =>
  new Date(`${dhakaDateString().slice(0, 7)}-01T00:00:00+06:00`);
export const formatDhaka = (date) =>
  date
    ? new Date(date).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })
    : "";

export function slugify(text) {
  const slug = String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "product";
}

// Build CSV text. The BOM (\uFEFF) at the start helps Excel show Unicode text correctly.
export function toCsv(rows, columns) {
  const escape = (value) => {
    if (value === null || value === undefined) return "";
    const s = String(value);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = columns.map((c) => c.label).join(",");
  const lines = rows.map((row) =>
    columns.map((c) => escape(row[c.key])).join(","),
  );
  return "\uFEFF" + [header, ...lines].join("\r\n");
}
