// scripts/ngrok-tunnel.ts
import 'dotenv/config';
import { connect } from '@ngrok/ngrok';
import * as http from 'http';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { parse } from 'url';

async function startTunnel() {
  const listener = await connect({
    addr: 3000,
    authtoken: process.env.NGROK_AUTHTOKEN!,
    domain: 'glowrich.ngrok.io',
  });

  console.log(`✅ Tunnel ouvert à : ${listener.url()}`);
  console.log(`➡️ Forward /api/notify → /api/notification`);

  http
    .createServer((req, res) => {
      const { pathname } = parse(req.url!);
      if (pathname === '/api/notify') {
        const proxy = createProxyMiddleware({
          target: 'http://localhost:3001',
          changeOrigin: true,
          pathRewrite: { '^/api/notify': '/api/notification' },
        });
        proxy(req, res, () => {});
      } else {
        res.writeHead(404);
        res.end('Not Found');
      }
    })
    .listen(3030, () => {
      console.log('🚀 Proxy démarré sur http://localhost:3030');
    });
}

startTunnel().catch((err) => {
  console.error('❌ Erreur lors du tunnel Ngrok :', err);
});