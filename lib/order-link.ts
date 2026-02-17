// lib/order-link.ts
import crypto from "node:crypto";

/** Fonction canonique */
export function makeOrderKey(orderId: string, email: string) {
  const secret = process.env.ORDER_LINK_SECRET ?? "";
  if (!secret) {
    throw new Error("ORDER_LINK_SECRET is missing in environment");
  }
  const data = `${orderId}:${email.trim().toLowerCase()}`;
  return crypto.createHmac("sha256", secret).update(data).digest("base64url");
}

/** Alias rétro-compat pour les imports existants */
export const createOrderKey = makeOrderKey;

/** Vérification en timing-safe */
export function verifyOrderKey(orderId: string, email: string, key: string | undefined) {
  if (!key) return false;
  try {
    const expected = makeOrderKey(orderId, email);
    const a = Buffer.from(expected);
    const b = Buffer.from(key);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** Default export pour les imports par défaut éventuels */
export default makeOrderKey;
