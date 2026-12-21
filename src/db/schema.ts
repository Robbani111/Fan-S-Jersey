import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  emailVerified: boolean('email_verified').notNull().default(false),
  fullName: text('full_name').notNull().default(''),
  phone: text('phone').notNull().default(''),
  customFields: jsonb('custom_fields').$type<Record<string, string>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const admins = pgTable('admins', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('superadmin'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const emailOtps = pgTable('email_otps', {
  id: serial('id').primaryKey(),
  email: text('email').notNull(),
  otpHash: text('otp_hash').notNull(),
  purpose: text('purpose').notNull().default('register'),
  attempts: integer('attempts').notNull().default(0),
  used: boolean('used').notNull().default(false),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const registrationFields = pgTable('registration_fields', {
  id: serial('id').primaryKey(),
  fieldKey: text('field_key').notNull().unique(),
  labelBn: text('label_bn').notNull(),
  labelEn: text('label_en').notNull(),
  fieldType: text('field_type').notNull().default('text'),
  placeholderBn: text('placeholder_bn').notNull().default(''),
  options: jsonb('options').$type<string[]>().notNull().default([]),
  required: boolean('required').notNull().default(false),
  enabled: boolean('enabled').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const storeSettings = pgTable('store_settings', {
  id: integer('id').primaryKey(),
  brandName: text('brand_name').notNull().default('JerseyCraft BD'),
  minOrderQuantity: integer('min_order_quantity').notNull().default(10),
  deliveryCharge: integer('delivery_charge').notNull().default(120),
  bkashNumber: text('bkash_number').notNull().default('01711-000000'),
  nagadNumber: text('nagad_number').notNull().default('01811-000000'),
  dbblNumber: text('dbbl_number').notNull().default('01911-000000'),
  supportPhone: text('support_phone').notNull().default('+880 1711-000000'),
  supportEmail: text('support_email').notNull().default('support@jerseycraft.bd'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en').notNull(),
  category: text('category').notNull().default('football'),
  descriptionBn: text('description_bn').notNull(),
  basePrice: integer('base_price').notNull(),
  fabricDefault: text('fabric_default').notNull().default('dot_knit_160'),
  collarDefault: text('collar_default').notNull().default('v_neck'),
  sleeveDefault: text('sleeve_default').notNull().default('half'),
  primaryColor: text('primary_color').notNull().default('#065f46'),
  secondaryColor: text('secondary_color').notNull().default('#ffffff'),
  accentColor: text('accent_color').notNull().default('#0f172a'),
  imageUrl: text('image_url').notNull().default(''),
  featured: boolean('featured').notNull().default(false),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderCode: text('order_code').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
  productName: text('product_name').notNull(),
  isCustomDesign: boolean('is_custom_design').notNull().default(false),
  collarType: text('collar_type').notNull(),
  sleeveType: text('sleeve_type').notNull(),
  fabricType: text('fabric_type').notNull(),
  printMethod: text('print_method').notNull(),
  primaryColor: text('primary_color').notNull(),
  secondaryColor: text('secondary_color').notNull(),
  accentColor: text('accent_color').notNull(),
  teamName: text('team_name').notNull().default(''),
  logoDataUrl: text('logo_data_url').notNull().default(''),
  customDesignDataUrl: text('custom_design_data_url').notNull().default(''),
  sizeBreakdown: jsonb('size_breakdown').$type<Record<string, number>>().notNull(),
  playerRoster: jsonb('player_roster')
    .$type<Array<{ name: string; number: string; size: string }>>()
    .notNull()
    .default([]),
  totalQuantity: integer('total_quantity').notNull(),
  unitPrice: integer('unit_price').notNull(),
  subtotal: integer('subtotal').notNull(),
  deliveryCharge: integer('delivery_charge').notNull(),
  totalAmount: integer('total_amount').notNull(),
  paymentMethod: text('payment_method').notNull(),
  paymentStatus: text('payment_status').notNull().default('unpaid'),
  paymentSenderNumber: text('payment_sender_number').notNull().default(''),
  paymentTrxId: text('payment_trx_id').notNull().default(''),
  orderStatus: text('order_status').notNull().default('pending'),
  customerNote: text('customer_note').notNull().default(''),
  adminNote: text('admin_note').notNull().default(''),
  customerSnapshot: jsonb('customer_snapshot')
    .$type<{
      fullName: string;
      email: string;
      phone: string;
      customFields: Record<string, string>;
    }>()
    .notNull()
    .default({ fullName: '', email: '', phone: '', customFields: {} }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
