// server/src/routes/admin/image.routes.js
// Product photos (admin and employees). The browser uploads the file straight to Cloudinary,
// then tells this API which photo belongs to which product.
import { Router } from "express";
import { withTransaction } from "../../config/db.js";
import { validate } from "../../middleware/validate.js";
import { imageSchema, imageOrderSchema } from "../../validators/schemas.js";
import { HttpError } from "../../utils/httpError.js";
import {
  assertOurPhoto,
  destroyPhoto,
  uploadSignature,
} from "../../services/cloudinary.service.js";

const router = Router();

export const MAX_PHOTOS = 10;

export async function listImages(db, productId) {
  const [images] = await db.query(
    `SELECT id, url, public_id, width, height, sort_order
     FROM product_images WHERE product_id = ? ORDER BY sort_order, id`,
    [productId],
  );
  return images;
}

// The first photo is the cover: copy it to products.image_url (used by lists and the cart).
// "updated_at = updated_at" keeps the product's last-edited time unchanged.
async function syncCover(db, productId) {
  const [[first]] = await db.query(
    "SELECT url FROM product_images WHERE product_id = ? ORDER BY sort_order, id LIMIT 1",
    [productId],
  );
  await db.query(
    "UPDATE products SET image_url = ?, updated_at = updated_at WHERE id = ?",
    [first?.url || null, productId],
  );
}

async function findProduct(db, id) {
  const [[product]] = await db.query("SELECT id FROM products WHERE id = ?", [
    id,
  ]);
  if (!product) throw new HttpError(404, "Product not found");
  return product;
}

async function findImage(db, productId, imageId) {
  const [[image]] = await db.query(
    "SELECT id, public_id FROM product_images WHERE id = ? AND product_id = ?",
    [imageId, productId],
  );
  if (!image) throw new HttpError(404, "Photo not found");
  return image;
}

// POST /api/admin/uploads/signature - permission to upload one photo to Cloudinary
router.post("/uploads/signature", (_req, res) => {
  res.json(uploadSignature());
});

// POST /api/admin/products/:id/images  { publicId, url, width, height } - add a photo at the end
router.post("/products/:id/images", validate(imageSchema), async (req, res) => {
  const b = req.body;
  assertOurPhoto(b);

  const images = await withTransaction(async (conn) => {
    const product = await findProduct(conn, req.params.id);
    const [[{ total, last }]] = await conn.query(
      "SELECT COUNT(*) AS total, COALESCE(MAX(sort_order), -1) AS last FROM product_images WHERE product_id = ?",
      [product.id],
    );
    if (total >= MAX_PHOTOS) {
      throw new HttpError(
        400,
        `A product can have at most ${MAX_PHOTOS} photos`,
      );
    }
    await conn.query(
      `INSERT INTO product_images (product_id, url, public_id, width, height, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        product.id,
        b.url,
        b.publicId,
        b.width ?? null,
        b.height ?? null,
        last + 1,
      ],
    );
    await syncCover(conn, product.id);
    return listImages(conn, product.id);
  });

  res.status(201).json({ images });
});

// PATCH /api/admin/products/:id/images/:imageId  { publicId, url, width, height }
// Replace a photo but keep its place in the order. The old file is deleted from Cloudinary.
router.patch(
  "/products/:id/images/:imageId",
  validate(imageSchema),
  async (req, res) => {
    const b = req.body;
    assertOurPhoto(b);

    let oldPublicId = null;
    const images = await withTransaction(async (conn) => {
      const old = await findImage(conn, req.params.id, req.params.imageId);
      oldPublicId = old.public_id;
      await conn.query(
        "UPDATE product_images SET url = ?, public_id = ?, width = ?, height = ? WHERE id = ?",
        [b.url, b.publicId, b.width ?? null, b.height ?? null, old.id],
      );
      await syncCover(conn, req.params.id);
      return listImages(conn, req.params.id);
    });

    if (oldPublicId && oldPublicId !== b.publicId)
      await destroyPhoto(oldPublicId);
    res.json({ images });
  },
);

// DELETE /api/admin/products/:id/images/:imageId
router.delete("/products/:id/images/:imageId", async (req, res) => {
  let publicId = null;
  const images = await withTransaction(async (conn) => {
    const image = await findImage(conn, req.params.id, req.params.imageId);
    publicId = image.public_id;
    await conn.query("DELETE FROM product_images WHERE id = ?", [image.id]);
    await syncCover(conn, req.params.id);
    return listImages(conn, req.params.id);
  });

  await destroyPhoto(publicId);
  res.json({ images });
});

// PUT /api/admin/products/:id/images/order  { ids: [5, 2, 9] } - first id becomes the cover
router.put(
  "/products/:id/images/order",
  validate(imageOrderSchema),
  async (req, res) => {
    const images = await withTransaction(async (conn) => {
      const product = await findProduct(conn, req.params.id);
      const current = await listImages(conn, product.id);
      const ids = req.body.ids;

      const same =
        ids.length === current.length &&
        new Set(ids).size === ids.length &&
        current.every((img) => ids.includes(img.id));
      if (!same)
        throw new HttpError(
          400,
          "The photo list has changed. Please reload the page.",
        );

      for (const [index, id] of ids.entries()) {
        await conn.query(
          "UPDATE product_images SET sort_order = ? WHERE id = ?",
          [index, id],
        );
      }
      await syncCover(conn, product.id);
      return listImages(conn, product.id);
    });

    res.json({ images });
  },
);

export default router;
