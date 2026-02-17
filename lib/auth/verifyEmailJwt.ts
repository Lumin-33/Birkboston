/* eslint-disable @typescript-eslint/no-explicit-any */
import { jwtVerify } from 'jose';

export type EmailJwtClaims = {
  sub?: string;
  role?: 'system' | 'service' | 'shop' | string;
  shop?: string; // domain or slug for shop-scoped tokens
  exp?: number;
  iat?: number;
  [key: string]: any;
};

export async function verifyEmailJwt(token: string): Promise<EmailJwtClaims> {
  const secret = process.env.SEND_EMAIL_JWT_SECRET;
  if (!secret) throw new Error('SEND_EMAIL_JWT_SECRET not configured');
  if (!token) throw new Error('No token provided');

  // jose accepts a Uint8Array for a symmetric secret
  const key = new TextEncoder().encode(secret);
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] as any });
    return payload as EmailJwtClaims;
  } catch (e: any) {
    throw new Error('Invalid JWT: ' + (e?.message || String(e)));
  }
}
