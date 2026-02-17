const dotenv = require('dotenv');
dotenv.config();

async function run() {
  // Ensure env values for test
  process.env.SEND_EMAIL_SECRET = process.env.SEND_EMAIL_SECRET || 'lumin33_very_secret_key_for_email';
  process.env.BREVO_API_KEY = process.env.BREVO_API_KEY || 'invalid-test-key';

  const route = require('../app/api/send-email/route');

  const payload = {
    to: 'test@example.com',
    subject: 'Test email from local unit test',
    htmlContent: '<p>Hello <b>test</b></p>'
  };

  // Minimal mock Request compatible with the route handler (headers.get + json())
  const headersObj: Record<string, string> = {
    'content-type': 'application/json',
    'x-send-email-secret': process.env.SEND_EMAIL_SECRET || ''
  };

  const req = {
    headers: {
      get(name: string) {
        return headersObj[name.toLowerCase()] || null;
      }
    },
    async json() {
      return payload;
    }
  };

  try {
    const res = await route.POST(req as any);
    console.log('Response object:', res);
    try {
      const body = await (res as any).json();
      console.log('Response body:', JSON.stringify(body, null, 2));
    } catch (e) {
      console.log('No JSON body or cannot parse response body');
    }
  } catch (err) {
    console.error('Test invocation failed:', err);
    process.exit(2);
  }
}

run();
