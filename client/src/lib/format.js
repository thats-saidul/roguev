// client/src/lib/format.js
import i18n from "../i18n";

const TAKA = "\u09F3"; // Bangladeshi taka sign

// bn-BD shows Bangla digits, en-IN shows 1,00,000 style grouping like Bangladesh uses
const locale = () => (i18n.resolvedLanguage === "bn" ? "bn-BD" : "en-IN");

export const num = (n) =>
  new Intl.NumberFormat(locale()).format(Number(n || 0));

export const money = (n) =>
  `${TAKA}${new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 }).format(Number(n || 0))}`;

export const dateTime = (d) =>
  d
    ? new Date(d).toLocaleString(locale(), {
        timeZone: "Asia/Dhaka",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "-";

// Badge colors per order status (labels come from translation files)
export const STATUS_STYLES = {
  new: "bg-blue-100 text-blue-700",
  confirmed: "bg-amber-100 text-amber-800",
  shipped: "bg-indigo-100 text-indigo-700",
  delivered: "bg-green-100 text-green-700",
  returned: "bg-orange-100 text-orange-700",
  cancelled: "bg-gray-200 text-gray-700",
};

export const ORDER_STATUSES = Object.keys(STATUS_STYLES);

// Must match TRANSITIONS in server/src/services/order.service.js
export const NEXT_STATUS = {
  new: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  returned: [],
  cancelled: [],
};

export const SOURCES = ["website", "facebook", "instagram", "phone", "other"];
export const COURIERS = [
  "Pathao",
  "Steadfast",
  "RedX",
  "Paperfly",
  "Sundarban",
  "eCourier",
];
export const PAYMENT_METHODS = ["cod", "bkash", "nagad", "bank", "cash"];
export const PHONE_REGEX = /^01[3-9]\d{8}$/;

// True if the product was added within the last `days` days
const DAY_MS = 24 * 60 * 60 * 1000;
export const isNewProduct = (createdAt, days = 14) =>
  Boolean(createdAt) &&
  Date.now() - new Date(createdAt).getTime() < days * DAY_MS;

// "2026-12-06" -> "6 Dec" (or Bangla), used for chart labels
export const shortDate = (ymd) =>
  new Date(`${ymd}T00:00:00+06:00`).toLocaleDateString(locale(), {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "short",
  });

// Same rule as the server: remove spaces, dashes and the +88 / 88 prefix
export const normalizePhone = (value) =>
  String(value || "")
    .replace(/[\s-]/g, "")
    .replace(/^\+?88(?=01)/, "");

export const isValidPhone = (value) => PHONE_REGEX.test(normalizePhone(value));

// Who the product is for. Must match DEPARTMENTS in server/src/validators/schemas.js
export const DEPARTMENTS = ["men", "women", "kids", "newborn", "accessories"];
