// client/src/lib/cloudinary.js
// Photo helpers: smaller/faster Cloudinary links for each screen, and direct upload from the admin panel.
import { api } from "./api";

const UPLOAD_MARK = "/image/upload/";

export const MAX_PHOTOS = 10;
export const MAX_FILE_MB = 10; // Cloudinary free plan limit per photo
export const ACCEPT_PHOTOS = "image/jpeg,image/png,image/webp,image/heic,.heic";

const isCloudinary = (url) =>
  typeof url === "string" &&
  url.includes("res.cloudinary.com") &&
  url.includes(UPLOAD_MARK);

// Adds size and quality settings to a Cloudinary photo link. Other links are returned unchanged.
// f_auto = best format for the browser (WebP/AVIF), q_auto = smallest file without visible loss,
// c_limit = never make a photo bigger than the original.
export function cld(url, { width, quality = "auto" } = {}) {
  if (!isCloudinary(url)) return url;
  const parts = ["f_auto", `q_${quality}`];
  if (width) parts.push("c_limit", `w_${width}`);
  return url.replace(UPLOAD_MARK, `${UPLOAD_MARK}${parts.join(",")}/`);
}

// "link 400w, link 800w, ..." so the browser downloads only the size the screen needs
export function cldSrcSet(url, widths = [400, 600, 800, 1200]) {
  if (!isCloudinary(url)) return undefined;
  return widths.map((w) => `${cld(url, { width: w })} ${w}w`).join(", ");
}

// Checks a file before uploading. Returns an error key for the translation, or "".
export function checkPhotoFile(file) {
  const isHeic = /\.heic$/i.test(file.name);
  if (!file.type.startsWith("image/") && !isHeic) return "photos.notImage";
  if (file.size > MAX_FILE_MB * 1024 * 1024) return "photos.tooBig";
  return "";
}

// Uploads one file straight to Cloudinary (full quality, not through our server).
// onProgress receives 0-100. Resolves to { publicId, url, width, height }.
export async function uploadPhoto(file, onProgress) {
  const { data: sig } = await api.post("/admin/uploads/signature");

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sig.apiKey);
  form.append("timestamp", sig.timestamp);
  form.append("signature", sig.signature);
  form.append("folder", sig.folder);
  form.append("allowed_formats", sig.allowedFormats);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
    );
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress)
        onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let body = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        /* not JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({
          publicId: body.public_id,
          url: body.secure_url,
          width: body.width,
          height: body.height,
        });
      } else {
        reject(
          new Error(body.error?.message || `Upload failed (${xhr.status})`),
        );
      }
    };
    xhr.onerror = () =>
      reject(new Error("Network error while uploading. Please try again."));
    xhr.send(form);
  });
}
