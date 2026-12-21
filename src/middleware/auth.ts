import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/security.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface CustomerAuthRequest extends Request {
  customer?: {
    userId: number;
    email: string;
    uid: string | null;
  };
}

export interface AdminAuthRequest extends Request {
  admin?: {
    id: string;
    email: string;
    name: string;
  };
}

export const requireCustomerAuth = async (
  req: CustomerAuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'অর্ডার করতে অনুগ্রহ করে লগইন বা রেজিস্ট্রেশন করুন।' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'অননুমোদিত অ্যাক্সেস।' });
    return;
  }

  // First try custom HMAC customer session token
  const session = verifySessionToken(token);
  if (session && session.role === 'customer') {
    const userIdNum = Number(session.sub);
    if (!Number.isInteger(userIdNum) || userIdNum <= 0) {
      res.status(401).json({ error: 'অবৈধ সেশন।' });
      return;
    }
    try {
      const [found] = await db.select().from(users).where(eq(users.id, userIdNum)).limit(1);
      if (!found) {
        res.status(401).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
        return;
      }
      req.customer = { userId: found.id, email: found.email, uid: found.uid };
      next();
      return;
    } catch (error) {
      console.error('Customer session lookup error:', error);
      res.status(500).json({ error: 'সার্ভার ত্রুটি। অনুগ্রহ করে পরে চেষ্টা করুন।' });
      return;
    }
  }

  // Otherwise verify Firebase ID Token (Google Sign-In)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email ?? '').trim().toLowerCase();
    if (!email) {
      res.status(401).json({ error: 'অবৈধ গুগল অ্যাকাউন্ট।' });
      return;
    }

    const [upserted] = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        emailVerified: Boolean(decoded.email_verified ?? true),
        fullName: decoded.name ?? '',
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          uid: decoded.uid,
          emailVerified: true,
          updatedAt: new Date(),
        },
      })
      .returning();

    req.customer = {
      userId: upserted.id,
      email: upserted.email,
      uid: upserted.uid,
    };
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    res.status(401).json({ error: 'আপনার লগইন সেশনের মেয়াদ শেষ হয়েছে। আবার লগইন করুন।' });
  }
};

export const requireAdminAuth = (
  req: AdminAuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'এডমিন লগইন প্রয়োজন।' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session || session.role !== 'admin') {
    res.status(401).json({ error: 'অননুমোদিত এডমিন অ্যাক্সেস।' });
    return;
  }

  req.admin = {
    id: session.sub,
    email: session.email,
    name: session.name ?? 'Admin',
  };
  next();
};
