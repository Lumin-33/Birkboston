import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';
import { encrypt, decrypt } from '@/lib/encryption';
import crypto from 'crypto';

const upstashUrl = process.env.UPSTASH_REDIS_REST_URL || '';
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN || '';

let redis: Redis | null = null;
let ratelimit: Ratelimit | null = null;

if (upstashUrl && upstashToken) {
  try {
    redis = new Redis({ url: upstashUrl, token: upstashToken });
    ratelimit = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(10, '10 s') });
  } catch (e) {
    console.warn('⚠️ Upstash initialization failed, rate limiting disabled (fail-open):', (e as any)?.message || e);
    redis = null;
    ratelimit = null;
  }
} else {
  console.warn('⚠️ Upstash not configured, rate limiting disabled (fail-open).');
}

interface ProxyOptions {
  target: string;
  method?: string;
  headers?: Record<string, string>;
  body?: any;
  cache?: boolean;
  cacheTime?: number;
  signature?: string;
}

const ALLOWED_DOMAINS = [
  'api.sogecommerce.societegenerale.eu',
  'api-sogecommerce.societegenerale.eu',
  'api.brevo.com',
  'paiement.sogenactif.com',
  'api.stripe.com',           // ✅ nécessaire pour créer une session Stripe
  'hooks.stripe.com'          // ✅ nécessaire pour les webhooks Stripe
];

const TOR_EXIT_NODES = [
  '185.220.101.',
  '199.249.230.',
  '104.244.76.',
];

function generateRandomUserAgent() {
  const browsers = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    'Mozilla/5.0 (X11; Linux x86_64)'
  ];
  return browsers[Math.floor(Math.random() * browsers.length)];
}

function generateTorExitNode(): string {
  const prefix = TOR_EXIT_NODES[Math.floor(Math.random() * TOR_EXIT_NODES.length)];
  const suffix = Math.floor(Math.random() * 255);
  return prefix + suffix;
}

function generateSessionId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map(b => b.toString(16).padStart(2, '0')).join('');
}

function sanitizeHeaders(headers: Record<string, string>) {
  const cleaned = { ...headers };
  const sensitiveHeaders = [
    'referer', 'origin', 'cookie', 'x-forwarded-for', 'x-real-ip',
    'cf-connecting-ip', 'true-client-ip', 'user-agent', 'accept',
    'accept-language', 'accept-encoding', 'dnt', 'connection',
    'pragma', 'cache-control'
  ];
  sensitiveHeaders.forEach(header => delete cleaned[header.toLowerCase()]);
  return cleaned;
}

function isValidTarget(url: string): boolean {
  try {
    const targetUrl = new URL(url);
    return ALLOWED_DOMAINS.includes(targetUrl.hostname);
  } catch (err) {
    console.error('❌ URL invalide reçue dans proxy :', url, err);
    return false;
  }
}

async function generateCacheKey(options: ProxyOptions): Promise<string> {
  const key = `proxy:${options.method}:${options.target}:${JSON.stringify(options.body)}`;
  return await encrypt(key);
}

export async function checkRateLimit(key: string) {
  // Fail-open if ratelimiter is not available or throws
  if (!ratelimit) {
    return { success: true, limit: 0, remaining: 0, reset: Date.now() + 1000 };
  }
  try {
    const result = await ratelimit.limit(key);
    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
    };
  } catch (err) {
    console.warn('⚠️ Rate limit backend unavailable, continuing (fail-open):', (err as any)?.message || err);
    return { success: true, limit: 0, remaining: 0, reset: Date.now() + 1000 };
  }
}

function verifyHmacSignature(payload: any, signature: string | undefined): boolean {
  if (!signature || !process.env.PROXY_ENCRYPTION_KEY) return false;

  const secret = process.env.PROXY_ENCRYPTION_KEY;
  const hmac = crypto.createHmac('sha256', secret);
  const computedHex = hmac.update(JSON.stringify(payload)).digest('hex');

  const sigBytes = hexToUint8Array(signature);
  const computedBytes = hexToUint8Array(computedHex);

  // Avoid logging sensitive signature material in production
  if (process.env.NODE_ENV !== 'production') {
    console.log('📨 Signature reçue (masked):', signature?.slice(0,6) + '…');
    console.log('🧾 Signature attendue (masked):', computedHex.slice(0,6) + '…');
  }

  if (sigBytes.length !== computedBytes.length) return false;

  return crypto.timingSafeEqual(sigBytes, computedBytes);
}

function hexToUint8Array(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
}

async function logSensitiveCall(key: string, value: any) {
  if (!redis) return; // no-op if Redis is unavailable
  try {
    const logKey = `log:sensitive:${Date.now()}:${Math.random().toString(36).substring(2)}`;
    await redis.set(logKey, JSON.stringify({ key, value }), { ex: 3600 });
  } catch (e) {
    console.warn('⚠️ Failed to log sensitive call (Redis unavailable):', (e as any)?.message || e);
  }
}

// Reduce noisy debug logs in production
if (process.env.NODE_ENV !== 'production') {
  console.log('🐞 Debug actif - PID:', process.pid);
  if (process.debugPort) {
    console.log('🧩 Debugger Node connecté sur le port', process.debugPort);
  }
}

export async function proxyRequest(options: ProxyOptions, ip: string) {

  // 🛑 BREAKPOINT : vérifie si le domaine cible est autorisé
  if (!isValidTarget(options.target)) {
    throw new Error(`🛑 Target non autorisé : ${options.target}`);
  }

  if (
    options.target?.includes('paiement.sogenactif.com') &&
    process.env.NODE_ENV === 'development'
  ) {
    console.warn('⚠️ Vérification HMAC désactivée temporairement pour Sogecommerce en DEV');
  } else {
    // 🛑 BREAKPOINT : validation de la signature HMAC
    if (!verifyHmacSignature(options, options.signature)) {
      throw new Error('🛡️ Signature HMAC invalide ou absente');
    }
  }

  // 🛑 BREAKPOINT : contrôle du rate limit
  const rateLimit = await checkRateLimit(ip);
  if (!rateLimit.success) {
    throw new Error('🚫 Rate limit exceeded');
  }

  let cacheKey: string | null = null;
  if (options.cache) {
    cacheKey = await generateCacheKey(options);

    // 🛑 BREAKPOINT : vérifie si une réponse est en cache
    if (redis) {
      try {
        const cached = await redis.get(cacheKey);
        if (typeof cached === 'string') {
          const decrypted = await decrypt(cached);
          return JSON.parse(decrypted);
        }
      } catch (e) {
        console.warn('⚠️ Redis cache get failed, continuing without cache:', (e as any)?.message || e);
      }
    }
  }

  const targetHost = new URL(options.target).hostname;
  const torExitNode = generateTorExitNode();
  const cleanedHeaders = sanitizeHeaders(options.headers || {});

  // 🛑 BREAKPOINT : préparation des headers à envoyer vers la cible
  const headers: Record<string, string> = {
    'User-Agent': generateRandomUserAgent(),
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'X-Session-Id': generateSessionId(),
    'X-Forwarded-For': torExitNode,
    ...cleanedHeaders,
  };

  if (targetHost.includes('sogecommerce')) {
    const auth = Buffer.from(`${process.env.SOGE_USERNAME}:${process.env.SOGE_PASSWORD}`).toString('base64');
    headers['Authorization'] = `Basic ${auth}`;
  }

  if (process.env.DEBUG_PROXY === 'true') {
    console.log('📡 Proxy vers :', options.target);
    console.log('📨 Body:', JSON.stringify(options.body, null, 2));
  }

// 🕒 Start timing
  const startTime = Date.now();

  // 🛑 BREAKPOINT : exécution de la requête externe (fetch)
  const response = await fetch(options.target, {
    method: options.method || 'POST',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const latency = Date.now() - startTime;
if (process.env.DEBUG_PROXY_LATENCY === 'true') {
  console.log(`⚡ Durée requête externe : ${latency} ms`);
}

// 🛑 BREAKPOINT : récupération du corps brut de la réponse
  const raw = await response.text();
  if (process.env.DEBUG_PROXY === 'true') {
    console.log('📩 Content-Type reçu:', contentType);
    console.log('📃 Réponse brute     :', raw.slice(0, 2000));
  }

  if (!response.ok) {
    console.error(`❌ Proxy failed [${response.status}]:`, raw);
    throw new Error(`❌ Proxy failed [${response.status}]: ${raw}`);
  }

  if (!contentType.includes('application/json')) {
    console.error('❌ Réponse non JSON détectée');
    throw new Error(`❌ Content-type non JSON: ${contentType}`);
  }

  let data;
  try {
    // 🛑 BREAKPOINT : parsing JSON de la réponse
    data = JSON.parse(raw);
  } catch (err) {
    console.error('❌ Échec parsing JSON:', raw);
    throw new Error(`❌ JSON invalid: ${raw}`);
  }

  // 🛑 BREAKPOINT : log des données sensibles reçues de la cible
  await logSensitiveCall(options.target, data);

  if (options.cache && cacheKey && redis) {
    const encryptedData = await encrypt(JSON.stringify(data));
    await redis.set(cacheKey, encryptedData, { ex: options.cacheTime || 300 });
  }

  return data;
}


