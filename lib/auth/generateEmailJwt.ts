/* eslint-disable @typescript-eslint/no-explicit-any */
import { SignJWT } from 'jose';

export type GenerateEmailJwtOptions = {
  sub?: string;
  role?: 'system' | 'service' | 'shop' | string;
  shop?: string;
  expiresInSeconds?: number; // default 3600 (1h)
};

export async function generateEmailJwt(opts: GenerateEmailJwtOptions = {}): Promise<string> {
  const secret = process.env.SEND_EMAIL_JWT_SECRET;
  if (!secret) throw new Error('SEND_EMAIL_JWT_SECRET not configured');

  const key = new TextEncoder().encode(secret);

  const now = Math.floor(Date.now() / 1000);
  const exp = now + (opts.expiresInSeconds ?? 3600);

  const payload: Record<string, any> = { role: opts.role ?? 'service' };
  if (opts.shop) payload.shop = opts.shop;

  const jwt = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setExpirationTime(exp)
    .setSubject(opts.sub ?? '')
    .sign(key as any);

  return jwt;
}

// convenience wrapper for CLI or scripts
export function generateEmailJwtForCLI(params: GenerateEmailJwtOptions = {}): Promise<string> {
  return generateEmailJwt(params);
}
