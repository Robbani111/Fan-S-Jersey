import express from 'express';
import { asc, count, desc, eq, and, gt } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  admins,
  emailOtps,
  orders,
  products,
  registrationFields,
  storeSettings,
  users,
} from '../db/schema.ts';
import { ensureSeeded } from '../db/seed.ts';
import {
  generateOtpCode,
  hashOtp,
  hashPassword,
  isSafeImageInput,
  isValidEmail,
  safeCompareStrings,
  sanitizeFieldKey,
  signSessionToken,
  verifyPassword,
} from '../lib/security.ts';
import { sendOtpEmail } from '../lib/mailer.ts';
import {
  requireAdminAuth,
  requireCustomerAuth,
  type AdminAuthRequest,
  type CustomerAuthRequest,
} from '../middleware/auth.ts';
import {
  calculateUnitPrice,
  COLLAR_OPTIONS,
  FABRIC_OPTIONS,
  PRINT_OPTIONS,
  SLEEVE_OPTIONS,
  type CollarType,
  type FabricType,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
  type PrintMethod,
  type SleeveType,
} from '../shared/types.ts';

const VALID_COLLARS = new Set(COLLAR_OPTIONS.map((x) => x.id));
const VALID_SLEEVES = new Set(SLEEVE_OPTIONS.map((x) => x.id));
const VALID_FABRICS = new Set(FABRIC_OPTIONS.map((x) => x.id));
const VALID_PRINTS = new Set(PRINT_OPTIONS.map((x) => x.id));
const VALID_PAYMENTS = new Set<PaymentMethod>(['bkash', 'nagad', 'dbbl', 'pay_later']);
const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'pending',
  'confirmed',
  'in_production',
  'shipped',
  'delivered',
  'cancelled',
]);
const VALID_PAYMENT_STATUSES = new Set<PaymentStatus>(['unpaid', 'verification_pending', 'paid']);

async function getSettings() {
  await ensureSeeded();
  const [settings] = await db.select().from(storeSettings).where(eq(storeSettings.id, 1)).limit(1);
  return settings;
}

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '10mb' }));

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // ---------- HEALTH CHECK (booleans only, no secrets) ----------
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      handler: 'v2-lazy',
      nodeVersion: process.version,
      envConfigured: {
        sqlHost: Boolean(process.env['SQL_HOST']?.trim()),
        sqlUser: Boolean(process.env['SQL_USER']?.trim()),
        sqlPassword: Boolean(process.env['SQL_PASSWORD']?.trim()),
        sqlDbName: Boolean(process.env['SQL_DB_NAME']?.trim()),
        sessionSecret: Boolean(process.env['SESSION_SECRET']?.trim()),
      },
    });
  });

  // ---------- PUBLIC ENDPOINTS ----------
  app.get('/api/public/bootstrap', async (_req, res) => {
    try {
      await ensureSeeded();
      const [settings] = await db.select().from(storeSettings).where(eq(storeSettings.id, 1)).limit(1);
      const activeProducts = await db
        .select()
        .from(products)
        .where(eq(products.active, true))
        .orderBy(desc(products.featured), asc(products.id));
      const fields = await db
        .select()
        .from(registrationFields)
        .where(eq(registrationFields.enabled, true))
        .orderBy(asc(registrationFields.sortOrder), asc(registrationFields.id));

      res.json({
        settings,
        products: activeProducts,
        registrationFields: fields,
      });
    } catch (error) {
      console.error('Bootstrap error:', error);
      const pgCode =
        (error && typeof error === 'object' && 'code' in error && String((error as { code?: unknown }).code)) ||
        (error &&
          typeof error === 'object' &&
          'cause' in error &&
          (error as { cause?: { code?: unknown } }).cause?.code
          ? String((error as { cause?: { code?: unknown } }).cause?.code)
          : '');
      let message = 'ডাটা লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
      if (pgCode === '42P01') {
        message = 'ডাটাবেজে টেবিল পাওয়া যায়নি। Neon SQL Editor-এ neon_schema.sql কোডটি একবার Run করুন।';
      } else if (pgCode === '28P01') {
        message = 'ডাটাবেজ ইউজার বা পাসওয়ার্ড ভুল। Vercel Environment Variables-এ SQL_USER ও SQL_PASSWORD চেক করুন।';
      } else if (pgCode === 'ENOTFOUND' || pgCode === 'EAI_AGAIN') {
        message = 'SQL_HOST খুঁজে পাওয়া যায়নি। Vercel-এ শুধু Neon Host (যেমন: ep-xxx.neon.tech) দিন।';
      } else if (pgCode === '3D000') {
        message = 'ডাটাবেজ পাওয়া যায়নি। Vercel-এ SQL_DB_NAME (যেমন: neondb) চেক করুন।';
      }
      res.status(500).json({ error: message, code: pgCode || undefined });
    }
  });

  app.get('/api/public/orders/track/:orderCode', async (req, res) => {
    try {
      await ensureSeeded();
      const code = String(req.params.orderCode || '').trim().toUpperCase();
      if (!code || code.length < 4 || code.length > 32) {
        res.status(400).json({ error: 'সঠিক অর্ডার কোড দিন।' });
        return;
      }

      const [order] = await db
        .select({
          orderCode: orders.orderCode,
          productName: orders.productName,
          totalQuantity: orders.totalQuantity,
          orderStatus: orders.orderStatus,
          paymentStatus: orders.paymentStatus,
          paymentMethod: orders.paymentMethod,
          totalAmount: orders.totalAmount,
          teamName: orders.teamName,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,
        })
        .from(orders)
        .where(eq(orders.orderCode, code))
        .limit(1);

      if (!order) {
        res.status(404).json({ error: 'এই অর্ডার কোডটি খুঁজে পাওয়া যায়নি।' });
        return;
      }

      res.json({ order });
    } catch (error) {
      console.error('Track order error:', error);
      res.status(500).json({ error: 'অর্ডার ট্র্যাক করতে সমস্যা হয়েছে।' });
    }
  });

  // ---------- CUSTOMER AUTH & EMAIL OTP ----------
  app.post('/api/auth/send-otp', async (req, res) => {
    try {
      await ensureSeeded();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const purpose = String(req.body?.purpose || 'register') === 'verify' ? 'verify' : 'register';

      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা দিন।' });
        return;
      }

      if (purpose === 'register') {
        const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
        if (existing) {
          res.status(409).json({ error: 'এই ইমেইলটি ইতিমধ্যে নিবন্ধিত। অনুগ্রহ করে লগইন করুন।' });
          return;
        }
      }

      const otp = generateOtpCode();
      const otpHash = hashOtp(email, otp);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await db.insert(emailOtps).values({
        email,
        otpHash,
        purpose,
        expiresAt,
        attempts: 0,
        used: false,
      });

      const settings = await getSettings();
      const mailResult = await sendOtpEmail(email, otp, settings?.brandName || 'JerseyCraft BD');

      res.json({
        sent: true,
        sentViaSmtp: mailResult.sentViaSmtp,
        message: mailResult.sentViaSmtp
          ? 'আপনার ইমেইলে ৬-ডিজিটের OTP কোড পাঠানো হয়েছে।'
          : 'ভেরিফিকেশন কোড তৈরি হয়েছে।',
        previewNote: mailResult.previewNote,
        ...(mailResult.sentViaSmtp ? {} : { devPreviewOtp: otp }),
      });
    } catch (error) {
      console.error('Send OTP error:', error);
      res.status(500).json({ error: 'OTP পাঠাতে সমস্যা হয়েছে। আবার চেষ্টা করুন।' });
    }
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      await ensureSeeded();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      const otp = String(req.body?.otp || '').trim();
      const rawCustomFields =
        req.body?.customFields && typeof req.body.customFields === 'object'
          ? (req.body.customFields as Record<string, unknown>)
          : {};

      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'সঠিক ইমেইল ঠিকানা দিন।' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
        return;
      }
      if (!/^\d{6}$/.test(otp)) {
        res.status(400).json({ error: '৬-ডিজিটের সঠিক ইমেইল OTP কোড দিন।' });
        return;
      }

      const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      if (existing) {
        res.status(409).json({ error: 'এই ইমেইলটি ইতিমধ্যে নিবন্ধিত। অনুগ্রহ করে লগইন করুন।' });
        return;
      }

      const [otpRow] = await db
        .select()
        .from(emailOtps)
        .where(
          and(
            eq(emailOtps.email, email),
            eq(emailOtps.used, false),
            gt(emailOtps.expiresAt, new Date()),
          ),
        )
        .orderBy(desc(emailOtps.createdAt))
        .limit(1);

      if (!otpRow) {
        res.status(400).json({ error: 'OTP কোডটির মেয়াদ শেষ অথবা পাওয়া যায়নি। নতুন OTP নিন।' });
        return;
      }
      if (otpRow.attempts >= 5) {
        res.status(429).json({ error: 'অতিরিক্ত ভুল চেষ্টার কারণে OTP বাতিল হয়েছে। নতুন OTP নিন।' });
        return;
      }

      const expectedHash = hashOtp(email, otp);
      if (!safeCompareStrings(otpRow.otpHash, expectedHash)) {
        await db
          .update(emailOtps)
          .set({ attempts: otpRow.attempts + 1 })
          .where(eq(emailOtps.id, otpRow.id));
        res.status(400).json({ error: 'OTP কোডটি সঠিক নয়। আবার চেক করুন।' });
        return;
      }

      const enabledFields = await db
        .select()
        .from(registrationFields)
        .where(eq(registrationFields.enabled, true))
        .orderBy(asc(registrationFields.sortOrder));

      const cleanedFields: Record<string, string> = {};
      for (const field of enabledFields) {
        const val = String(rawCustomFields[field.fieldKey] ?? '').trim().slice(0, 500);
        if (field.required && !val) {
          res.status(400).json({ error: `অনুগ্রহ করে "${field.labelBn}" পূরণ করুন।` });
          return;
        }
        cleanedFields[field.fieldKey] = val;
      }

      await db.update(emailOtps).set({ used: true }).where(eq(emailOtps.id, otpRow.id));

      const fullName = cleanedFields['full_name'] || String(req.body?.fullName || '').trim() || email.split('@')[0];
      const phone = cleanedFields['phone'] || String(req.body?.phone || '').trim();
      const passwordHash = hashPassword(password);

      const [created] = await db
        .insert(users)
        .values({
          email,
          passwordHash,
          emailVerified: true,
          fullName,
          phone,
          customFields: cleanedFields,
        })
        .returning();

      const token = signSessionToken({
        sub: String(created.id),
        email: created.email,
        role: 'customer',
        name: created.fullName,
      });

      res.status(201).json({
        token,
        user: {
          id: created.id,
          email: created.email,
          fullName: created.fullName,
          phone: created.phone,
          emailVerified: created.emailVerified,
          customFields: created.customFields,
        },
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'রেজিস্ট্রেশন সম্পন্ন করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      await ensureSeeded();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      if (!isValidEmail(email) || !password) {
        res.status(400).json({ error: 'ইমেইল এবং পাসওয়ার্ড দিন।' });
        return;
      }

      const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({ error: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' });
        return;
      }

      const token = signSessionToken({
        sub: String(user.id),
        email: user.email,
        role: 'customer',
        name: user.fullName,
      });

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          emailVerified: user.emailVerified,
          customFields: user.customFields,
        },
      });
    } catch (error) {
      console.error('Customer login error:', error);
      res.status(500).json({ error: 'লগইন করতে সমস্যা হয়েছে।' });
    }
  });

  app.get('/api/auth/me', requireCustomerAuth, async (req: CustomerAuthRequest, res) => {
    try {
      const [user] = await db
        .select({
          id: users.id,
          email: users.email,
          fullName: users.fullName,
          phone: users.phone,
          emailVerified: users.emailVerified,
          customFields: users.customFields,
          uid: users.uid,
        })
        .from(users)
        .where(eq(users.id, req.customer!.userId))
        .limit(1);

      if (!user) {
        res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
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
          hasFirebaseUid: Boolean(user.uid),
        },
      });
    } catch (error) {
      console.error('Get me error:', error);
      res.status(500).json({ error: 'প্রোফাইল লোড করতে সমস্যা হয়েছে।' });
    }
  });

  app.put('/api/auth/profile', requireCustomerAuth, async (req: CustomerAuthRequest, res) => {
    try {
      const enabledFields = await db
        .select()
        .from(registrationFields)
        .where(eq(registrationFields.enabled, true))
        .orderBy(asc(registrationFields.sortOrder));

      const rawCustomFields =
        req.body?.customFields && typeof req.body.customFields === 'object'
          ? (req.body.customFields as Record<string, unknown>)
          : {};

      const cleanedFields: Record<string, string> = {};
      for (const field of enabledFields) {
        const val = String(rawCustomFields[field.fieldKey] ?? '').trim().slice(0, 500);
        if (field.required && !val) {
          res.status(400).json({ error: `অনুগ্রহ করে "${field.labelBn}" পূরণ করুন।` });
          return;
        }
        cleanedFields[field.fieldKey] = val;
      }

      const fullName = cleanedFields['full_name'] || String(req.body?.fullName || '').trim().slice(0, 120);
      const phone = cleanedFields['phone'] || String(req.body?.phone || '').trim().slice(0, 40);

      const [updated] = await db
        .update(users)
        .set({
          fullName,
          phone,
          customFields: cleanedFields,
          updatedAt: new Date(),
        })
        .where(eq(users.id, req.customer!.userId))
        .returning({
          id: users.id,
          email: users.email,
          fullName: users.fullName,
          phone: users.phone,
          emailVerified: users.emailVerified,
          customFields: users.customFields,
        });

      res.json({ user: updated });
    } catch (error) {
      console.error('Profile update error:', error);
      res.status(500).json({ error: 'প্রোফাইল আপডেট করতে সমস্যা হয়েছে।' });
    }
  });

  // ---------- CUSTOMER ORDERS ----------
  app.get('/api/orders/mine', requireCustomerAuth, async (req: CustomerAuthRequest, res) => {
    try {
      const rows = await db
        .select()
        .from(orders)
        .where(eq(orders.userId, req.customer!.userId))
        .orderBy(desc(orders.createdAt));

      res.json({ orders: rows });
    } catch (error) {
      console.error('Fetch customer orders error:', error);
      res.status(500).json({ error: 'আপনার অর্ডারগুলো লোড করা যায়নি।' });
    }
  });

  app.post('/api/orders', requireCustomerAuth, async (req: CustomerAuthRequest, res) => {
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
        const [found] = await db.select().from(products).where(eq(products.id, productIdRaw)).limit(1);
        if (found) productRow = found;
      }

      const collarType = String(body.collarType || 'round_neck') as CollarType;
      const sleeveType = String(body.sleeveType || 'half') as SleeveType;
      const fabricType = String(body.fabricType || 'dot_knit_160') as FabricType;
      const printMethod = String(body.printMethod || 'sublimation') as PrintMethod;
      const paymentMethod = String(body.paymentMethod || 'pay_later') as PaymentMethod;

      if (!VALID_COLLARS.has(collarType) || !VALID_SLEEVES.has(sleeveType) || !VALID_FABRICS.has(fabricType) || !VALID_PRINTS.has(printMethod)) {
        res.status(400).json({ error: 'জার্সির কলার, হাতা, কাপড় বা প্রিন্ট অপশনটি সঠিক নয়।' });
        return;
      }
      if (!VALID_PAYMENTS.has(paymentMethod)) {
        res.status(400).json({ error: 'সঠিক পেমেন্ট মাধ্যম নির্বাচন করুন।' });
        return;
      }

      const logoDataUrl = String(body.logoDataUrl || '').trim();
      const customDesignDataUrl = String(body.customDesignDataUrl || '').trim();
      if (!isSafeImageInput(logoDataUrl) || !isSafeImageInput(customDesignDataUrl)) {
        res.status(400).json({ error: 'শুধুমাত্র PNG, JPG বা WEBP ছবি আপলোড করা যাবে (সর্বোচ্চ ৩ এমবি)।' });
        return;
      }

      const rawSizes = body.sizeBreakdown && typeof body.sizeBreakdown === 'object' ? (body.sizeBreakdown as Record<string, unknown>) : {};
      const sizeBreakdown: Record<string, number> = {};
      let totalQuantity = 0;
      for (const sz of ['S', 'M', 'L', 'XL', 'XXL', '3XL']) {
        const n = Math.max(0, Math.min(5000, Math.floor(Number(rawSizes[sz] || 0))));
        sizeBreakdown[sz] = Number.isFinite(n) ? n : 0;
        totalQuantity += sizeBreakdown[sz];
      }

      if (totalQuantity < minQty) {
        res.status(400).json({
          error: `সর্বনিম্ন ${minQty} পিস জার্সি অর্ডার করতে হবে। আপনি দিয়েছেন ${totalQuantity} পিস।`,
        });
        return;
      }

      const paymentSenderNumber = String(body.paymentSenderNumber || '').trim().slice(0, 32);
      const paymentTrxId = String(body.paymentTrxId || '').trim().slice(0, 64);
      if (paymentMethod !== 'pay_later' && (!paymentSenderNumber || !paymentTrxId)) {
        res.status(400).json({ error: 'মোবাইল পেমেন্টের জন্য প্রেরকের নম্বর ও ট্রানজেকশন আইডি (TrxID) দিন।' });
        return;
      }

      const rawRoster = Array.isArray(body.playerRoster) ? body.playerRoster : [];
      const playerRoster = rawRoster
        .slice(0, 200)
        .map((item: unknown) => {
          const r = item as Record<string, unknown>;
          return {
            name: String(r?.name || '').trim().slice(0, 40),
            number: String(r?.number || '').trim().slice(0, 6),
            size: String(r?.size || 'M').trim().slice(0, 6),
          };
        })
        .filter((r: { name: string; number: string; size: string }) => r.name || r.number);

      const basePrice = productRow ? productRow.basePrice : 420;
      const unitPrice = calculateUnitPrice(basePrice, collarType, sleeveType, fabricType, printMethod);
      const subtotal = unitPrice * totalQuantity;
      const totalAmount = subtotal + deliveryCharge;

      const [customerRow] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.customer!.userId))
        .limit(1);

      const customerSnapshot = {
        fullName: customerRow?.fullName || String(body.contactName || '').trim() || req.customer!.email,
        email: customerRow?.email || req.customer!.email,
        phone: customerRow?.phone || String(body.contactPhone || '').trim(),
        customFields: customerRow?.customFields || {},
      };

      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const orderCode = `JC-${new Date().getFullYear()}-${randomSuffix}`;
      const paymentStatus: PaymentStatus = paymentMethod === 'pay_later' ? 'unpaid' : 'verification_pending';

      const [created] = await db
        .insert(orders)
        .values({
          orderCode,
          userId: req.customer!.userId,
          productId: productRow ? productRow.id : null,
          productName: isCustomDesign
            ? 'কাস্টম আপলোড ডিজাইন জার্সি'
            : productRow?.nameBn || 'কাস্টম টিম জার্সি',
          isCustomDesign,
          collarType,
          sleeveType,
          fabricType,
          printMethod,
          primaryColor: String(body.primaryColor || '#046A4E').slice(0, 20),
          secondaryColor: String(body.secondaryColor || '#FFFFFF').slice(0, 20),
          accentColor: String(body.accentColor || '#0F172A').slice(0, 20),
          teamName: String(body.teamName || '').trim().slice(0, 80),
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
          orderStatus: 'pending',
          customerNote: String(body.customerNote || '').trim().slice(0, 600),
          adminNote: '',
          customerSnapshot,
        })
        .returning();

      res.status(201).json({ order: created });
    } catch (error) {
      console.error('Create order error:', error);
      res.status(500).json({ error: 'অর্ডার জমা দিতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' });
    }
  });

  // ---------- SEPARATE ADMIN AUTH ----------
  app.get('/api/admin/status', async (_req, res) => {
    try {
      await ensureSeeded();
      const envPasswordConfigured = Boolean(process.env['ADMIN_PASSWORD'] && process.env['ADMIN_PASSWORD']!.length >= 6);
      const [{ value: adminCount }] = await db.select({ value: count() }).from(admins);
      res.json({
        envPasswordConfigured,
        needsSetup: !envPasswordConfigured && Number(adminCount) === 0,
        hasAdminAccount: Number(adminCount) > 0,
      });
    } catch (error) {
      console.error('Admin status error:', error);
      res.status(500).json({ error: 'এডমিন স্ট্যাটাস লোড করা যায়নি।' });
    }
  });

  app.post('/api/admin/setup', async (req, res) => {
    try {
      await ensureSeeded();
      const envPassword = process.env['ADMIN_PASSWORD'];
      if (envPassword && envPassword.length >= 6) {
        res.status(403).json({ error: 'এডমিন পাসওয়ার্ড ইতিমধ্যে সার্ভার এনভায়রনমেন্টে কনফিগার করা আছে।' });
        return;
      }

      const [{ value: adminCount }] = await db.select({ value: count() }).from(admins);
      if (Number(adminCount) > 0) {
        res.status(403).json({ error: 'এডমিন অ্যাকাউন্ট ইতিমধ্যে সেটআপ করা হয়েছে। অনুগ্রহ করে লগইন করুন।' });
        return;
      }

      const email = String(req.body?.email || '').trim().toLowerCase();
      const name = String(req.body?.name || 'Admin').trim().slice(0, 80);
      const password = String(req.body?.password || '');

      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'সঠিক এডমিন ইমেইল দিন।' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'এডমিন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
        return;
      }

      const passwordHash = hashPassword(password);
      const [created] = await db
        .insert(admins)
        .values({ email, name, passwordHash, role: 'superadmin' })
        .returning({ id: admins.id, email: admins.email, name: admins.name });

      const token = signSessionToken({
        sub: String(created.id),
        email: created.email,
        role: 'admin',
        name: created.name,
      });

      res.status(201).json({ token, admin: created });
    } catch (error) {
      console.error('Admin setup error:', error);
      res.status(500).json({ error: 'এডমিন সেটআপ করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    try {
      await ensureSeeded();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      if (!password) {
        res.status(400).json({ error: 'পাসওয়ার্ড দিন।' });
        return;
      }

      const envPassword = process.env['ADMIN_PASSWORD'];
      const envEmail = (process.env['ADMIN_EMAIL'] || '').trim().toLowerCase();

      if (envPassword && envPassword.length >= 6 && safeCompareStrings(password, envPassword)) {
        if (!envEmail || !email || email === envEmail) {
          const token = signSessionToken({
            sub: 'env-admin',
            email: envEmail || email || 'admin@jerseycraft.bd',
            role: 'admin',
            name: 'Super Admin',
          });
          res.json({
            token,
            admin: { id: 'env-admin', email: envEmail || email || 'admin@jerseycraft.bd', name: 'Super Admin' },
          });
          return;
        }
      }

      if (!email) {
        res.status(400).json({ error: 'এডমিন ইমেইল এবং পাসওয়ার্ড দিন।' });
        return;
      }

      const [admin] = await db.select().from(admins).where(eq(admins.email, email)).limit(1);
      if (!admin || !verifyPassword(password, admin.passwordHash)) {
        res.status(401).json({ error: 'এডমিন ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' });
        return;
      }

      const token = signSessionToken({
        sub: String(admin.id),
        email: admin.email,
        role: 'admin',
        name: admin.name,
      });

      res.json({
        token,
        admin: { id: String(admin.id), email: admin.email, name: admin.name },
      });
    } catch (error) {
      console.error('Admin login error:', error);
      res.status(500).json({ error: 'এডমিন লগইন করতে সমস্যা হয়েছে।' });
    }
  });

  // ---------- ADMIN PROTECTED ROUTES ----------
  app.get('/api/admin/overview', requireAdminAuth, async (_req: AdminAuthRequest, res) => {
    try {
      await ensureSeeded();
      const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
      const [{ value: productCount }] = await db.select({ value: count() }).from(products);
      const [{ value: userCount }] = await db.select({ value: count() }).from(users);
      const settings = await getSettings();

      const totalRevenue = allOrders
        .filter((o) => o.orderStatus !== 'cancelled')
        .reduce((acc, o) => acc + o.totalAmount, 0);
      const pendingOrders = allOrders.filter((o) => o.orderStatus === 'pending').length;
      const totalPieces = allOrders
        .filter((o) => o.orderStatus !== 'cancelled')
        .reduce((acc, o) => acc + o.totalQuantity, 0);

      res.json({
        stats: {
          totalOrders: allOrders.length,
          pendingOrders,
          totalPieces,
          totalRevenue,
          totalProducts: Number(productCount),
          totalCustomers: Number(userCount),
        },
        settings,
      });
    } catch (error) {
      console.error('Admin overview error:', error);
      res.status(500).json({ error: 'ড্যাশবোর্ড তথ্য লোড করা যায়নি।' });
    }
  });

  app.get('/api/admin/orders', requireAdminAuth, async (_req: AdminAuthRequest, res) => {
    try {
      const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
      res.json({ orders: rows });
    } catch (error) {
      console.error('Admin orders error:', error);
      res.status(500).json({ error: 'অর্ডার তালিকা লোড করা যায়নি।' });
    }
  });

  app.patch('/api/admin/orders/:id', requireAdminAuth, async (req: AdminAuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'অবৈধ অর্ডার আইডি।' });
        return;
      }

      const updates: Partial<typeof orders.$inferInsert> = { updatedAt: new Date() };
      if (req.body?.orderStatus && VALID_ORDER_STATUSES.has(req.body.orderStatus)) {
        updates.orderStatus = req.body.orderStatus;
      }
      if (req.body?.paymentStatus && VALID_PAYMENT_STATUSES.has(req.body.paymentStatus)) {
        updates.paymentStatus = req.body.paymentStatus;
      }
      if (typeof req.body?.adminNote === 'string') {
        updates.adminNote = req.body.adminNote.trim().slice(0, 1000);
      }

      const [updated] = await db.update(orders).set(updates).where(eq(orders.id, id)).returning();
      if (!updated) {
        res.status(404).json({ error: 'অর্ডার পাওয়া যায়নি।' });
        return;
      }
      res.json({ order: updated });
    } catch (error) {
      console.error('Admin update order error:', error);
      res.status(500).json({ error: 'অর্ডার আপডেট করা যায়নি।' });
    }
  });

  app.delete('/api/admin/orders/:id', requireAdminAuth, async (req: AdminAuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'অবৈধ অর্ডার আইডি।' });
        return;
      }
      const [deleted] = await db.delete(orders).where(eq(orders.id, id)).returning({ id: orders.id });
      if (!deleted) {
        res.status(404).json({ error: 'অর্ডার পাওয়া যায়নি।' });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      console.error('Admin delete order error:', error);
      res.status(500).json({ error: 'অর্ডার ডিলিট করা যায়নি।' });
    }
  });

  // Admin Products CRUD
  app.get('/api/admin/products', requireAdminAuth, async (_req: AdminAuthRequest, res) => {
    try {
      const rows = await db.select().from(products).orderBy(desc(products.id));
      res.json({ products: rows });
    } catch (error) {
      console.error('Admin products error:', error);
      res.status(500).json({ error: 'প্রোডাক্ট তালিকা লোড করা যায়নি।' });
    }
  });

  app.post('/api/admin/products', requireAdminAuth, async (req: AdminAuthRequest, res) => {
    try {
      const b = req.body ?? {};
      const nameBn = String(b.nameBn || '').trim().slice(0, 120);
      const nameEn = String(b.nameEn || nameBn).trim().slice(0, 120);
      const basePrice = Math.floor(Number(b.basePrice || 0));
      const imageUrl = String(b.imageUrl || '').trim();

      if (!nameBn || basePrice <= 0) {
        res.status(400).json({ error: 'প্রোডাক্টের নাম এবং সঠিক মূল্য দিন।' });
        return;
      }
      if (!isSafeImageInput(imageUrl)) {
        res.status(400).json({ error: 'ছবির ফরম্যাট সঠিক নয় (PNG/JPG/WEBP অথবা নিরাপদ লিঙ্ক দিন)।' });
        return;
      }

      const [created] = await db
        .insert(products)
        .values({
          nameBn,
          nameEn,
          category: String(b.category || 'football').slice(0, 40),
          descriptionBn: String(b.descriptionBn || '').trim().slice(0, 600),
          basePrice,
          fabricDefault: VALID_FABRICS.has(b.fabricDefault) ? b.fabricDefault : 'dot_knit_160',
          collarDefault: VALID_COLLARS.has(b.collarDefault) ? b.collarDefault : 'v_neck',
          sleeveDefault: VALID_SLEEVES.has(b.sleeveDefault) ? b.sleeveDefault : 'half',
          primaryColor: String(b.primaryColor || '#046A4E').slice(0, 20),
          secondaryColor: String(b.secondaryColor || '#FFFFFF').slice(0, 20),
          accentColor: String(b.accentColor || '#0F172A').slice(0, 20),
          imageUrl,
          featured: Boolean(b.featured),
          active: b.active !== false,
        })
        .returning();

      res.status(201).json({ product: created });
    } catch (error) {
      console.error('Admin add product error:', error);
      res.status(500).json({ error: 'প্রোডাক্ট যুক্ত করা যায়নি।' });
    }
  });

  app.patch('/api/admin/products/:id', requireAdminAuth, async (req: AdminAuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'অবৈধ প্রোডাক্ট আইডি।' });
        return;
      }
      const b = req.body ?? {};
      const updates: Partial<typeof products.$inferInsert> = { updatedAt: new Date() };

      if (typeof b.nameBn === 'string' && b.nameBn.trim()) updates.nameBn = b.nameBn.trim().slice(0, 120);
      if (typeof b.nameEn === 'string' && b.nameEn.trim()) updates.nameEn = b.nameEn.trim().slice(0, 120);
      if (typeof b.category === 'string') updates.category = b.category.slice(0, 40);
      if (typeof b.descriptionBn === 'string') updates.descriptionBn = b.descriptionBn.trim().slice(0, 600);
      if (b.basePrice !== undefined) {
        const price = Math.floor(Number(b.basePrice));
        if (price <= 0) {
          res.status(400).json({ error: 'মূল্য ০ এর বেশি হতে হবে।' });
          return;
        }
        updates.basePrice = price;
      }
      if (typeof b.imageUrl === 'string') {
        if (!isSafeImageInput(b.imageUrl.trim())) {
          res.status(400).json({ error: 'ছবির ফরম্যাট সঠিক নয়।' });
          return;
        }
        updates.imageUrl = b.imageUrl.trim();
      }
      if (typeof b.primaryColor === 'string') updates.primaryColor = b.primaryColor.slice(0, 20);
      if (typeof b.secondaryColor === 'string') updates.secondaryColor = b.secondaryColor.slice(0, 20);
      if (typeof b.accentColor === 'string') updates.accentColor = b.accentColor.slice(0, 20);
      if (typeof b.featured === 'boolean') updates.featured = b.featured;
      if (typeof b.active === 'boolean') updates.active = b.active;
      if (VALID_FABRICS.has(b.fabricDefault)) updates.fabricDefault = b.fabricDefault;
      if (VALID_COLLARS.has(b.collarDefault)) updates.collarDefault = b.collarDefault;
      if (VALID_SLEEVES.has(b.sleeveDefault)) updates.sleeveDefault = b.sleeveDefault;

      const [updated] = await db.update(products).set(updates).where(eq(products.id, id)).returning();
      if (!updated) {
        res.status(404).json({ error: 'প্রোডাক্ট পাওয়া যায়নি।' });
        return;
      }
      res.json({ product: updated });
    } catch (error) {
      console.error('Admin update product error:', error);
      res.status(500).json({ error: 'প্রোডাক্ট আপডেট করা যায়নি।' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdminAuth, async (req: AdminAuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'অবৈধ প্রোডাক্ট আইডি।' });
        return;
      }
      const [deleted] = await db.delete(products).where(eq(products.id, id)).returning({ id: products.id });
      if (!deleted) {
        res.status(404).json({ error: 'প্রোডাক্ট পাওয়া যায়নি।' });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      console.error('Admin delete product error:', error);
      res.status(500).json({ error: 'প্রোডাক্ট ডিলিট করা যায়নি।' });
    }
  });

  // Admin Dynamic Registration Form Fields CRUD
  app.get('/api/admin/registration-fields', requireAdminAuth, async (_req: AdminAuthRequest, res) => {
    try {
      const rows = await db
        .select()
        .from(registrationFields)
        .orderBy(asc(registrationFields.sortOrder), asc(registrationFields.id));
      res.json({ fields: rows });
    } catch (error) {
      console.error('Admin fields error:', error);
      res.status(500).json({ error: 'ফিল্ড তালিকা লোড করা যায়নি।' });
    }
  });

  app.post('/api/admin/registration-fields', requireAdminAuth, async (req: AdminAuthRequest, res) => {
    try {
      const b = req.body ?? {};
      const labelBn = String(b.labelBn || '').trim().slice(0, 80);
      const labelEn = String(b.labelEn || labelBn).trim().slice(0, 80);
      const fieldKey = sanitizeFieldKey(String(b.fieldKey || labelEn || `field_${Date.now()}`));
      const validTypes = new Set(['text', 'tel', 'textarea', 'select', 'email', 'url']);
      const fieldType = validTypes.has(b.fieldType) ? b.fieldType : 'text';

      if (!labelBn || !fieldKey) {
        res.status(400).json({ error: 'ফিল্ডের নাম এবং কী (key) দিন।' });
        return;
      }

      const options = Array.isArray(b.options)
        ? b.options.map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 30)
        : typeof b.options === 'string'
          ? b.options.split(',').map((x: string) => x.trim()).filter(Boolean).slice(0, 30)
          : [];

      const [created] = await db
        .insert(registrationFields)
        .values({
          fieldKey,
          labelBn,
          labelEn,
          fieldType,
          placeholderBn: String(b.placeholderBn || '').trim().slice(0, 120),
          options,
          required: Boolean(b.required),
          enabled: b.enabled !== false,
          sortOrder: Math.floor(Number(b.sortOrder || 10)),
        })
        .returning();

      res.status(201).json({ field: created });
    } catch (error) {
      console.error('Admin add field error:', error);
      res.status(500).json({ error: 'নতুন ফিল্ড যোগ করা যায়নি (একই field key আগে থাকতে পারে)।' });
    }
  });

  app.patch('/api/admin/registration-fields/:id', requireAdminAuth, async (req: AdminAuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'অবৈধ ফিল্ড আইডি।' });
        return;
      }
      const b = req.body ?? {};
      const updates: Partial<typeof registrationFields.$inferInsert> = {};
      if (typeof b.labelBn === 'string' && b.labelBn.trim()) updates.labelBn = b.labelBn.trim().slice(0, 80);
      if (typeof b.labelEn === 'string' && b.labelEn.trim()) updates.labelEn = b.labelEn.trim().slice(0, 80);
      if (typeof b.placeholderBn === 'string') updates.placeholderBn = b.placeholderBn.trim().slice(0, 120);
      if (typeof b.required === 'boolean') updates.required = b.required;
      if (typeof b.enabled === 'boolean') updates.enabled = b.enabled;
      if (b.sortOrder !== undefined) updates.sortOrder = Math.floor(Number(b.sortOrder || 0));
      if (Array.isArray(b.options)) {
        updates.options = b.options.map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 30);
      }

      const [updated] = await db
        .update(registrationFields)
        .set(updates)
        .where(eq(registrationFields.id, id))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'ফিল্ড পাওয়া যায়নি।' });
        return;
      }
      res.json({ field: updated });
    } catch (error) {
      console.error('Admin update field error:', error);
      res.status(500).json({ error: 'ফিল্ড আপডেট করা যায়নি।' });
    }
  });

  app.delete('/api/admin/registration-fields/:id', requireAdminAuth, async (req: AdminAuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'অবৈধ ফিল্ড আইডি।' });
        return;
      }
      const [deleted] = await db
        .delete(registrationFields)
        .where(eq(registrationFields.id, id))
        .returning({ id: registrationFields.id });
      if (!deleted) {
        res.status(404).json({ error: 'ফিল্ড পাওয়া যায়নি।' });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      console.error('Admin delete field error:', error);
      res.status(500).json({ error: 'ফিল্ড ডিলিট করা যায়নি।' });
    }
  });

  // Admin Store Settings (MOQ, payment numbers, delivery charge)
  app.put('/api/admin/settings', requireAdminAuth, async (req: AdminAuthRequest, res) => {
    try {
      const b = req.body ?? {};
      const minOrderQuantity = Math.max(1, Math.min(1000, Math.floor(Number(b.minOrderQuantity ?? 10))));
      const deliveryCharge = Math.max(0, Math.min(5000, Math.floor(Number(b.deliveryCharge ?? 120))));

      const [updated] = await db
        .insert(storeSettings)
        .values({
          id: 1,
          brandName: String(b.brandName || 'JerseyCraft BD').trim().slice(0, 80),
          minOrderQuantity,
          deliveryCharge,
          bkashNumber: String(b.bkashNumber || '').trim().slice(0, 40),
          nagadNumber: String(b.nagadNumber || '').trim().slice(0, 40),
          dbblNumber: String(b.dbblNumber || '').trim().slice(0, 40),
          supportPhone: String(b.supportPhone || '').trim().slice(0, 40),
          supportEmail: String(b.supportEmail || '').trim().slice(0, 80),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: storeSettings.id,
          set: {
            brandName: String(b.brandName || 'JerseyCraft BD').trim().slice(0, 80),
            minOrderQuantity,
            deliveryCharge,
            bkashNumber: String(b.bkashNumber || '').trim().slice(0, 40),
            nagadNumber: String(b.nagadNumber || '').trim().slice(0, 40),
            dbblNumber: String(b.dbblNumber || '').trim().slice(0, 40),
            supportPhone: String(b.supportPhone || '').trim().slice(0, 40),
            supportEmail: String(b.supportEmail || '').trim().slice(0, 80),
            updatedAt: new Date(),
          },
        })
        .returning();

      res.json({ settings: updated });
    } catch (error) {
      console.error('Admin update settings error:', error);
      res.status(500).json({ error: 'সেটিংস সেভ করা যায়নি।' });
    }
  });

  // Admin Customers & OTP Logs
  app.get('/api/admin/customers', requireAdminAuth, async (_req: AdminAuthRequest, res) => {
    try {
      const rows = await db
        .select({
          id: users.id,
          email: users.email,
          fullName: users.fullName,
          phone: users.phone,
          emailVerified: users.emailVerified,
          customFields: users.customFields,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt));
      res.json({ customers: rows });
    } catch (error) {
      console.error('Admin customers error:', error);
      res.status(500).json({ error: 'কাস্টমার তালিকা লোড করা যায়নি।' });
    }
  });

  app.get('/api/admin/otp-logs', requireAdminAuth, async (_req: AdminAuthRequest, res) => {
    try {
      const rows = await db
        .select({
          id: emailOtps.id,
          email: emailOtps.email,
          purpose: emailOtps.purpose,
          attempts: emailOtps.attempts,
          used: emailOtps.used,
          expiresAt: emailOtps.expiresAt,
          createdAt: emailOtps.createdAt,
        })
        .from(emailOtps)
        .orderBy(desc(emailOtps.createdAt))
        .limit(50);

      const smtpConfigured = Boolean(process.env['SMTP_HOST'] && process.env['SMTP_USER'] && process.env['SMTP_PASS']);
      res.json({ logs: rows, smtpConfigured });
    } catch (error) {
      console.error('Admin OTP logs error:', error);
      res.status(500).json({ error: 'OTP লগ লোড করা যায়নি।' });
    }
  });

  return app;
}
