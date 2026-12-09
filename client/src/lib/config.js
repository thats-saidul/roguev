// client/src/lib/config.js
const env = import.meta.env;

export const STORE = {
  phone: env.VITE_STORE_PHONE || "",
  email: env.VITE_STORE_EMAIL || "",
  address: env.VITE_STORE_ADDRESS || "",
};

export const SOCIAL = {
  whatsapp: env.VITE_WHATSAPP_NUMBER || "",
  messenger: env.VITE_MESSENGER_PAGE || "",
  facebook: env.VITE_FACEBOOK_URL || "",
  instagram: env.VITE_INSTAGRAM_URL || "",
};

// Display only. The server calculates the real charge from its own .env
export const DELIVERY = {
  inside_dhaka: Number(env.VITE_DELIVERY_INSIDE_DHAKA || 70),
  outside_dhaka: Number(env.VITE_DELIVERY_OUTSIDE_DHAKA || 130),
};

export const SHOW_DEMO = env.VITE_SHOW_DEMO === "true";

// Quick search chips under the hero
export const TRENDING_SEARCHES = ["hoodie", "tee", "cargo", "jacket"];

// Products added within this many days get a NEW badge
export const NEW_PRODUCT_DAYS = 14;
// Admin shown in the demo box on the login page. Leave empty to hide it.
export const DEMO_ADMIN = {
  email: env.VITE_DEMO_ADMIN_EMAIL || "",
  password: env.VITE_DEMO_ADMIN_PASSWORD || "",
};

export const DEMO_STAFF = {
  email: env.VITE_DEMO_STAFF_EMAIL || "",
  password: env.VITE_DEMO_STAFF_PASSWORD || "",
};
