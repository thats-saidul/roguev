-- 003: no demo logins in the shop. Removes the old demo customer and demo employee accounts.
-- Their past orders stay (customers and orders are kept, only the login account is removed).
-- The admin account is never touched here.
DELETE FROM users
WHERE email IN ('customer@roguev.com', 'employee@roguev.com')
  AND role IN ('customer', 'staff')
  AND id > 0;