import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import firebaseConfig from '../../firebase-applet-config.json';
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

interface VerifiedGoogleToken {
  uid: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
}

let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (cachedCerts && Date.now() < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Google public certificates');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000;
  const certs = (await resp.json()) as Record<string, string>;
  cachedCerts = { certs, expiresAt: Date.now() + ttlMs };
  return certs;
}

async function verifyFirebaseIdTokenWithCrypto(token: string): Promise<VerifiedGoogleToken> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid JWT format');
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid JWT header');
  }

  const certs = await getGooglePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Unknown JWT signing key');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const isValidSig = verifier.verify(cert, Buffer.from(signatureB64, 'base64url'));
  if (!isValidSig) {
    throw new Error('Invalid JWT signature');
  }

  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };

  const now = Math.floor(Date.now() / 1000);
  const projectId = firebaseConfig.projectId;
  if (
    payload.iss !== `https://securetoken.google.com/${projectId}` ||
    payload.aud !== projectId ||
    !payload.sub ||
    typeof payload.exp !== 'number' ||
    payload.exp <= now ||
    typeof payload.iat !== 'number' ||
    payload.iat > now + 300
  ) {
    throw new Error('Invalid JWT claims');
  }

  return {
    uid: payload.sub,
    email: payload.email,
    email_verified: payload.email_verified,
    name: payload.name,
  };
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedGoogleToken> {
  // Use runtime variable specifiers so esbuild cannot hoist firebase-admin (jwks-rsa -> jose)
  // to the top level of the Vercel serverless bundle where ERR_REQUIRE_ESM crashes cold starts.
  if (process.env['VERCEL']) {
    return verifyFirebaseIdTokenWithCrypto(token);
  }
  try {
    const appPkg = 'firebase-admin/app';
    const authPkg = 'firebase-admin/auth';
    const { initializeApp, getApps, getApp } = await import(/* @vite-ignore */ appPkg);
    const { getAuth } = await import(/* @vite-ignore */ authPkg);
    const adminApp = getApps().length
      ? getApp()
      : initializeApp({ projectId: firebaseConfig.projectId });
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email,
      email_verified: decoded.email_verified,
      name: decoded.name,
    };
  } catch (err) {
    const code = err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
    const msg = err instanceof Error ? err.message : '';
    if (code === 'ERR_REQUIRE_ESM' || msg.includes('ERR_REQUIRE_ESM') || msg.includes('require() of ES Module')) {
      return verifyFirebaseIdTokenWithCrypto(token);
    }
    throw err;
  }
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
    const decoded = await verifyFirebaseIdToken(token);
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
