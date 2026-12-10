-- 002: several photos per product (stored on Cloudinary)
-- products.image_url stays as the "cover" photo (first photo), so lists, cart and old code keep working.

CREATE TABLE IF NOT EXISTS product_images (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  url VARCHAR(500) NOT NULL,
  public_id VARCHAR(255) NULL,              -- Cloudinary id, used to delete the file. NULL = outside link
  width INT UNSIGNED NULL,
  height INT UNSIGNED NULL,
  sort_order INT NOT NULL DEFAULT 0,        -- 0 = cover photo
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_product_images_product (product_id, sort_order),
  CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Keep the photos products already have (old image links become the first photo)
INSERT INTO product_images (product_id, url, sort_order)
SELECT id, image_url, 0 FROM products
WHERE image_url IS NOT NULL AND image_url <> '';