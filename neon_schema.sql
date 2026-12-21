-- Run this once in your Neon PostgreSQL SQL Editor to create all tables for JerseyCraft BD.
-- (Or run `npm run db:push` locally with SQL_HOST, SQL_USER, SQL_PASSWORD, SQL_DB_NAME set.)

CREATE TABLE IF NOT EXISTS "admins" (
  "id" serial PRIMARY KEY NOT NULL,
  "email" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "password_hash" text NOT NULL,
  "role" text DEFAULT 'superadmin' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "email_otps" (
  "id" serial PRIMARY KEY NOT NULL,
  "email" text NOT NULL,
  "otp_hash" text NOT NULL,
  "purpose" text DEFAULT 'register' NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "used" boolean DEFAULT false NOT NULL,
  "expires_at" timestamp NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "products" (
  "id" serial PRIMARY KEY NOT NULL,
  "name_bn" text NOT NULL,
  "name_en" text NOT NULL,
  "category" text DEFAULT 'football' NOT NULL,
  "description_bn" text NOT NULL,
  "base_price" integer NOT NULL,
  "fabric_default" text DEFAULT 'dot_knit_160' NOT NULL,
  "collar_default" text DEFAULT 'v_neck' NOT NULL,
  "sleeve_default" text DEFAULT 'half' NOT NULL,
  "primary_color" text DEFAULT '#065f46' NOT NULL,
  "secondary_color" text DEFAULT '#ffffff' NOT NULL,
  "accent_color" text DEFAULT '#0f172a' NOT NULL,
  "image_url" text DEFAULT '' NOT NULL,
  "featured" boolean DEFAULT false NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "registration_fields" (
  "id" serial PRIMARY KEY NOT NULL,
  "field_key" text NOT NULL UNIQUE,
  "label_bn" text NOT NULL,
  "label_en" text NOT NULL,
  "field_type" text DEFAULT 'text' NOT NULL,
  "placeholder_bn" text DEFAULT '' NOT NULL,
  "options" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "required" boolean DEFAULT false NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "store_settings" (
  "id" integer PRIMARY KEY NOT NULL,
  "brand_name" text DEFAULT 'JerseyCraft BD' NOT NULL,
  "min_order_quantity" integer DEFAULT 10 NOT NULL,
  "delivery_charge" integer DEFAULT 120 NOT NULL,
  "bkash_number" text DEFAULT '01711-000000' NOT NULL,
  "nagad_number" text DEFAULT '01811-000000' NOT NULL,
  "dbbl_number" text DEFAULT '01911-000000' NOT NULL,
  "support_phone" text DEFAULT '+880 1711-000000' NOT NULL,
  "support_email" text DEFAULT 'support@jerseycraft.bd' NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "users" (
  "id" serial PRIMARY KEY NOT NULL,
  "uid" text UNIQUE,
  "email" text NOT NULL UNIQUE,
  "password_hash" text,
  "email_verified" boolean DEFAULT false NOT NULL,
  "full_name" text DEFAULT '' NOT NULL,
  "phone" text DEFAULT '' NOT NULL,
  "custom_fields" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "orders" (
  "id" serial PRIMARY KEY NOT NULL,
  "order_code" text NOT NULL UNIQUE,
  "user_id" integer NOT NULL REFERENCES "users"("id"),
  "product_id" integer REFERENCES "products"("id") ON DELETE SET NULL,
  "product_name" text NOT NULL,
  "is_custom_design" boolean DEFAULT false NOT NULL,
  "collar_type" text NOT NULL,
  "sleeve_type" text NOT NULL,
  "fabric_type" text NOT NULL,
  "print_method" text NOT NULL,
  "primary_color" text NOT NULL,
  "secondary_color" text NOT NULL,
  "accent_color" text NOT NULL,
  "team_name" text DEFAULT '' NOT NULL,
  "logo_data_url" text DEFAULT '' NOT NULL,
  "custom_design_data_url" text DEFAULT '' NOT NULL,
  "size_breakdown" jsonb NOT NULL,
  "player_roster" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "total_quantity" integer NOT NULL,
  "unit_price" integer NOT NULL,
  "subtotal" integer NOT NULL,
  "delivery_charge" integer NOT NULL,
  "total_amount" integer NOT NULL,
  "payment_method" text NOT NULL,
  "payment_status" text DEFAULT 'unpaid' NOT NULL,
  "payment_sender_number" text DEFAULT '' NOT NULL,
  "payment_trx_id" text DEFAULT '' NOT NULL,
  "order_status" text DEFAULT 'pending' NOT NULL,
  "customer_note" text DEFAULT '' NOT NULL,
  "admin_note" text DEFAULT '' NOT NULL,
  "customer_snapshot" jsonb DEFAULT '{"fullName":"","email":"","phone":"","customFields":{}}'::jsonb NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
