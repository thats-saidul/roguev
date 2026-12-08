// server/src/validators/schemas.js
import { z } from "zod";

// Accepts "01712-345678", "01712 345678", "+8801712345678", "8801712345678"
// and turns all of them into "01712345678" before checking
const normalizePhone = (value) =>
  typeof value === "string"
    ? value.replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, "")
    : value;

const phone = z.preprocess(
  normalizePhone,
  z
    .string()
    .regex(/^01[3-9]\d{8}$/, "Enter a valid BD mobile number (01XXXXXXXXX)"),
);
const email = z.string().trim().toLowerCase().email("Enter a valid email");
const text = (max) => z.string().trim().max(max);

// Turns an empty string into null, so variant price is optional
const optionalPrice = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
  z.number().min(0).nullable(),
);
export const DEPARTMENTS = ["men", "women", "kids", "newborn", "accessories"];
const orderItem = z.object({
  variantId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(50),
});

// ---------- Auth ----------
export const registerSchema = z.object({
  name: text(100).min(2, "Name is too short"),
  email,
  phone,
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

// ---------- Products ----------
export const variantSchema = z.object({
  size: text(20).min(1, "Size is required"),
  color: text(50).min(1, "Color is required"),
  sku: text(60).optional().default(""),
  price: optionalPrice.optional(),
  stock: z.coerce.number().int().min(0).default(0),
  lowStockThreshold: z.coerce.number().int().min(0).default(5),
});

export const variantUpdateSchema = variantSchema
  .omit({ stock: true })
  .extend({ isActive: z.boolean().optional() });

export const productSchema = z.object({
  name: text(150).min(2, "Product name is required"),
  description: text(5000).optional().default(""),
  category: text(80).optional().default(""),
  department: z
    .enum(["", ...DEPARTMENTS])
    .optional()
    .default(""),
  basePrice: z.coerce.number().positive("Price must be more than 0"),
  imageUrl: z
    .string()
    .trim()
    .url("Enter a valid image URL")
    .optional()
    .or(z.literal("")),
  isActive: z.boolean().optional().default(true),
  variants: z.array(variantSchema).optional().default([]),
});

export const productUpdateSchema = productSchema.omit({ variants: true });

export const stockAdjustSchema = z.object({
  change: z.coerce
    .number()
    .int()
    .refine((n) => n !== 0, "Change cannot be 0"),
  type: z.enum(["restock", "adjustment"]),
  note: text(300).optional().default(""),
});

// ---------- Orders ----------
export const checkoutSchema = z.object({
  items: z.array(orderItem).min(1, "Cart is empty"),
  shippingName: text(100).min(2, "Name is required"),
  shippingPhone: phone,
  shippingAddress: text(500).min(10, "Please write the full address"),
  deliveryZone: z.enum(["inside_dhaka", "outside_dhaka"]),
  note: text(500).optional().default(""),
});

export const manualOrderSchema = z.object({
  source: z.enum(["facebook", "instagram", "phone", "other"]),
  customerName: text(100).min(2, "Name is required"),
  customerPhone: phone,
  shippingAddress: text(500).min(10, "Please write the full address"),
  items: z.array(orderItem).min(1, "Add at least one product"),
  deliveryCharge: z.coerce.number().min(0).max(5000),
  discount: z.coerce.number().min(0).default(0),
  paidAmount: z.coerce.number().min(0).default(0),
  paymentMethod: z
    .enum(["cod", "bkash", "nagad", "bank", "cash"])
    .default("cod"),
  note: text(500).optional().default(""),
  confirmNow: z.boolean().optional().default(false),
});

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
];

export const statusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: text(300).optional(),
  returnReceived: z.boolean().optional(),
  courierName: text(50).optional(),
  trackingId: text(100).optional(),
});

export const shippingSchema = z.object({
  courierName: text(50).min(1, "Courier name is required"),
  trackingId: text(100).optional().default(""),
});

export const paymentSchema = z.object({
  deliveryCharge: z.coerce.number().min(0),
  discount: z.coerce.number().min(0),
  paidAmount: z.coerce.number().min(0),
  paymentMethod: z.enum(["cod", "bkash", "nagad", "bank", "cash"]).optional(),
});
