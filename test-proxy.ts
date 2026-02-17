// test-proxy.ts
import fetch from 'node-fetch';
import crypto from 'crypto';
import 'dotenv/config'; // pour charger .env.local

// Génération de la signature HMAC
function generateSignature(payload: object, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');
}

(async () => {
  const proxyPayload = {
    target: 'https://api.brevo.com/v3/account',
    method: 'GET',
    headers: {
      'api-key': process.env.BREVO_API_KEY || 'your_brevo_api_key_here',
    },
    cache: true,
    cacheTime: 120, // secondes
  };

  const signature = generateSignature(proxyPayload, process.env.PROXY_ENCRYPTION_KEY || 'your_proxy_encryption_key_here');

  const response = await fetch('http://localhost:3001/api/proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...proxyPayload,
      signature,
    }),
  });

  if (!response.ok) {
    console.error('❌ Erreur Proxy:', response.status, await response.text());
    return;
  }

  const data = await response.json();
  console.log('✅ Réponse Proxy :', data);
})();