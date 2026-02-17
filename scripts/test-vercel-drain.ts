// scripts/test-vercel-drain.ts
// Script to test Vercel Drain endpoint locally with a mock payload

import { config } from 'dotenv';
import { resolve } from 'path';
import crypto from 'crypto';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

// Try localhost first, then ngrok, then env variable
const DRAIN_URL = 
  process.env.DRAIN_URL ||
  'http://localhost:3000/api/vercel/drain'; // Default to localhost

const DRAIN_URL_FALLBACK = 
  process.env.NGROK_DEV_DOMAIN 
    ? `https://${process.env.NGROK_DEV_DOMAIN}/api/vercel/drain`
    : null;

const DRAIN_SECRET = process.env.DRAIN_SIGNATURE_SECRET;

if (!DRAIN_SECRET) {
  console.error('❌ DRAIN_SIGNATURE_SECRET environment variable is required');
  process.exit(1);
}

// Mock Vercel Analytics Event
const mockPayload = [
  {
    schema: 'vercel.analytics.v1',
    eventType: 'pageview',
    timestamp: Date.now(),
    projectId: 'prj_test123',
    ownerId: 'team_test456',
    sessionId: 'sess_' + crypto.randomBytes(8).toString('hex'),
    deviceId: 'dev_' + crypto.randomBytes(8).toString('hex'),
    origin: 'https://example.com',
    path: '/test',
    userAgent: 'Mozilla/5.0 (Test)',
    country: 'FR',
    city: 'Paris',
    deviceType: 'desktop',
  },
  {
    schema: 'vercel.analytics.v1',
    eventType: 'pageview',
    timestamp: Date.now() - 1000,
    projectId: 'prj_test123',
    ownerId: 'team_test456',
    sessionId: 'sess_' + crypto.randomBytes(8).toString('hex'),
    deviceId: 'dev_' + crypto.randomBytes(8).toString('hex'),
    origin: 'https://example.com',
    path: '/about',
    userAgent: 'Mozilla/5.0 (Test)',
    country: 'US',
    city: 'New York',
    deviceType: 'mobile',
  },
];

async function testDrain() {
  console.log('🧪 Testing Vercel Drain endpoint...\n');
  console.log('Primary URL:', DRAIN_URL);
  if (DRAIN_URL_FALLBACK) {
    console.log('Fallback URL:', DRAIN_URL_FALLBACK);
  }
  console.log('Events:', mockPayload.length);

  const rawBody = JSON.stringify(mockPayload);

  // Generate signature (same as Vercel)
  const signature = crypto
    .createHmac('sha1', DRAIN_SECRET)
    .update(rawBody)
    .digest('hex');

  console.log('Signature:', signature.substring(0, 16) + '...\n');

  let urlToTest = DRAIN_URL;

  // Try primary URL first
  let response = await tryUrl(DRAIN_URL, signature, rawBody);

  // If 404 and fallback available, try fallback
  if (response.status === 404 && DRAIN_URL_FALLBACK) {
    console.log('⚠️ Primary URL returned 404, trying fallback...\n');
    urlToTest = DRAIN_URL_FALLBACK;
    response = await tryUrl(DRAIN_URL_FALLBACK, signature, rawBody);
  }

  console.log('Final URL tested:', urlToTest);
  console.log('Status:', response.status);
  console.log('Content-Type:', response.contentType);

  if (response.status === 0) {
    console.error('\n❌ Could not connect to either endpoint');
    console.error('Make sure:');
    console.error('  1. npm run dev is running (for localhost:3000)');
    console.error('  2. Or ngrok is configured correctly');
    return;
  }

  const responseText = response.body;
  console.log('Response:', responseText.substring(0, 500));

  if (response.ok) {
    try {
      const data = JSON.parse(responseText);
      console.log('\n✅ Success!');
      console.log('Response:', JSON.stringify(data, null, 2));
    } catch (jsonError) {
      console.log('\n⚠️ Got 200 OK but response is not JSON');
      console.log('Raw response:', responseText);
    }
  } else {
    console.error('\n❌ Failed!');
    try {
      const data = JSON.parse(responseText);
      console.error('Response:', JSON.stringify(data, null, 2));
    } catch {
      console.error('Raw response (HTML):', responseText.substring(0, 500));
    }
  }
}

async function tryUrl(url: string, signature: string, body: string) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vercel-signature': signature,
      },
      body: body,
    });

    const responseText = await response.text();
    return {
      status: response.status,
      ok: response.ok,
      contentType: response.headers.get('content-type'),
      body: responseText,
    };
  } catch (error: any) {
    console.error(`Error testing ${url}:`, error.message);
    return {
      status: 0,
      ok: false,
      contentType: null,
      body: '',
    };
  }
}

testDrain();
