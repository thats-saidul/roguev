// server/src/services/customer.service.js

// Finds a customer by phone number. Creates a new one if not found.
export async function findOrCreateCustomer(conn, { name, phone, address }) {
  const [[existing]] = await conn.query(
    "SELECT id FROM customers WHERE phone = ?",
    [phone],
  );
  if (existing) {
    if (address) {
      await conn.query("UPDATE customers SET address = ? WHERE id = ?", [
        address,
        existing.id,
      ]);
    }
    return existing.id;
  }
  const [r] = await conn.query(
    "INSERT INTO customers (name, phone, address) VALUES (?, ?, ?)",
    [name, phone, address || null],
  );
  return r.insertId;
}
