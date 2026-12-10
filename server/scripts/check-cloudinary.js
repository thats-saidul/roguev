// server/scripts/check-cloudinary.js
// Checks the CLOUDINARY_ settings: uploads a tiny test picture, then deletes it.
// Run: npm run cloudinary:check
import "dotenv/config";
import {
  destroyPhoto,
  isConfigured,
  uploadFromServer,
} from "../src/services/cloudinary.service.js";

// A 1x1 pixel PNG
const TINY_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

async function main() {
  if (!isConfigured()) {
    throw new Error(
      "Missing settings. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to server/.env",
    );
  }
  const folder = process.env.CLOUDINARY_FOLDER || "roguev/products";
  console.log(`Cloud name : ${process.env.CLOUDINARY_CLOUD_NAME}`);
  console.log(`Folder     : ${folder}`);

  const uploaded = await uploadFromServer(TINY_PNG, `${folder}/_check`);
  console.log(`Upload     : OK (${uploaded.public_id})`);

  const deleted = await destroyPhoto(uploaded.public_id);
  console.log(
    `Delete     : ${deleted ? "OK" : "FAILED (see the warning above)"}`,
  );
  if (!deleted) process.exitCode = 1;
  else console.log("\nCloudinary is ready.");
}

main().catch((err) => {
  console.error("Cloudinary check failed:", err.message);
  console.error(
    "Tip: copy the values again from Cloudinary > Settings > API Keys (no spaces or quotes).",
  );
  process.exitCode = 1;
});
