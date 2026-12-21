var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/server/app.ts
import express from "express";
import { asc, count as count2, desc, eq as eq2, and, gt } from "drizzle-orm";

// src/db/index.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  admins: () => admins,
  emailOtps: () => emailOtps,
  orders: () => orders,
  products: () => products,
  registrationFields: () => registrationFields,
  storeSettings: () => storeSettings,
  users: () => users
});
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp
} from "drizzle-orm/pg-core";
var users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").unique(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  emailVerified: boolean("email_verified").notNull().default(false),
  fullName: text("full_name").notNull().default(""),
  phone: text("phone").notNull().default(""),
  customFields: jsonb("custom_fields").$type().notNull().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("superadmin"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var emailOtps = pgTable("email_otps", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  otpHash: text("otp_hash").notNull(),
  purpose: text("purpose").notNull().default("register"),
  attempts: integer("attempts").notNull().default(0),
  used: boolean("used").notNull().default(false),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var registrationFields = pgTable("registration_fields", {
  id: serial("id").primaryKey(),
  fieldKey: text("field_key").notNull().unique(),
  labelBn: text("label_bn").notNull(),
  labelEn: text("label_en").notNull(),
  fieldType: text("field_type").notNull().default("text"),
  placeholderBn: text("placeholder_bn").notNull().default(""),
  options: jsonb("options").$type().notNull().default([]),
  required: boolean("required").notNull().default(false),
  enabled: boolean("enabled").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var storeSettings = pgTable("store_settings", {
  id: integer("id").primaryKey(),
  brandName: text("brand_name").notNull().default("JerseyCraft BD"),
  minOrderQuantity: integer("min_order_quantity").notNull().default(10),
  deliveryCharge: integer("delivery_charge").notNull().default(120),
  bkashNumber: text("bkash_number").notNull().default("01711-000000"),
  nagadNumber: text("nagad_number").notNull().default("01811-000000"),
  dbblNumber: text("dbbl_number").notNull().default("01911-000000"),
  supportPhone: text("support_phone").notNull().default("+880 1711-000000"),
  supportEmail: text("support_email").notNull().default("support@jerseycraft.bd"),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var products = pgTable("products", {
  id: serial("id").primaryKey(),
  nameBn: text("name_bn").notNull(),
  nameEn: text("name_en").notNull(),
  category: text("category").notNull().default("football"),
  descriptionBn: text("description_bn").notNull(),
  basePrice: integer("base_price").notNull(),
  fabricDefault: text("fabric_default").notNull().default("dot_knit_160"),
  collarDefault: text("collar_default").notNull().default("v_neck"),
  sleeveDefault: text("sleeve_default").notNull().default("half"),
  primaryColor: text("primary_color").notNull().default("#065f46"),
  secondaryColor: text("secondary_color").notNull().default("#ffffff"),
  accentColor: text("accent_color").notNull().default("#0f172a"),
  imageUrl: text("image_url").notNull().default(""),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderCode: text("order_code").notNull().unique(),
  userId: integer("user_id").references(() => users.id).notNull(),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),
  isCustomDesign: boolean("is_custom_design").notNull().default(false),
  collarType: text("collar_type").notNull(),
  sleeveType: text("sleeve_type").notNull(),
  fabricType: text("fabric_type").notNull(),
  printMethod: text("print_method").notNull(),
  primaryColor: text("primary_color").notNull(),
  secondaryColor: text("secondary_color").notNull(),
  accentColor: text("accent_color").notNull(),
  teamName: text("team_name").notNull().default(""),
  logoDataUrl: text("logo_data_url").notNull().default(""),
  customDesignDataUrl: text("custom_design_data_url").notNull().default(""),
  sizeBreakdown: jsonb("size_breakdown").$type().notNull(),
  playerRoster: jsonb("player_roster").$type().notNull().default([]),
  totalQuantity: integer("total_quantity").notNull(),
  unitPrice: integer("unit_price").notNull(),
  subtotal: integer("subtotal").notNull(),
  deliveryCharge: integer("delivery_charge").notNull(),
  totalAmount: integer("total_amount").notNull(),
  paymentMethod: text("payment_method").notNull(),
  paymentStatus: text("payment_status").notNull().default("unpaid"),
  paymentSenderNumber: text("payment_sender_number").notNull().default(""),
  paymentTrxId: text("payment_trx_id").notNull().default(""),
  orderStatus: text("order_status").notNull().default("pending"),
  customerNote: text("customer_note").notNull().default(""),
  adminNote: text("admin_note").notNull().default(""),
  customerSnapshot: jsonb("customer_snapshot").$type().notNull().default({ fullName: "", email: "", phone: "", customFields: {} }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

// src/db/index.ts
var createPool = () => {
  if (!global._postgresPool) {
    const host = (process.env["SQL_HOST"] || "").trim();
    const user = (process.env["SQL_USER"] || "").trim();
    const password = (process.env["SQL_PASSWORD"] || "").trim();
    const database = (process.env["SQL_DB_NAME"] || "").trim();
    const isUnixSocket = host.startsWith("/");
    const useSsl = Boolean(host && !isUnixSocket && host !== "localhost" && host !== "127.0.0.1");
    global._postgresPool = new Pool({
      host,
      user,
      password,
      database,
      max: process.env["VERCEL"] ? 5 : 10,
      idleTimeoutMillis: process.env["VERCEL"] ? 1e4 : 3e4,
      connectionTimeoutMillis: 15e3,
      ...useSsl ? { ssl: { rejectUnauthorized: true } } : {}
    });
    global._postgresPool.on("error", (err) => {
      console.error("Unexpected error on idle SQL pool client:", err);
    });
  }
  return global._postgresPool;
};
var pool = createPool();
var db = drizzle(pool, { schema: schema_exports });

// src/db/seed.ts
import { count } from "drizzle-orm";
var seedPromise = null;
async function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
async function runSeed() {
  await db.insert(storeSettings).values({
    id: 1,
    brandName: "JerseyCraft BD",
    minOrderQuantity: 10,
    deliveryCharge: 120,
    bkashNumber: "01711-234567",
    nagadNumber: "01811-234567",
    dbblNumber: "01911-234567",
    supportPhone: "+880 1711-234567",
    supportEmail: "support@jerseycraft.bd"
  }).onConflictDoNothing({ target: storeSettings.id });
  const [{ value: fieldCount }] = await db.select({ value: count() }).from(registrationFields);
  if (Number(fieldCount) === 0) {
    await db.insert(registrationFields).values([
      {
        fieldKey: "full_name",
        labelBn: "\u09AA\u09C2\u09B0\u09CD\u09A3 \u09A8\u09BE\u09AE",
        labelEn: "Full Name",
        fieldType: "text",
        placeholderBn: "\u0986\u09AA\u09A8\u09BE\u09B0 \u09AA\u09C1\u09B0\u09CB \u09A8\u09BE\u09AE \u09B2\u09BF\u0996\u09C1\u09A8",
        options: [],
        required: true,
        enabled: true,
        sortOrder: 1
      },
      {
        fieldKey: "phone",
        labelBn: "\u09AE\u09CB\u09AC\u09BE\u0987\u09B2 \u09A8\u09AE\u09CD\u09AC\u09B0",
        labelEn: "Phone Number",
        fieldType: "tel",
        placeholderBn: "01XXXXXXXXX",
        options: [],
        required: true,
        enabled: true,
        sortOrder: 2
      },
      {
        fieldKey: "team_or_club",
        labelBn: "\u099F\u09BF\u09AE / \u0995\u09CD\u09B2\u09BE\u09AC / \u09AA\u09CD\u09B0\u09A4\u09BF\u09B7\u09CD\u09A0\u09BE\u09A8\u09C7\u09B0 \u09A8\u09BE\u09AE",
        labelEn: "Team / Club Name",
        fieldType: "text",
        placeholderBn: "\u09AF\u09C7\u09AE\u09A8: \u09A2\u09BE\u0995\u09BE \u0987\u0989\u09A8\u09BE\u0987\u099F\u09C7\u09A1 \u098F\u09AB\u09B8\u09BF",
        options: [],
        required: false,
        enabled: true,
        sortOrder: 3
      },
      {
        fieldKey: "district",
        labelBn: "\u099C\u09C7\u09B2\u09BE",
        labelEn: "District",
        fieldType: "select",
        placeholderBn: "\u099C\u09C7\u09B2\u09BE \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09C1\u09A8",
        options: ["\u09A2\u09BE\u0995\u09BE", "\u099A\u099F\u09CD\u099F\u0997\u09CD\u09B0\u09BE\u09AE", "\u09B0\u09BE\u099C\u09B6\u09BE\u09B9\u09C0", "\u0996\u09C1\u09B2\u09A8\u09BE", "\u09B8\u09BF\u09B2\u09C7\u099F", "\u09AC\u09B0\u09BF\u09B6\u09BE\u09B2", "\u09B0\u0982\u09AA\u09C1\u09B0", "\u09AE\u09DF\u09AE\u09A8\u09B8\u09BF\u0982\u09B9", "\u0985\u09A8\u09CD\u09AF\u09BE\u09A8\u09CD\u09AF"],
        required: true,
        enabled: true,
        sortOrder: 4
      },
      {
        fieldKey: "delivery_address",
        labelBn: "\u09B8\u09AE\u09CD\u09AA\u09C2\u09B0\u09CD\u09A3 \u09A1\u09C7\u09B2\u09BF\u09AD\u09BE\u09B0\u09BF \u09A0\u09BF\u0995\u09BE\u09A8\u09BE",
        labelEn: "Delivery Address",
        fieldType: "textarea",
        placeholderBn: "\u09AC\u09BE\u09DC\u09BF \u09A8\u0982, \u09B0\u09CB\u09A1, \u098F\u09B2\u09BE\u0995\u09BE / \u09A5\u09BE\u09A8\u09BE \u09B2\u09BF\u0996\u09C1\u09A8",
        options: [],
        required: true,
        enabled: true,
        sortOrder: 5
      }
    ]);
  }
  const [{ value: productCount }] = await db.select({ value: count() }).from(products);
  if (Number(productCount) === 0) {
    await db.insert(products).values([
      {
        nameBn: "\u098F\u09AE\u09C7\u09B0\u09BE\u09B2\u09CD\u09A1 \u09AA\u09CD\u09B0\u09CB \u09AB\u09C1\u099F\u09AC\u09B2 \u0995\u09BF\u099F",
        nameEn: "Emerald Pro Football Kit",
        category: "football",
        descriptionBn: "\u09B9\u09BE\u09B2\u0995\u09BE \u0993 \u0998\u09BE\u09AE \u09B6\u09CB\u09B7\u0995 \u09A1\u099F-\u09A8\u09BF\u099F \u0995\u09BE\u09AA\u09DC\u09C7 \u09A4\u09C8\u09B0\u09BF \u09AA\u09CD\u09B0\u09BF\u09AE\u09BF\u09DF\u09BE\u09AE \u09AB\u09C1\u099F\u09AC\u09B2 \u099C\u09BE\u09B0\u09CD\u09B8\u09BF\u0964 \u09A1\u09BE\u09DF\u09BE\u0997\u09CB\u09A8\u09BE\u09B2 \u09B8\u09CD\u099F\u09CD\u09B0\u09BE\u0987\u09AA \u098F\u09AC\u0982 \u0995\u09BE\u09B8\u09CD\u099F\u09AE \u09AD\u09BF-\u09A8\u09C7\u0995 \u0995\u09B2\u09BE\u09B0 \u099F\u09CD\u09B0\u09BF\u09AE\u0964",
        basePrice: 380,
        fabricDefault: "dot_knit_160",
        collarDefault: "v_neck",
        sleeveDefault: "half",
        primaryColor: "#046A4E",
        secondaryColor: "#FFFFFF",
        accentColor: "#0F172A",
        imageUrl: "/src/assets/images/jersey_emerald_football_1797852109928.jpg",
        featured: true,
        active: true
      },
      {
        nameBn: "\u09B0\u09DF\u09CD\u09AF\u09BE\u09B2 \u09A8\u09C7\u09AD\u09BF \u0995\u09CD\u09B0\u09BF\u0995\u09C7\u099F \u09AA\u09CB\u09B2\u09CB",
        nameEn: "Royal Navy Cricket Polo",
        category: "cricket",
        descriptionBn: "\u099F\u09C1\u09B0\u09CD\u09A8\u09BE\u09AE\u09C7\u09A8\u09CD\u099F \u0993 \u0995\u09B0\u09CD\u09AA\u09CB\u09B0\u09C7\u099F \u0995\u09CD\u09B0\u09BF\u0995\u09C7\u099F \u09A6\u09B2\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u0986\u09B0\u09BE\u09AE\u09A6\u09BE\u09DF\u0995 \u09AA\u09BF\u0995\u09C7 \u09AA\u09B2\u09BF\u09DF\u09C7\u09B8\u09CD\u099F\u09BE\u09B0 \u09AA\u09CB\u09B2\u09CB \u0995\u09B2\u09BE\u09B0 \u099C\u09BE\u09B0\u09CD\u09B8\u09BF, \u099C\u09CD\u09AF\u09BE\u09AE\u09BF\u09A4\u09BF\u0995 \u09B8\u09BE\u0987\u09A1 \u09AA\u09CD\u09AF\u09BE\u09A8\u09C7\u09B2\u09B8\u09B9\u0964",
        basePrice: 460,
        fabricDefault: "pique_poly",
        collarDefault: "polo",
        sleeveDefault: "half",
        primaryColor: "#1E293B",
        secondaryColor: "#DC2626",
        accentColor: "#FFFFFF",
        imageUrl: "/src/assets/images/jersey_cricket_polo_1797852110567.jpg",
        featured: true,
        active: true
      },
      {
        nameBn: "\u0985\u09AC\u09B8\u09BF\u09A1\u09BF\u09DF\u09BE\u09A8 \u0987-\u09B8\u09CD\u09AA\u09CB\u09B0\u09CD\u099F\u09B8 \u09AB\u09C1\u09B2 \u09B8\u09CD\u09B2\u09BF\u09AD",
        nameEn: "Obsidian Esports Full Sleeve",
        category: "esports",
        descriptionBn: "\u0997\u09C7\u09AE\u09BF\u0982 \u0993 \u0987-\u09B8\u09CD\u09AA\u09CB\u09B0\u09CD\u099F\u09B8 \u099F\u09BF\u09AE\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u0986\u09A7\u09C1\u09A8\u09BF\u0995 \u099A\u09BE\u0987\u09A8\u09BF\u099C \u0995\u09B2\u09BE\u09B0 \u0993 \u09AB\u09C1\u09B2 \u09B9\u09BE\u09A4\u09BE \u0987\u09A8\u09CD\u099F\u09BE\u09B0\u09B2\u0995 \u099C\u09BE\u09B0\u09CD\u09B8\u09BF\u0964 \u0989\u099C\u09CD\u099C\u09CD\u09AC\u09B2 \u09B8\u09BE\u09AC\u09B2\u09BF\u09AE\u09C7\u09B6\u09A8 \u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F \u0997\u09CD\u09AF\u09BE\u09B0\u09BE\u09A8\u09CD\u099F\u09BF\u0964",
        basePrice: 520,
        fabricDefault: "interlock_pro",
        collarDefault: "mandarin",
        sleeveDefault: "full",
        primaryColor: "#111827",
        secondaryColor: "#EF4444",
        accentColor: "#F8FAFC",
        imageUrl: "/src/assets/images/jersey_esports_raglan_1797852109364.jpg",
        featured: true,
        active: true
      },
      {
        nameBn: "\u099A\u0995 \u09AE\u09BF\u09A8\u09BF\u09AE\u09BE\u09B2 \u099F\u09CD\u09B0\u09C7\u09A8\u09BF\u0982 \u0993 \u09AE\u09CD\u09AF\u09BE\u09B0\u09BE\u09A5\u09A8",
        nameEn: "Chalk Minimal Training Kit",
        category: "training",
        descriptionBn: "\u09A6\u09CC\u09DC, \u0995\u09CD\u09B2\u09BE\u09AC \u09AA\u09CD\u09B0\u09CD\u09AF\u09BE\u0995\u099F\u09BF\u09B8 \u098F\u09AC\u0982 \u09AC\u09BF\u09B6\u09CD\u09AC\u09AC\u09BF\u09A6\u09CD\u09AF\u09BE\u09B2\u09DF \u0987\u09AD\u09C7\u09A8\u09CD\u099F\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u0986\u09B2\u09CD\u099F\u09CD\u09B0\u09BE-\u09B2\u09BE\u0987\u099F \u09B0\u09BE\u0997\u09B2\u09BE\u09A8 \u09B9\u09BE\u09A4\u09BE \u09B0\u09BE\u0989\u09A8\u09CD\u09A1 \u09A8\u09C7\u0995 \u099C\u09BE\u09B0\u09CD\u09B8\u09BF\u0964",
        basePrice: 340,
        fabricDefault: "mesh_180",
        collarDefault: "round_neck",
        sleeveDefault: "half",
        primaryColor: "#F8FAFC",
        secondaryColor: "#065F46",
        accentColor: "#1E293B",
        imageUrl: "/src/assets/images/jersey_training_minimal_1797852111214.jpg",
        featured: true,
        active: true
      }
    ]);
  }
}

// src/lib/security.ts
import crypto from "node:crypto";
var EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");
function getSessionSecret() {
  const configured = process.env["SESSION_SECRET"];
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SECRET;
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}
function safeCompareStrings(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
function generateOtpCode() {
  return String(crypto.randomInt(1e5, 1e6));
}
function hashOtp(email, otp) {
  return crypto.createHmac("sha256", getSessionSecret()).update(`${email.trim().toLowerCase()}:${otp.trim()}`).digest("hex");
}
function signSessionToken(payload, ttlSeconds = 60 * 60 * 24 * 7) {
  const fullPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1e3) + ttlSeconds
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifySessionToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  if (!safeCompareStrings(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!payload.sub || !payload.email || !payload.role || !payload.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1e3)) return null;
    return payload;
  } catch {
    return null;
  }
}
function isSafeImageInput(value) {
  if (!value) return true;
  if (value.startsWith("/src/assets/images/")) return true;
  if (value.startsWith("data:image/")) {
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(value);
    return match && value.length <= 45e5;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
function sanitizeFieldKey(raw) {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48);
}

// src/lib/mailer.ts
import nodemailer from "nodemailer";
async function sendOtpEmail(email, otp, brandName = "JerseyCraft BD") {
  const host = process.env["SMTP_HOST"];
  const port = Number(process.env["SMTP_PORT"] || 587);
  const user = process.env["SMTP_USER"];
  const pass = process.env["SMTP_PASS"];
  const from = process.env["SMTP_FROM"] || user || "noreply@jerseycraft.bd";
  if (!host || !user || !pass) {
    return {
      sentViaSmtp: false,
      previewNote: "SMTP \u0995\u09A8\u09AB\u09BF\u0997\u09BE\u09B0 \u09A8\u09BE \u09A5\u09BE\u0995\u09BE\u09DF \u09AA\u09CD\u09B0\u09BF\u09AD\u09BF\u0989 \u09AD\u09C7\u09B0\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8 \u0995\u09CB\u09A1 \u09A6\u09C7\u0996\u09BE\u09A8\u09CB \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09B6\u09A8\u09C7 .env \u098F SMTP_HOST/USER/PASS \u09B8\u09C7\u099F \u0995\u09B0\u09C1\u09A8\u0964"
    };
  }
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });
  await transporter.sendMail({
    from: `"${brandName}" <${from}>`,
    to: email,
    subject: `${brandName} \u2014 \u0986\u09AA\u09A8\u09BE\u09B0 \u0987\u09AE\u09C7\u0987\u09B2 \u09AD\u09C7\u09B0\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8 \u0995\u09CB\u09A1 (OTP)`,
    text: `\u0986\u09AA\u09A8\u09BE\u09B0 ${brandName} \u0985\u09CD\u09AF\u09BE\u0995\u09BE\u0989\u09A8\u09CD\u099F \u09AD\u09C7\u09B0\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8 \u0995\u09CB\u09A1 \u09B9\u09B2\u09CB: ${otp}
\u098F\u0987 \u0995\u09CB\u09A1\u099F\u09BF \u09E7\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F \u0995\u09BE\u09B0\u09CD\u09AF\u0995\u09B0 \u09A5\u09BE\u0995\u09AC\u09C7\u0964`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin: 0 0 12px; color: #0f172a;">${brandName}</h2>
        <p style="margin: 0 0 16px; color: #334155;">\u0986\u09AA\u09A8\u09BE\u09B0 \u0985\u09CD\u09AF\u09BE\u0995\u09BE\u0989\u09A8\u09CD\u099F \u09AD\u09C7\u09B0\u09BF\u09AB\u09BE\u0987 \u0995\u09B0\u09A4\u09C7 \u09A8\u09BF\u099A\u09C7\u09B0 \u09EC-\u09A1\u09BF\u099C\u09BF\u099F\u09C7\u09B0 OTP \u0995\u09CB\u09A1\u099F\u09BF \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u09C1\u09A8:</p>
        <div style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #065f46; background: #ecfdf5; padding: 16px; text-align: center; border-radius: 8px; margin-bottom: 16px;">
          ${otp}
        </div>
        <p style="margin: 0; font-size: 13px; color: #64748b;">\u098F\u0987 \u0995\u09CB\u09A1\u099F\u09BF \u0986\u0997\u09BE\u09AE\u09C0 \u09E7\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F \u0995\u09BE\u09B0\u09CD\u09AF\u0995\u09B0 \u09A5\u09BE\u0995\u09AC\u09C7\u0964 \u0986\u09AA\u09A8\u09BF \u09AF\u09A6\u09BF \u098F\u0987 \u0985\u09A8\u09C1\u09B0\u09CB\u09A7 \u09A8\u09BE \u0995\u09B0\u09C7 \u09A5\u09BE\u0995\u09C7\u09A8, \u09A4\u09AC\u09C7 \u0987\u09AE\u09C7\u0987\u09B2\u099F\u09BF \u0989\u09AA\u09C7\u0995\u09CD\u09B7\u09BE \u0995\u09B0\u09C1\u09A8\u0964</p>
      </div>
    `
  });
  return { sentViaSmtp: true };
}

// src/middleware/auth.ts
import crypto2 from "node:crypto";
import { eq } from "drizzle-orm";

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "elegant-epoch-64flp",
  appId: "1:284882593965:web:90b40d4a319fd931e43e24",
  apiKey: "AIzaSyCytbfhd0TExlQcTAsJcjnq-Gu-Of8ZXys",
  authDomain: "elegant-epoch-64flp.firebaseapp.com",
  storageBucket: "elegant-epoch-64flp.firebasestorage.app",
  messagingSenderId: "284882593965",
  measurementId: "",
  oAuthClientId: "284882593965-fi5uppg1ck8iqpgdb13b0ie0idr7pjo8.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// src/middleware/auth.ts
var cachedCerts = null;
async function getGooglePublicCerts() {
  if (cachedCerts && Date.now() < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }
  const resp = await fetch(
    "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com"
  );
  if (!resp.ok) {
    throw new Error("Failed to fetch Google public certificates");
  }
  const cacheControl = resp.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1e3 : 36e5;
  const certs = await resp.json();
  cachedCerts = { certs, expiresAt: Date.now() + ttlMs };
  return certs;
}
async function verifyFirebaseIdTokenWithCrypto(token) {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid JWT format");
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf8"));
  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Invalid JWT header");
  }
  const certs = await getGooglePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error("Unknown JWT signing key");
  }
  const verifier = crypto2.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const isValidSig = verifier.verify(cert, Buffer.from(signatureB64, "base64url"));
  if (!isValidSig) {
    throw new Error("Invalid JWT signature");
  }
  const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  const now = Math.floor(Date.now() / 1e3);
  const projectId = firebase_applet_config_default.projectId;
  if (payload.iss !== `https://securetoken.google.com/${projectId}` || payload.aud !== projectId || !payload.sub || typeof payload.exp !== "number" || payload.exp <= now || typeof payload.iat !== "number" || payload.iat > now + 300) {
    throw new Error("Invalid JWT claims");
  }
  return {
    uid: payload.sub,
    email: payload.email,
    email_verified: payload.email_verified,
    name: payload.name
  };
}
async function verifyFirebaseIdToken(token) {
  if (process.env["VERCEL"]) {
    return verifyFirebaseIdTokenWithCrypto(token);
  }
  try {
    const appPkg = "firebase-admin/app";
    const authPkg = "firebase-admin/auth";
    const { initializeApp, getApps, getApp } = await import(
      /* @vite-ignore */
      appPkg
    );
    const { getAuth } = await import(
      /* @vite-ignore */
      authPkg
    );
    const adminApp = getApps().length ? getApp() : initializeApp({ projectId: firebase_applet_config_default.projectId });
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email,
      email_verified: decoded.email_verified,
      name: decoded.name
    };
  } catch (err) {
    const code = err && typeof err === "object" && "code" in err ? String(err.code) : "";
    const msg = err instanceof Error ? err.message : "";
    if (code === "ERR_REQUIRE_ESM" || msg.includes("ERR_REQUIRE_ESM") || msg.includes("require() of ES Module")) {
      return verifyFirebaseIdTokenWithCrypto(token);
    }
    throw err;
  }
}
var requireCustomerAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "\u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0995\u09B0\u09A4\u09C7 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u09B2\u0997\u0987\u09A8 \u09AC\u09BE \u09B0\u09C7\u099C\u09BF\u09B8\u09CD\u099F\u09CD\u09B0\u09C7\u09B6\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "\u0985\u09A8\u09A8\u09C1\u09AE\u09CB\u09A6\u09BF\u09A4 \u0985\u09CD\u09AF\u09BE\u0995\u09CD\u09B8\u09C7\u09B8\u0964" });
    return;
  }
  const session = verifySessionToken(token);
  if (session && session.role === "customer") {
    const userIdNum = Number(session.sub);
    if (!Number.isInteger(userIdNum) || userIdNum <= 0) {
      res.status(401).json({ error: "\u0985\u09AC\u09C8\u09A7 \u09B8\u09C7\u09B6\u09A8\u0964" });
      return;
    }
    try {
      const [found] = await db.select().from(users).where(eq(users.id, userIdNum)).limit(1);
      if (!found) {
        res.status(401).json({ error: "\u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0\u0995\u09BE\u09B0\u09C0 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
        return;
      }
      req.customer = { userId: found.id, email: found.email, uid: found.uid };
      next();
      return;
    } catch (error) {
      console.error("Customer session lookup error:", error);
      res.status(500).json({ error: "\u09B8\u09BE\u09B0\u09CD\u09AD\u09BE\u09B0 \u09A4\u09CD\u09B0\u09C1\u099F\u09BF\u0964 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u09AA\u09B0\u09C7 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964" });
      return;
    }
  }
  try {
    const decoded = await verifyFirebaseIdToken(token);
    const email = (decoded.email ?? "").trim().toLowerCase();
    if (!email) {
      res.status(401).json({ error: "\u0985\u09AC\u09C8\u09A7 \u0997\u09C1\u0997\u09B2 \u0985\u09CD\u09AF\u09BE\u0995\u09BE\u0989\u09A8\u09CD\u099F\u0964" });
      return;
    }
    const [upserted] = await db.insert(users).values({
      uid: decoded.uid,
      email,
      emailVerified: Boolean(decoded.email_verified ?? true),
      fullName: decoded.name ?? ""
    }).onConflictDoUpdate({
      target: users.email,
      set: {
        uid: decoded.uid,
        emailVerified: true,
        updatedAt: /* @__PURE__ */ new Date()
      }
    }).returning();
    req.customer = {
      userId: upserted.id,
      email: upserted.email,
      uid: upserted.uid
    };
    next();
  } catch (error) {
    console.error("Token verification failed:", error);
    res.status(401).json({ error: "\u0986\u09AA\u09A8\u09BE\u09B0 \u09B2\u0997\u0987\u09A8 \u09B8\u09C7\u09B6\u09A8\u09C7\u09B0 \u09AE\u09C7\u09DF\u09BE\u09A6 \u09B6\u09C7\u09B7 \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u0986\u09AC\u09BE\u09B0 \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
  }
};
var requireAdminAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "\u098F\u09A1\u09AE\u09BF\u09A8 \u09B2\u0997\u0987\u09A8 \u09AA\u09CD\u09B0\u09DF\u09CB\u099C\u09A8\u0964" });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  const session = verifySessionToken(token);
  if (!session || session.role !== "admin") {
    res.status(401).json({ error: "\u0985\u09A8\u09A8\u09C1\u09AE\u09CB\u09A6\u09BF\u09A4 \u098F\u09A1\u09AE\u09BF\u09A8 \u0985\u09CD\u09AF\u09BE\u0995\u09CD\u09B8\u09C7\u09B8\u0964" });
    return;
  }
  req.admin = {
    id: session.sub,
    email: session.email,
    name: session.name ?? "Admin"
  };
  next();
};

// src/shared/types.ts
var COLLAR_OPTIONS = [
  { id: "round_neck", labelBn: "\u09B0\u09BE\u0989\u09A8\u09CD\u09A1 \u09A8\u09C7\u0995 (\u0997\u09CB\u09B2 \u0997\u09B2\u09BE)", labelEn: "Round Neck", priceAdd: 0 },
  { id: "v_neck", labelBn: "\u09AD\u09BF-\u09A8\u09C7\u0995 \u0997\u09B2\u09BE", labelEn: "V-Neck", priceAdd: 20 },
  { id: "polo", labelBn: "\u09AA\u09CB\u09B2\u09CB \u0995\u09B2\u09BE\u09B0", labelEn: "Polo Collar", priceAdd: 60 },
  { id: "mandarin", labelBn: "\u099A\u09BE\u0987\u09A8\u09BF\u099C / \u09AC\u09CD\u09AF\u09BE\u09A8\u09CD\u09A1 \u0995\u09B2\u09BE\u09B0", labelEn: "Mandarin Collar", priceAdd: 45 }
];
var SLEEVE_OPTIONS = [
  { id: "half", labelBn: "\u09B9\u09BE\u09AB \u09B9\u09BE\u09A4\u09BE", labelEn: "Half Sleeve", priceAdd: 0 },
  { id: "full", labelBn: "\u09AB\u09C1\u09B2 \u09B9\u09BE\u09A4\u09BE", labelEn: "Full Sleeve", priceAdd: 80 },
  { id: "sleeveless", labelBn: "\u09B8\u09CD\u09B2\u09BF\u09AD\u09B2\u09C7\u09B8 (\u09B9\u09BE\u09A4\u09BE \u099B\u09BE\u09DC\u09BE)", labelEn: "Sleeveless", priceAdd: -20 }
];
var FABRIC_OPTIONS = [
  { id: "dot_knit_160", labelBn: "\u09A1\u099F \u09A8\u09BF\u099F \u09E7\u09EC\u09E6 GSM", labelEn: "Dot Knit 160 GSM", priceAdd: 0 },
  { id: "mesh_180", labelBn: "\u09AA\u09CD\u09B0\u09CB \u09AE\u09C7\u09B6 \u09E7\u09EE\u09E6 GSM", labelEn: "Pro Mesh 180 GSM", priceAdd: 40 },
  { id: "pique_poly", labelBn: "\u09AA\u09BF\u0995\u09C7 \u09AA\u09B2\u09BF\u09DF\u09C7\u09B8\u09CD\u099F\u09BE\u09B0 \u09E7\u09EF\u09E6 GSM", labelEn: "Pique Poly 190 GSM", priceAdd: 70 },
  { id: "interlock_pro", labelBn: "\u0987\u09A8\u09CD\u099F\u09BE\u09B0\u09B2\u0995 \u09AA\u09CD\u09B0\u09BF\u09AE\u09BF\u09DF\u09BE\u09AE \u09E8\u09E8\u09E6 GSM", labelEn: "Interlock 220 GSM", priceAdd: 110 }
];
var PRINT_OPTIONS = [
  { id: "sublimation", labelBn: "\u09AB\u09C1\u09B2 \u09B8\u09BE\u09AC\u09B2\u09BF\u09AE\u09C7\u09B6\u09A8 \u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F", labelEn: "Full Sublimation", priceAdd: 0 },
  { id: "dtf", labelBn: "DTF \u09B9\u09BE\u0987-\u09A1\u09C7\u09A8\u09B8\u09BF\u099F\u09BF \u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F", labelEn: "DTF Print", priceAdd: 45 },
  { id: "embroidery", labelBn: "\u09A5\u09CD\u09B0\u09C7\u09A1 \u098F\u09AE\u09AC\u09CD\u09B0\u09DF\u09A1\u09BE\u09B0\u09BF \u09B2\u09CB\u0997\u09CB", labelEn: "Embroidery", priceAdd: 85 }
];
function calculateUnitPrice(basePrice, collar, sleeve, fabric, print) {
  const c = COLLAR_OPTIONS.find((x) => x.id === collar)?.priceAdd ?? 0;
  const s = SLEEVE_OPTIONS.find((x) => x.id === sleeve)?.priceAdd ?? 0;
  const f = FABRIC_OPTIONS.find((x) => x.id === fabric)?.priceAdd ?? 0;
  const p = PRINT_OPTIONS.find((x) => x.id === print)?.priceAdd ?? 0;
  return Math.max(150, basePrice + c + s + f + p);
}

// src/server/app.ts
var VALID_COLLARS = new Set(COLLAR_OPTIONS.map((x) => x.id));
var VALID_SLEEVES = new Set(SLEEVE_OPTIONS.map((x) => x.id));
var VALID_FABRICS = new Set(FABRIC_OPTIONS.map((x) => x.id));
var VALID_PRINTS = new Set(PRINT_OPTIONS.map((x) => x.id));
var VALID_PAYMENTS = /* @__PURE__ */ new Set(["bkash", "nagad", "dbbl", "pay_later"]);
var VALID_ORDER_STATUSES = /* @__PURE__ */ new Set([
  "pending",
  "confirmed",
  "in_production",
  "shipped",
  "delivered",
  "cancelled"
]);
var VALID_PAYMENT_STATUSES = /* @__PURE__ */ new Set(["unpaid", "verification_pending", "paid"]);
async function getSettings() {
  await ensureSeeded();
  const [settings] = await db.select().from(storeSettings).where(eq2(storeSettings.id, 1)).limit(1);
  return settings;
}
function createApp() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));
  app.use("/api", (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      handler: "v2-lazy",
      nodeVersion: process.version,
      envConfigured: {
        sqlHost: Boolean(process.env["SQL_HOST"]?.trim()),
        sqlUser: Boolean(process.env["SQL_USER"]?.trim()),
        sqlPassword: Boolean(process.env["SQL_PASSWORD"]?.trim()),
        sqlDbName: Boolean(process.env["SQL_DB_NAME"]?.trim()),
        sessionSecret: Boolean(process.env["SESSION_SECRET"]?.trim())
      }
    });
  });
  app.get("/api/public/bootstrap", async (_req, res) => {
    try {
      await ensureSeeded();
      const [settings] = await db.select().from(storeSettings).where(eq2(storeSettings.id, 1)).limit(1);
      const activeProducts = await db.select().from(products).where(eq2(products.active, true)).orderBy(desc(products.featured), asc(products.id));
      const fields = await db.select().from(registrationFields).where(eq2(registrationFields.enabled, true)).orderBy(asc(registrationFields.sortOrder), asc(registrationFields.id));
      res.json({
        settings,
        products: activeProducts,
        registrationFields: fields
      });
    } catch (error) {
      console.error("Bootstrap error:", error);
      const pgCode = error && typeof error === "object" && "code" in error && String(error.code) || (error && typeof error === "object" && "cause" in error && error.cause?.code ? String(error.cause?.code) : "");
      let message = "\u09A1\u09BE\u099F\u09BE \u09B2\u09CB\u09A1 \u0995\u09B0\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u0986\u09AC\u09BE\u09B0 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964";
      if (pgCode === "42P01") {
        message = "\u09A1\u09BE\u099F\u09BE\u09AC\u09C7\u099C\u09C7 \u099F\u09C7\u09AC\u09BF\u09B2 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964 Neon SQL Editor-\u098F neon_schema.sql \u0995\u09CB\u09A1\u099F\u09BF \u098F\u0995\u09AC\u09BE\u09B0 Run \u0995\u09B0\u09C1\u09A8\u0964";
      } else if (pgCode === "28P01") {
        message = "\u09A1\u09BE\u099F\u09BE\u09AC\u09C7\u099C \u0987\u0989\u099C\u09BE\u09B0 \u09AC\u09BE \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09AD\u09C1\u09B2\u0964 Vercel Environment Variables-\u098F SQL_USER \u0993 SQL_PASSWORD \u099A\u09C7\u0995 \u0995\u09B0\u09C1\u09A8\u0964";
      } else if (pgCode === "ENOTFOUND" || pgCode === "EAI_AGAIN") {
        message = "SQL_HOST \u0996\u09C1\u0981\u099C\u09C7 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964 Vercel-\u098F \u09B6\u09C1\u09A7\u09C1 Neon Host (\u09AF\u09C7\u09AE\u09A8: ep-xxx.neon.tech) \u09A6\u09BF\u09A8\u0964";
      } else if (pgCode === "3D000") {
        message = "\u09A1\u09BE\u099F\u09BE\u09AC\u09C7\u099C \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964 Vercel-\u098F SQL_DB_NAME (\u09AF\u09C7\u09AE\u09A8: neondb) \u099A\u09C7\u0995 \u0995\u09B0\u09C1\u09A8\u0964";
      }
      res.status(500).json({ error: message, code: pgCode || void 0 });
    }
  });
  app.get("/api/public/orders/track/:orderCode", async (req, res) => {
    try {
      await ensureSeeded();
      const code = String(req.params.orderCode || "").trim().toUpperCase();
      if (!code || code.length < 4 || code.length > 32) {
        res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0995\u09CB\u09A1 \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      const [order] = await db.select({
        orderCode: orders.orderCode,
        productName: orders.productName,
        totalQuantity: orders.totalQuantity,
        orderStatus: orders.orderStatus,
        paymentStatus: orders.paymentStatus,
        paymentMethod: orders.paymentMethod,
        totalAmount: orders.totalAmount,
        teamName: orders.teamName,
        createdAt: orders.createdAt,
        updatedAt: orders.updatedAt
      }).from(orders).where(eq2(orders.orderCode, code)).limit(1);
      if (!order) {
        res.status(404).json({ error: "\u098F\u0987 \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0995\u09CB\u09A1\u099F\u09BF \u0996\u09C1\u0981\u099C\u09C7 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
        return;
      }
      res.json({ order });
    } catch (error) {
      console.error("Track order error:", error);
      res.status(500).json({ error: "\u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u099F\u09CD\u09B0\u09CD\u09AF\u09BE\u0995 \u0995\u09B0\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
    }
  });
  app.post("/api/auth/send-otp", async (req, res) => {
    try {
      await ensureSeeded();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const purpose = String(req.body?.purpose || "register") === "verify" ? "verify" : "register";
      if (!isValidEmail(email)) {
        res.status(400).json({ error: "\u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u098F\u0995\u099F\u09BF \u09B8\u09A0\u09BF\u0995 \u0987\u09AE\u09C7\u0987\u09B2 \u09A0\u09BF\u0995\u09BE\u09A8\u09BE \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      if (purpose === "register") {
        const [existing] = await db.select({ id: users.id }).from(users).where(eq2(users.email, email)).limit(1);
        if (existing) {
          res.status(409).json({ error: "\u098F\u0987 \u0987\u09AE\u09C7\u0987\u09B2\u099F\u09BF \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09A8\u09BF\u09AC\u09A8\u09CD\u09A7\u09BF\u09A4\u0964 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
          return;
        }
      }
      const otp = generateOtpCode();
      const otpHash = hashOtp(email, otp);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1e3);
      await db.insert(emailOtps).values({
        email,
        otpHash,
        purpose,
        expiresAt,
        attempts: 0,
        used: false
      });
      const settings = await getSettings();
      const mailResult = await sendOtpEmail(email, otp, settings?.brandName || "JerseyCraft BD");
      res.json({
        sent: true,
        sentViaSmtp: mailResult.sentViaSmtp,
        message: mailResult.sentViaSmtp ? "\u0986\u09AA\u09A8\u09BE\u09B0 \u0987\u09AE\u09C7\u0987\u09B2\u09C7 \u09EC-\u09A1\u09BF\u099C\u09BF\u099F\u09C7\u09B0 OTP \u0995\u09CB\u09A1 \u09AA\u09BE\u09A0\u09BE\u09A8\u09CB \u09B9\u09DF\u09C7\u099B\u09C7\u0964" : "\u09AD\u09C7\u09B0\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8 \u0995\u09CB\u09A1 \u09A4\u09C8\u09B0\u09BF \u09B9\u09DF\u09C7\u099B\u09C7\u0964",
        previewNote: mailResult.previewNote,
        ...mailResult.sentViaSmtp ? {} : { devPreviewOtp: otp }
      });
    } catch (error) {
      console.error("Send OTP error:", error);
      res.status(500).json({ error: "OTP \u09AA\u09BE\u09A0\u09BE\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u0986\u09AC\u09BE\u09B0 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964" });
    }
  });
  app.post("/api/auth/register", async (req, res) => {
    try {
      await ensureSeeded();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      const otp = String(req.body?.otp || "").trim();
      const rawCustomFields = req.body?.customFields && typeof req.body.customFields === "object" ? req.body.customFields : {};
      if (!isValidEmail(email)) {
        res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u0987\u09AE\u09C7\u0987\u09B2 \u09A0\u09BF\u0995\u09BE\u09A8\u09BE \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: "\u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u0995\u09AE\u09AA\u0995\u09CD\u09B7\u09C7 \u09EC \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
        return;
      }
      if (!/^\d{6}$/.test(otp)) {
        res.status(400).json({ error: "\u09EC-\u09A1\u09BF\u099C\u09BF\u099F\u09C7\u09B0 \u09B8\u09A0\u09BF\u0995 \u0987\u09AE\u09C7\u0987\u09B2 OTP \u0995\u09CB\u09A1 \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      const [existing] = await db.select({ id: users.id }).from(users).where(eq2(users.email, email)).limit(1);
      if (existing) {
        res.status(409).json({ error: "\u098F\u0987 \u0987\u09AE\u09C7\u0987\u09B2\u099F\u09BF \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09A8\u09BF\u09AC\u09A8\u09CD\u09A7\u09BF\u09A4\u0964 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
        return;
      }
      const [otpRow] = await db.select().from(emailOtps).where(
        and(
          eq2(emailOtps.email, email),
          eq2(emailOtps.used, false),
          gt(emailOtps.expiresAt, /* @__PURE__ */ new Date())
        )
      ).orderBy(desc(emailOtps.createdAt)).limit(1);
      if (!otpRow) {
        res.status(400).json({ error: "OTP \u0995\u09CB\u09A1\u099F\u09BF\u09B0 \u09AE\u09C7\u09DF\u09BE\u09A6 \u09B6\u09C7\u09B7 \u0985\u09A5\u09AC\u09BE \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964 \u09A8\u09A4\u09C1\u09A8 OTP \u09A8\u09BF\u09A8\u0964" });
        return;
      }
      if (otpRow.attempts >= 5) {
        res.status(429).json({ error: "\u0985\u09A4\u09BF\u09B0\u09BF\u0995\u09CD\u09A4 \u09AD\u09C1\u09B2 \u099A\u09C7\u09B7\u09CD\u099F\u09BE\u09B0 \u0995\u09BE\u09B0\u09A3\u09C7 OTP \u09AC\u09BE\u09A4\u09BF\u09B2 \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u09A8\u09A4\u09C1\u09A8 OTP \u09A8\u09BF\u09A8\u0964" });
        return;
      }
      const expectedHash = hashOtp(email, otp);
      if (!safeCompareStrings(otpRow.otpHash, expectedHash)) {
        await db.update(emailOtps).set({ attempts: otpRow.attempts + 1 }).where(eq2(emailOtps.id, otpRow.id));
        res.status(400).json({ error: "OTP \u0995\u09CB\u09A1\u099F\u09BF \u09B8\u09A0\u09BF\u0995 \u09A8\u09DF\u0964 \u0986\u09AC\u09BE\u09B0 \u099A\u09C7\u0995 \u0995\u09B0\u09C1\u09A8\u0964" });
        return;
      }
      const enabledFields = await db.select().from(registrationFields).where(eq2(registrationFields.enabled, true)).orderBy(asc(registrationFields.sortOrder));
      const cleanedFields = {};
      for (const field of enabledFields) {
        const val = String(rawCustomFields[field.fieldKey] ?? "").trim().slice(0, 500);
        if (field.required && !val) {
          res.status(400).json({ error: `\u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 "${field.labelBn}" \u09AA\u09C2\u09B0\u09A3 \u0995\u09B0\u09C1\u09A8\u0964` });
          return;
        }
        cleanedFields[field.fieldKey] = val;
      }
      await db.update(emailOtps).set({ used: true }).where(eq2(emailOtps.id, otpRow.id));
      const fullName = cleanedFields["full_name"] || String(req.body?.fullName || "").trim() || email.split("@")[0];
      const phone = cleanedFields["phone"] || String(req.body?.phone || "").trim();
      const passwordHash = hashPassword(password);
      const [created] = await db.insert(users).values({
        email,
        passwordHash,
        emailVerified: true,
        fullName,
        phone,
        customFields: cleanedFields
      }).returning();
      const token = signSessionToken({
        sub: String(created.id),
        email: created.email,
        role: "customer",
        name: created.fullName
      });
      res.status(201).json({
        token,
        user: {
          id: created.id,
          email: created.email,
          fullName: created.fullName,
          phone: created.phone,
          emailVerified: created.emailVerified,
          customFields: created.customFields
        }
      });
    } catch (error) {
      console.error("Register error:", error);
      res.status(500).json({ error: "\u09B0\u09C7\u099C\u09BF\u09B8\u09CD\u099F\u09CD\u09B0\u09C7\u09B6\u09A8 \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u0995\u09B0\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
    }
  });
  app.post("/api/auth/login", async (req, res) => {
    try {
      await ensureSeeded();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      if (!isValidEmail(email) || !password) {
        res.status(400).json({ error: "\u0987\u09AE\u09C7\u0987\u09B2 \u098F\u09AC\u0982 \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      const [user] = await db.select().from(users).where(eq2(users.email, email)).limit(1);
      if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({ error: "\u0987\u09AE\u09C7\u0987\u09B2 \u0985\u09A5\u09AC\u09BE \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09B8\u09A0\u09BF\u0995 \u09A8\u09DF\u0964" });
        return;
      }
      const token = signSessionToken({
        sub: String(user.id),
        email: user.email,
        role: "customer",
        name: user.fullName
      });
      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          emailVerified: user.emailVerified,
          customFields: user.customFields
        }
      });
    } catch (error) {
      console.error("Customer login error:", error);
      res.status(500).json({ error: "\u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
    }
  });
  app.get("/api/auth/me", requireCustomerAuth, async (req, res) => {
    try {
      const [user] = await db.select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        phone: users.phone,
        emailVerified: users.emailVerified,
        customFields: users.customFields,
        uid: users.uid
      }).from(users).where(eq2(users.id, req.customer.userId)).limit(1);
      if (!user) {
        res.status(404).json({ error: "\u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0\u0995\u09BE\u09B0\u09C0 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
        return;
      }
      res.json({
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          emailVerified: user.emailVerified,
          customFields: user.customFields,
          hasFirebaseUid: Boolean(user.uid)
        }
      });
    } catch (error) {
      console.error("Get me error:", error);
      res.status(500).json({ error: "\u09AA\u09CD\u09B0\u09CB\u09AB\u09BE\u0987\u09B2 \u09B2\u09CB\u09A1 \u0995\u09B0\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
    }
  });
  app.put("/api/auth/profile", requireCustomerAuth, async (req, res) => {
    try {
      const enabledFields = await db.select().from(registrationFields).where(eq2(registrationFields.enabled, true)).orderBy(asc(registrationFields.sortOrder));
      const rawCustomFields = req.body?.customFields && typeof req.body.customFields === "object" ? req.body.customFields : {};
      const cleanedFields = {};
      for (const field of enabledFields) {
        const val = String(rawCustomFields[field.fieldKey] ?? "").trim().slice(0, 500);
        if (field.required && !val) {
          res.status(400).json({ error: `\u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 "${field.labelBn}" \u09AA\u09C2\u09B0\u09A3 \u0995\u09B0\u09C1\u09A8\u0964` });
          return;
        }
        cleanedFields[field.fieldKey] = val;
      }
      const fullName = cleanedFields["full_name"] || String(req.body?.fullName || "").trim().slice(0, 120);
      const phone = cleanedFields["phone"] || String(req.body?.phone || "").trim().slice(0, 40);
      const [updated] = await db.update(users).set({
        fullName,
        phone,
        customFields: cleanedFields,
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq2(users.id, req.customer.userId)).returning({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        phone: users.phone,
        emailVerified: users.emailVerified,
        customFields: users.customFields
      });
      res.json({ user: updated });
    } catch (error) {
      console.error("Profile update error:", error);
      res.status(500).json({ error: "\u09AA\u09CD\u09B0\u09CB\u09AB\u09BE\u0987\u09B2 \u0986\u09AA\u09A1\u09C7\u099F \u0995\u09B0\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
    }
  });
  app.get("/api/orders/mine", requireCustomerAuth, async (req, res) => {
    try {
      const rows = await db.select().from(orders).where(eq2(orders.userId, req.customer.userId)).orderBy(desc(orders.createdAt));
      res.json({ orders: rows });
    } catch (error) {
      console.error("Fetch customer orders error:", error);
      res.status(500).json({ error: "\u0986\u09AA\u09A8\u09BE\u09B0 \u0985\u09B0\u09CD\u09A1\u09BE\u09B0\u0997\u09C1\u09B2\u09CB \u09B2\u09CB\u09A1 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.post("/api/orders", requireCustomerAuth, async (req, res) => {
    try {
      await ensureSeeded();
      const settings = await getSettings();
      const minQty = settings?.minOrderQuantity ?? 10;
      const deliveryCharge = settings?.deliveryCharge ?? 120;
      const body = req.body ?? {};
      const productIdRaw = body.productId ? Number(body.productId) : null;
      const isCustomDesign = Boolean(body.isCustomDesign);
      let productRow = null;
      if (productIdRaw && Number.isInteger(productIdRaw) && productIdRaw > 0) {
        const [found] = await db.select().from(products).where(eq2(products.id, productIdRaw)).limit(1);
        if (found) productRow = found;
      }
      const collarType = String(body.collarType || "round_neck");
      const sleeveType = String(body.sleeveType || "half");
      const fabricType = String(body.fabricType || "dot_knit_160");
      const printMethod = String(body.printMethod || "sublimation");
      const paymentMethod = String(body.paymentMethod || "pay_later");
      if (!VALID_COLLARS.has(collarType) || !VALID_SLEEVES.has(sleeveType) || !VALID_FABRICS.has(fabricType) || !VALID_PRINTS.has(printMethod)) {
        res.status(400).json({ error: "\u099C\u09BE\u09B0\u09CD\u09B8\u09BF\u09B0 \u0995\u09B2\u09BE\u09B0, \u09B9\u09BE\u09A4\u09BE, \u0995\u09BE\u09AA\u09DC \u09AC\u09BE \u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F \u0985\u09AA\u09B6\u09A8\u099F\u09BF \u09B8\u09A0\u09BF\u0995 \u09A8\u09DF\u0964" });
        return;
      }
      if (!VALID_PAYMENTS.has(paymentMethod)) {
        res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09AE\u09BE\u09A7\u09CD\u09AF\u09AE \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
        return;
      }
      const logoDataUrl = String(body.logoDataUrl || "").trim();
      const customDesignDataUrl = String(body.customDesignDataUrl || "").trim();
      if (!isSafeImageInput(logoDataUrl) || !isSafeImageInput(customDesignDataUrl)) {
        res.status(400).json({ error: "\u09B6\u09C1\u09A7\u09C1\u09AE\u09BE\u09A4\u09CD\u09B0 PNG, JPG \u09AC\u09BE WEBP \u099B\u09AC\u09BF \u0986\u09AA\u09B2\u09CB\u09A1 \u0995\u09B0\u09BE \u09AF\u09BE\u09AC\u09C7 (\u09B8\u09B0\u09CD\u09AC\u09CB\u099A\u09CD\u099A \u09E9 \u098F\u09AE\u09AC\u09BF)\u0964" });
        return;
      }
      const rawSizes = body.sizeBreakdown && typeof body.sizeBreakdown === "object" ? body.sizeBreakdown : {};
      const sizeBreakdown = {};
      let totalQuantity = 0;
      for (const sz of ["S", "M", "L", "XL", "XXL", "3XL"]) {
        const n = Math.max(0, Math.min(5e3, Math.floor(Number(rawSizes[sz] || 0))));
        sizeBreakdown[sz] = Number.isFinite(n) ? n : 0;
        totalQuantity += sizeBreakdown[sz];
      }
      if (totalQuantity < minQty) {
        res.status(400).json({
          error: `\u09B8\u09B0\u09CD\u09AC\u09A8\u09BF\u09AE\u09CD\u09A8 ${minQty} \u09AA\u09BF\u09B8 \u099C\u09BE\u09B0\u09CD\u09B8\u09BF \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0995\u09B0\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964 \u0986\u09AA\u09A8\u09BF \u09A6\u09BF\u09DF\u09C7\u099B\u09C7\u09A8 ${totalQuantity} \u09AA\u09BF\u09B8\u0964`
        });
        return;
      }
      const paymentSenderNumber = String(body.paymentSenderNumber || "").trim().slice(0, 32);
      const paymentTrxId = String(body.paymentTrxId || "").trim().slice(0, 64);
      if (paymentMethod !== "pay_later" && (!paymentSenderNumber || !paymentTrxId)) {
        res.status(400).json({ error: "\u09AE\u09CB\u09AC\u09BE\u0987\u09B2 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u09AA\u09CD\u09B0\u09C7\u09B0\u0995\u09C7\u09B0 \u09A8\u09AE\u09CD\u09AC\u09B0 \u0993 \u099F\u09CD\u09B0\u09BE\u09A8\u099C\u09C7\u0995\u09B6\u09A8 \u0986\u0987\u09A1\u09BF (TrxID) \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      const rawRoster = Array.isArray(body.playerRoster) ? body.playerRoster : [];
      const playerRoster = rawRoster.slice(0, 200).map((item) => {
        const r = item;
        return {
          name: String(r?.name || "").trim().slice(0, 40),
          number: String(r?.number || "").trim().slice(0, 6),
          size: String(r?.size || "M").trim().slice(0, 6)
        };
      }).filter((r) => r.name || r.number);
      const basePrice = productRow ? productRow.basePrice : 420;
      const unitPrice = calculateUnitPrice(basePrice, collarType, sleeveType, fabricType, printMethod);
      const subtotal = unitPrice * totalQuantity;
      const totalAmount = subtotal + deliveryCharge;
      const [customerRow] = await db.select().from(users).where(eq2(users.id, req.customer.userId)).limit(1);
      const customerSnapshot = {
        fullName: customerRow?.fullName || String(body.contactName || "").trim() || req.customer.email,
        email: customerRow?.email || req.customer.email,
        phone: customerRow?.phone || String(body.contactPhone || "").trim(),
        customFields: customerRow?.customFields || {}
      };
      const randomSuffix = Math.floor(1e3 + Math.random() * 9e3);
      const orderCode = `JC-${(/* @__PURE__ */ new Date()).getFullYear()}-${randomSuffix}`;
      const paymentStatus = paymentMethod === "pay_later" ? "unpaid" : "verification_pending";
      const [created] = await db.insert(orders).values({
        orderCode,
        userId: req.customer.userId,
        productId: productRow ? productRow.id : null,
        productName: isCustomDesign ? "\u0995\u09BE\u09B8\u09CD\u099F\u09AE \u0986\u09AA\u09B2\u09CB\u09A1 \u09A1\u09BF\u099C\u09BE\u0987\u09A8 \u099C\u09BE\u09B0\u09CD\u09B8\u09BF" : productRow?.nameBn || "\u0995\u09BE\u09B8\u09CD\u099F\u09AE \u099F\u09BF\u09AE \u099C\u09BE\u09B0\u09CD\u09B8\u09BF",
        isCustomDesign,
        collarType,
        sleeveType,
        fabricType,
        printMethod,
        primaryColor: String(body.primaryColor || "#046A4E").slice(0, 20),
        secondaryColor: String(body.secondaryColor || "#FFFFFF").slice(0, 20),
        accentColor: String(body.accentColor || "#0F172A").slice(0, 20),
        teamName: String(body.teamName || "").trim().slice(0, 80),
        logoDataUrl,
        customDesignDataUrl,
        sizeBreakdown,
        playerRoster,
        totalQuantity,
        unitPrice,
        subtotal,
        deliveryCharge,
        totalAmount,
        paymentMethod,
        paymentStatus,
        paymentSenderNumber,
        paymentTrxId,
        orderStatus: "pending",
        customerNote: String(body.customerNote || "").trim().slice(0, 600),
        adminNote: "",
        customerSnapshot
      }).returning();
      res.status(201).json({ order: created });
    } catch (error) {
      console.error("Create order error:", error);
      res.status(500).json({ error: "\u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u099C\u09AE\u09BE \u09A6\u09BF\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u0986\u09AC\u09BE\u09B0 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964" });
    }
  });
  app.get("/api/admin/status", async (_req, res) => {
    try {
      await ensureSeeded();
      const envPasswordConfigured = Boolean(process.env["ADMIN_PASSWORD"] && process.env["ADMIN_PASSWORD"].length >= 6);
      const [{ value: adminCount }] = await db.select({ value: count2() }).from(admins);
      res.json({
        envPasswordConfigured,
        needsSetup: !envPasswordConfigured && Number(adminCount) === 0,
        hasAdminAccount: Number(adminCount) > 0
      });
    } catch (error) {
      console.error("Admin status error:", error);
      res.status(500).json({ error: "\u098F\u09A1\u09AE\u09BF\u09A8 \u09B8\u09CD\u099F\u09CD\u09AF\u09BE\u099F\u09BE\u09B8 \u09B2\u09CB\u09A1 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.post("/api/admin/setup", async (req, res) => {
    try {
      await ensureSeeded();
      const envPassword = process.env["ADMIN_PASSWORD"];
      if (envPassword && envPassword.length >= 6) {
        res.status(403).json({ error: "\u098F\u09A1\u09AE\u09BF\u09A8 \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09B8\u09BE\u09B0\u09CD\u09AD\u09BE\u09B0 \u098F\u09A8\u09AD\u09BE\u09DF\u09B0\u09A8\u09AE\u09C7\u09A8\u09CD\u099F\u09C7 \u0995\u09A8\u09AB\u09BF\u0997\u09BE\u09B0 \u0995\u09B0\u09BE \u0986\u099B\u09C7\u0964" });
        return;
      }
      const [{ value: adminCount }] = await db.select({ value: count2() }).from(admins);
      if (Number(adminCount) > 0) {
        res.status(403).json({ error: "\u098F\u09A1\u09AE\u09BF\u09A8 \u0985\u09CD\u09AF\u09BE\u0995\u09BE\u0989\u09A8\u09CD\u099F \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09B8\u09C7\u099F\u0986\u09AA \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
        return;
      }
      const email = String(req.body?.email || "").trim().toLowerCase();
      const name = String(req.body?.name || "Admin").trim().slice(0, 80);
      const password = String(req.body?.password || "");
      if (!isValidEmail(email)) {
        res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u098F\u09A1\u09AE\u09BF\u09A8 \u0987\u09AE\u09C7\u0987\u09B2 \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: "\u098F\u09A1\u09AE\u09BF\u09A8 \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u0995\u09AE\u09AA\u0995\u09CD\u09B7\u09C7 \u09EC \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
        return;
      }
      const passwordHash = hashPassword(password);
      const [created] = await db.insert(admins).values({ email, name, passwordHash, role: "superadmin" }).returning({ id: admins.id, email: admins.email, name: admins.name });
      const token = signSessionToken({
        sub: String(created.id),
        email: created.email,
        role: "admin",
        name: created.name
      });
      res.status(201).json({ token, admin: created });
    } catch (error) {
      console.error("Admin setup error:", error);
      res.status(500).json({ error: "\u098F\u09A1\u09AE\u09BF\u09A8 \u09B8\u09C7\u099F\u0986\u09AA \u0995\u09B0\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
    }
  });
  app.post("/api/admin/login", async (req, res) => {
    try {
      await ensureSeeded();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      if (!password) {
        res.status(400).json({ error: "\u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      const envPassword = process.env["ADMIN_PASSWORD"];
      const envEmail = (process.env["ADMIN_EMAIL"] || "").trim().toLowerCase();
      if (envPassword && envPassword.length >= 6 && safeCompareStrings(password, envPassword)) {
        if (!envEmail || !email || email === envEmail) {
          const token2 = signSessionToken({
            sub: "env-admin",
            email: envEmail || email || "admin@jerseycraft.bd",
            role: "admin",
            name: "Super Admin"
          });
          res.json({
            token: token2,
            admin: { id: "env-admin", email: envEmail || email || "admin@jerseycraft.bd", name: "Super Admin" }
          });
          return;
        }
      }
      if (!email) {
        res.status(400).json({ error: "\u098F\u09A1\u09AE\u09BF\u09A8 \u0987\u09AE\u09C7\u0987\u09B2 \u098F\u09AC\u0982 \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      const [admin] = await db.select().from(admins).where(eq2(admins.email, email)).limit(1);
      if (!admin || !verifyPassword(password, admin.passwordHash)) {
        res.status(401).json({ error: "\u098F\u09A1\u09AE\u09BF\u09A8 \u0987\u09AE\u09C7\u0987\u09B2 \u0985\u09A5\u09AC\u09BE \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09B8\u09A0\u09BF\u0995 \u09A8\u09DF\u0964" });
        return;
      }
      const token = signSessionToken({
        sub: String(admin.id),
        email: admin.email,
        role: "admin",
        name: admin.name
      });
      res.json({
        token,
        admin: { id: String(admin.id), email: admin.email, name: admin.name }
      });
    } catch (error) {
      console.error("Admin login error:", error);
      res.status(500).json({ error: "\u098F\u09A1\u09AE\u09BF\u09A8 \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09A4\u09C7 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
    }
  });
  app.get("/api/admin/overview", requireAdminAuth, async (_req, res) => {
    try {
      await ensureSeeded();
      const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
      const [{ value: productCount }] = await db.select({ value: count2() }).from(products);
      const [{ value: userCount }] = await db.select({ value: count2() }).from(users);
      const settings = await getSettings();
      const totalRevenue = allOrders.filter((o) => o.orderStatus !== "cancelled").reduce((acc, o) => acc + o.totalAmount, 0);
      const pendingOrders = allOrders.filter((o) => o.orderStatus === "pending").length;
      const totalPieces = allOrders.filter((o) => o.orderStatus !== "cancelled").reduce((acc, o) => acc + o.totalQuantity, 0);
      res.json({
        stats: {
          totalOrders: allOrders.length,
          pendingOrders,
          totalPieces,
          totalRevenue,
          totalProducts: Number(productCount),
          totalCustomers: Number(userCount)
        },
        settings
      });
    } catch (error) {
      console.error("Admin overview error:", error);
      res.status(500).json({ error: "\u09A1\u09CD\u09AF\u09BE\u09B6\u09AC\u09CB\u09B0\u09CD\u09A1 \u09A4\u09A5\u09CD\u09AF \u09B2\u09CB\u09A1 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.get("/api/admin/orders", requireAdminAuth, async (_req, res) => {
    try {
      const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
      res.json({ orders: rows });
    } catch (error) {
      console.error("Admin orders error:", error);
      res.status(500).json({ error: "\u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u09A4\u09BE\u09B2\u09BF\u0995\u09BE \u09B2\u09CB\u09A1 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.patch("/api/admin/orders/:id", requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "\u0985\u09AC\u09C8\u09A7 \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0986\u0987\u09A1\u09BF\u0964" });
        return;
      }
      const updates = { updatedAt: /* @__PURE__ */ new Date() };
      if (req.body?.orderStatus && VALID_ORDER_STATUSES.has(req.body.orderStatus)) {
        updates.orderStatus = req.body.orderStatus;
      }
      if (req.body?.paymentStatus && VALID_PAYMENT_STATUSES.has(req.body.paymentStatus)) {
        updates.paymentStatus = req.body.paymentStatus;
      }
      if (typeof req.body?.adminNote === "string") {
        updates.adminNote = req.body.adminNote.trim().slice(0, 1e3);
      }
      const [updated] = await db.update(orders).set(updates).where(eq2(orders.id, id)).returning();
      if (!updated) {
        res.status(404).json({ error: "\u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
        return;
      }
      res.json({ order: updated });
    } catch (error) {
      console.error("Admin update order error:", error);
      res.status(500).json({ error: "\u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0986\u09AA\u09A1\u09C7\u099F \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.delete("/api/admin/orders/:id", requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "\u0985\u09AC\u09C8\u09A7 \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0986\u0987\u09A1\u09BF\u0964" });
        return;
      }
      const [deleted] = await db.delete(orders).where(eq2(orders.id, id)).returning({ id: orders.id });
      if (!deleted) {
        res.status(404).json({ error: "\u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      console.error("Admin delete order error:", error);
      res.status(500).json({ error: "\u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u09A1\u09BF\u09B2\u09BF\u099F \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.get("/api/admin/products", requireAdminAuth, async (_req, res) => {
    try {
      const rows = await db.select().from(products).orderBy(desc(products.id));
      res.json({ products: rows });
    } catch (error) {
      console.error("Admin products error:", error);
      res.status(500).json({ error: "\u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F \u09A4\u09BE\u09B2\u09BF\u0995\u09BE \u09B2\u09CB\u09A1 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.post("/api/admin/products", requireAdminAuth, async (req, res) => {
    try {
      const b = req.body ?? {};
      const nameBn = String(b.nameBn || "").trim().slice(0, 120);
      const nameEn = String(b.nameEn || nameBn).trim().slice(0, 120);
      const basePrice = Math.floor(Number(b.basePrice || 0));
      const imageUrl = String(b.imageUrl || "").trim();
      if (!nameBn || basePrice <= 0) {
        res.status(400).json({ error: "\u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F\u09C7\u09B0 \u09A8\u09BE\u09AE \u098F\u09AC\u0982 \u09B8\u09A0\u09BF\u0995 \u09AE\u09C2\u09B2\u09CD\u09AF \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      if (!isSafeImageInput(imageUrl)) {
        res.status(400).json({ error: "\u099B\u09AC\u09BF\u09B0 \u09AB\u09B0\u09AE\u09CD\u09AF\u09BE\u099F \u09B8\u09A0\u09BF\u0995 \u09A8\u09DF (PNG/JPG/WEBP \u0985\u09A5\u09AC\u09BE \u09A8\u09BF\u09B0\u09BE\u09AA\u09A6 \u09B2\u09BF\u0999\u09CD\u0995 \u09A6\u09BF\u09A8)\u0964" });
        return;
      }
      const [created] = await db.insert(products).values({
        nameBn,
        nameEn,
        category: String(b.category || "football").slice(0, 40),
        descriptionBn: String(b.descriptionBn || "").trim().slice(0, 600),
        basePrice,
        fabricDefault: VALID_FABRICS.has(b.fabricDefault) ? b.fabricDefault : "dot_knit_160",
        collarDefault: VALID_COLLARS.has(b.collarDefault) ? b.collarDefault : "v_neck",
        sleeveDefault: VALID_SLEEVES.has(b.sleeveDefault) ? b.sleeveDefault : "half",
        primaryColor: String(b.primaryColor || "#046A4E").slice(0, 20),
        secondaryColor: String(b.secondaryColor || "#FFFFFF").slice(0, 20),
        accentColor: String(b.accentColor || "#0F172A").slice(0, 20),
        imageUrl,
        featured: Boolean(b.featured),
        active: b.active !== false
      }).returning();
      res.status(201).json({ product: created });
    } catch (error) {
      console.error("Admin add product error:", error);
      res.status(500).json({ error: "\u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F \u09AF\u09C1\u0995\u09CD\u09A4 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.patch("/api/admin/products/:id", requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "\u0985\u09AC\u09C8\u09A7 \u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F \u0986\u0987\u09A1\u09BF\u0964" });
        return;
      }
      const b = req.body ?? {};
      const updates = { updatedAt: /* @__PURE__ */ new Date() };
      if (typeof b.nameBn === "string" && b.nameBn.trim()) updates.nameBn = b.nameBn.trim().slice(0, 120);
      if (typeof b.nameEn === "string" && b.nameEn.trim()) updates.nameEn = b.nameEn.trim().slice(0, 120);
      if (typeof b.category === "string") updates.category = b.category.slice(0, 40);
      if (typeof b.descriptionBn === "string") updates.descriptionBn = b.descriptionBn.trim().slice(0, 600);
      if (b.basePrice !== void 0) {
        const price = Math.floor(Number(b.basePrice));
        if (price <= 0) {
          res.status(400).json({ error: "\u09AE\u09C2\u09B2\u09CD\u09AF \u09E6 \u098F\u09B0 \u09AC\u09C7\u09B6\u09BF \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
          return;
        }
        updates.basePrice = price;
      }
      if (typeof b.imageUrl === "string") {
        if (!isSafeImageInput(b.imageUrl.trim())) {
          res.status(400).json({ error: "\u099B\u09AC\u09BF\u09B0 \u09AB\u09B0\u09AE\u09CD\u09AF\u09BE\u099F \u09B8\u09A0\u09BF\u0995 \u09A8\u09DF\u0964" });
          return;
        }
        updates.imageUrl = b.imageUrl.trim();
      }
      if (typeof b.primaryColor === "string") updates.primaryColor = b.primaryColor.slice(0, 20);
      if (typeof b.secondaryColor === "string") updates.secondaryColor = b.secondaryColor.slice(0, 20);
      if (typeof b.accentColor === "string") updates.accentColor = b.accentColor.slice(0, 20);
      if (typeof b.featured === "boolean") updates.featured = b.featured;
      if (typeof b.active === "boolean") updates.active = b.active;
      if (VALID_FABRICS.has(b.fabricDefault)) updates.fabricDefault = b.fabricDefault;
      if (VALID_COLLARS.has(b.collarDefault)) updates.collarDefault = b.collarDefault;
      if (VALID_SLEEVES.has(b.sleeveDefault)) updates.sleeveDefault = b.sleeveDefault;
      const [updated] = await db.update(products).set(updates).where(eq2(products.id, id)).returning();
      if (!updated) {
        res.status(404).json({ error: "\u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
        return;
      }
      res.json({ product: updated });
    } catch (error) {
      console.error("Admin update product error:", error);
      res.status(500).json({ error: "\u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F \u0986\u09AA\u09A1\u09C7\u099F \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.delete("/api/admin/products/:id", requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "\u0985\u09AC\u09C8\u09A7 \u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F \u0986\u0987\u09A1\u09BF\u0964" });
        return;
      }
      const [deleted] = await db.delete(products).where(eq2(products.id, id)).returning({ id: products.id });
      if (!deleted) {
        res.status(404).json({ error: "\u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      console.error("Admin delete product error:", error);
      res.status(500).json({ error: "\u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F \u09A1\u09BF\u09B2\u09BF\u099F \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.get("/api/admin/registration-fields", requireAdminAuth, async (_req, res) => {
    try {
      const rows = await db.select().from(registrationFields).orderBy(asc(registrationFields.sortOrder), asc(registrationFields.id));
      res.json({ fields: rows });
    } catch (error) {
      console.error("Admin fields error:", error);
      res.status(500).json({ error: "\u09AB\u09BF\u09B2\u09CD\u09A1 \u09A4\u09BE\u09B2\u09BF\u0995\u09BE \u09B2\u09CB\u09A1 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.post("/api/admin/registration-fields", requireAdminAuth, async (req, res) => {
    try {
      const b = req.body ?? {};
      const labelBn = String(b.labelBn || "").trim().slice(0, 80);
      const labelEn = String(b.labelEn || labelBn).trim().slice(0, 80);
      const fieldKey = sanitizeFieldKey(String(b.fieldKey || labelEn || `field_${Date.now()}`));
      const validTypes = /* @__PURE__ */ new Set(["text", "tel", "textarea", "select", "email", "url"]);
      const fieldType = validTypes.has(b.fieldType) ? b.fieldType : "text";
      if (!labelBn || !fieldKey) {
        res.status(400).json({ error: "\u09AB\u09BF\u09B2\u09CD\u09A1\u09C7\u09B0 \u09A8\u09BE\u09AE \u098F\u09AC\u0982 \u0995\u09C0 (key) \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      const options = Array.isArray(b.options) ? b.options.map((x) => String(x).trim()).filter(Boolean).slice(0, 30) : typeof b.options === "string" ? b.options.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 30) : [];
      const [created] = await db.insert(registrationFields).values({
        fieldKey,
        labelBn,
        labelEn,
        fieldType,
        placeholderBn: String(b.placeholderBn || "").trim().slice(0, 120),
        options,
        required: Boolean(b.required),
        enabled: b.enabled !== false,
        sortOrder: Math.floor(Number(b.sortOrder || 10))
      }).returning();
      res.status(201).json({ field: created });
    } catch (error) {
      console.error("Admin add field error:", error);
      res.status(500).json({ error: "\u09A8\u09A4\u09C1\u09A8 \u09AB\u09BF\u09B2\u09CD\u09A1 \u09AF\u09CB\u0997 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF (\u098F\u0995\u0987 field key \u0986\u0997\u09C7 \u09A5\u09BE\u0995\u09A4\u09C7 \u09AA\u09BE\u09B0\u09C7)\u0964" });
    }
  });
  app.patch("/api/admin/registration-fields/:id", requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "\u0985\u09AC\u09C8\u09A7 \u09AB\u09BF\u09B2\u09CD\u09A1 \u0986\u0987\u09A1\u09BF\u0964" });
        return;
      }
      const b = req.body ?? {};
      const updates = {};
      if (typeof b.labelBn === "string" && b.labelBn.trim()) updates.labelBn = b.labelBn.trim().slice(0, 80);
      if (typeof b.labelEn === "string" && b.labelEn.trim()) updates.labelEn = b.labelEn.trim().slice(0, 80);
      if (typeof b.placeholderBn === "string") updates.placeholderBn = b.placeholderBn.trim().slice(0, 120);
      if (typeof b.required === "boolean") updates.required = b.required;
      if (typeof b.enabled === "boolean") updates.enabled = b.enabled;
      if (b.sortOrder !== void 0) updates.sortOrder = Math.floor(Number(b.sortOrder || 0));
      if (Array.isArray(b.options)) {
        updates.options = b.options.map((x) => String(x).trim()).filter(Boolean).slice(0, 30);
      }
      const [updated] = await db.update(registrationFields).set(updates).where(eq2(registrationFields.id, id)).returning();
      if (!updated) {
        res.status(404).json({ error: "\u09AB\u09BF\u09B2\u09CD\u09A1 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
        return;
      }
      res.json({ field: updated });
    } catch (error) {
      console.error("Admin update field error:", error);
      res.status(500).json({ error: "\u09AB\u09BF\u09B2\u09CD\u09A1 \u0986\u09AA\u09A1\u09C7\u099F \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.delete("/api/admin/registration-fields/:id", requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "\u0985\u09AC\u09C8\u09A7 \u09AB\u09BF\u09B2\u09CD\u09A1 \u0986\u0987\u09A1\u09BF\u0964" });
        return;
      }
      const [deleted] = await db.delete(registrationFields).where(eq2(registrationFields.id, id)).returning({ id: registrationFields.id });
      if (!deleted) {
        res.status(404).json({ error: "\u09AB\u09BF\u09B2\u09CD\u09A1 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      console.error("Admin delete field error:", error);
      res.status(500).json({ error: "\u09AB\u09BF\u09B2\u09CD\u09A1 \u09A1\u09BF\u09B2\u09BF\u099F \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.put("/api/admin/settings", requireAdminAuth, async (req, res) => {
    try {
      const b = req.body ?? {};
      const minOrderQuantity = Math.max(1, Math.min(1e3, Math.floor(Number(b.minOrderQuantity ?? 10))));
      const deliveryCharge = Math.max(0, Math.min(5e3, Math.floor(Number(b.deliveryCharge ?? 120))));
      const [updated] = await db.insert(storeSettings).values({
        id: 1,
        brandName: String(b.brandName || "JerseyCraft BD").trim().slice(0, 80),
        minOrderQuantity,
        deliveryCharge,
        bkashNumber: String(b.bkashNumber || "").trim().slice(0, 40),
        nagadNumber: String(b.nagadNumber || "").trim().slice(0, 40),
        dbblNumber: String(b.dbblNumber || "").trim().slice(0, 40),
        supportPhone: String(b.supportPhone || "").trim().slice(0, 40),
        supportEmail: String(b.supportEmail || "").trim().slice(0, 80),
        updatedAt: /* @__PURE__ */ new Date()
      }).onConflictDoUpdate({
        target: storeSettings.id,
        set: {
          brandName: String(b.brandName || "JerseyCraft BD").trim().slice(0, 80),
          minOrderQuantity,
          deliveryCharge,
          bkashNumber: String(b.bkashNumber || "").trim().slice(0, 40),
          nagadNumber: String(b.nagadNumber || "").trim().slice(0, 40),
          dbblNumber: String(b.dbblNumber || "").trim().slice(0, 40),
          supportPhone: String(b.supportPhone || "").trim().slice(0, 40),
          supportEmail: String(b.supportEmail || "").trim().slice(0, 80),
          updatedAt: /* @__PURE__ */ new Date()
        }
      }).returning();
      res.json({ settings: updated });
    } catch (error) {
      console.error("Admin update settings error:", error);
      res.status(500).json({ error: "\u09B8\u09C7\u099F\u09BF\u0982\u09B8 \u09B8\u09C7\u09AD \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.get("/api/admin/customers", requireAdminAuth, async (_req, res) => {
    try {
      const rows = await db.select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        phone: users.phone,
        emailVerified: users.emailVerified,
        customFields: users.customFields,
        createdAt: users.createdAt
      }).from(users).orderBy(desc(users.createdAt));
      res.json({ customers: rows });
    } catch (error) {
      console.error("Admin customers error:", error);
      res.status(500).json({ error: "\u0995\u09BE\u09B8\u09CD\u099F\u09AE\u09BE\u09B0 \u09A4\u09BE\u09B2\u09BF\u0995\u09BE \u09B2\u09CB\u09A1 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  app.get("/api/admin/otp-logs", requireAdminAuth, async (_req, res) => {
    try {
      const rows = await db.select({
        id: emailOtps.id,
        email: emailOtps.email,
        purpose: emailOtps.purpose,
        attempts: emailOtps.attempts,
        used: emailOtps.used,
        expiresAt: emailOtps.expiresAt,
        createdAt: emailOtps.createdAt
      }).from(emailOtps).orderBy(desc(emailOtps.createdAt)).limit(50);
      const smtpConfigured = Boolean(process.env["SMTP_HOST"] && process.env["SMTP_USER"] && process.env["SMTP_PASS"]);
      res.json({ logs: rows, smtpConfigured });
    } catch (error) {
      console.error("Admin OTP logs error:", error);
      res.status(500).json({ error: "OTP \u09B2\u0997 \u09B2\u09CB\u09A1 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
    }
  });
  return app;
}
export {
  createApp
};
