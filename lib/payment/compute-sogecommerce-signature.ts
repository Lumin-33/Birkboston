import crypto from 'crypto';

/**
 * Calcule la signature HMAC-SHA256 pour Sogecommerce
 */
export function computeSogecommerceSignature(payload: Record<string, string>, hmacKey: string): string {
  const vadsFields = Object.entries(payload)
    .filter(([key]) => key.startsWith('vads_'))
    .sort(([a], [b]) => a.localeCompare(b));

  const baseString = vadsFields.map(([_, val]) => val).join('+') + '+' + hmacKey;

  return crypto.createHmac('sha256', hmacKey).update(baseString, 'utf-8').digest('base64');
}