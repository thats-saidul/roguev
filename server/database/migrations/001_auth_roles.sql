-- 001: one account per phone, account status, phone verification, session reset, one-time codes

-- One phone number = one account (NULL is allowed many times, e.g. admin and employees without phone)
ALTER TABLE users ADD UNIQUE INDEX uq_users_phone (phone);

-- 0 = disabled by the admin (cannot log in)
ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;

-- When the customer proved the phone number with a code
ALTER TABLE users ADD COLUMN phone_verified_at DATETIME NULL;

-- Increased on password change / reset / disable, so old login tokens stop working
ALTER TABLE users ADD COLUMN token_version INT NOT NULL DEFAULT 0;

ALTER TABLE users ADD COLUMN last_login_at DATETIME NULL;

-- Customer accounts made before this change did not use codes: treat them as verified
UPDATE users SET phone_verified_at = CURRENT_TIMESTAMP
WHERE role = 'customer' AND phone IS NOT NULL AND id > 0;

-- Short-lived 6-digit codes sent by SMS (registration and password reset)
CREATE TABLE IF NOT EXISTS otp_codes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  purpose ENUM('register','reset_password') NOT NULL,
  target VARCHAR(150) NOT NULL,             -- phone number the code was sent to
  user_id INT UNSIGNED NULL,
  code_hash CHAR(64) NOT NULL,              -- never store the plain code
  payload TEXT NULL,                        -- registration data waiting for the code
  attempts INT NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_otp_lookup (purpose, target, created_at),
  CONSTRAINT fk_otp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);