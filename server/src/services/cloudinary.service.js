// server/src/services/cloudinary.service.js
// Talks to Cloudinary without an SDK: signs requests with the API secret (which never leaves the server).
import crypto from "node:crypto";
import { HttpError } from "../utils/httpError.js";

// Photo types the shop accepts (heic = iPhone photos)
export const ALLOWED_FORMATS = "jpg,jpeg,png,webp,heic";

function config() {
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
    folder: process.env.CLOUDINARY_FOLDER || "roguev/products",
  };
}

export function isConfigured() {
  const c = config();
  return Boolean(c.cloudName && c.apiKey && c.apiSecret);
}

function requireConfig() {
  if (!isConfigured()) {
    throw new HttpError(
      503,
      "Photo upload is not set up yet. Add the CLOUDINARY_ settings on the server.",
    );
  }
  return config();
}

// Cloudinary signature: parameters sorted by name ("a=1&b=2"), API secret added at the end, SHA-1 in hex
export function sign(params, apiSecret) {
  const text = Object.keys(params)
    .filter(
      (k) => params[k] !== undefined && params[k] !== null && params[k] !== "",
    )
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto
    .createHash("sha1")
    .update(text + apiSecret)
    .digest("hex");
}

// Everything the browser needs to upload ONE photo straight to Cloudinary.
// The signature is valid for about one hour and only for this folder and these formats.
export function uploadSignature() {
  const c = requireConfig();
  const params = {
    allowed_formats: ALLOWED_FORMATS,
    folder: c.folder,
    timestamp: Math.floor(Date.now() / 1000),
  };
  return {
    cloudName: c.cloudName,
    apiKey: c.apiKey,
    folder: params.folder,
    allowedFormats: params.allowed_formats,
    timestamp: params.timestamp,
    signature: sign(params, c.apiSecret),
  };
}

// Makes sure a photo really belongs to our Cloudinary account and folder
export function assertOurPhoto({ publicId, url }) {
  const c = requireConfig();
  if (!publicId.startsWith(`${c.folder}/`)) {
    throw new HttpError(400, "This photo was not uploaded to the shop folder");
  }
  if (
    !url.startsWith(`https://res.cloudinary.com/${c.cloudName}/image/upload/`)
  ) {
    throw new HttpError(
      400,
      "This photo link is not from the shop's Cloudinary account",
    );
  }
}

// Server-side upload (used by the check script). file = https link or data:image/... text
export async function uploadFromServer(file, folder) {
  const c = requireConfig();
  const params = {
    folder: folder || c.folder,
    timestamp: Math.floor(Date.now() / 1000),
  };
  const body = new URLSearchParams({
    ...params,
    file,
    api_key: c.apiKey,
    signature: sign(params, c.apiSecret),
  });
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${c.cloudName}/image/upload`,
    {
      method: "POST",
      body,
    },
  );
  const data = await res.json();
  if (!res.ok)
    throw new Error(data.error?.message || `Upload failed (${res.status})`);
  return data;
}

// Deletes a photo from Cloudinary. Never throws: a failed delete must not block the shop.
export async function destroyPhoto(publicId) {
  if (!publicId || !isConfigured()) return false;
  const c = config();
  const params = {
    invalidate: "true", // also clears the cached copy on Cloudinary's servers
    public_id: publicId,
    timestamp: Math.floor(Date.now() / 1000),
  };
  const body = new URLSearchParams({
    ...params,
    api_key: c.apiKey,
    signature: sign(params, c.apiSecret),
  });
  try {
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${c.cloudName}/image/destroy`,
      {
        method: "POST",
        body,
      },
    );
    const data = await res.json();
    if (data.result === "ok" || data.result === "not found") return true;
    console.warn(
      `Cloudinary delete of ${publicId}:`,
      data.error?.message || data.result,
    );
  } catch (err) {
    console.warn(`Cloudinary delete of ${publicId} failed:`, err.message);
  }
  return false;
}
