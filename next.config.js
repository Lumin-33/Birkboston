/* eslint-disable @typescript-eslint/no-require-imports */
// next.config.js
/** @type {import('next').NextConfig} */

// Use next-intl plugin with the request configuration file
const withNextIntl = require('next-intl/plugin')('./i18n/request.ts');

// === Hosts qui doivent router vers le dashboard ===
const DASHBOARD_HOSTS = ['lumin33.fr', 'www.lumin33.fr'];
const makeHostMatcher = (host) => ({ type: 'host', value: host });

const DASHBOARD_ROUTES = ['dashboard', 'orders', 'products', 'shops', 'stats', 'settings', 'supplier'];

// === Host Supabase (pour Next/Image) ===
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
let SUPABASE_HOST = '';
try {
  SUPABASE_HOST = SUPABASE_URL ? new URL(SUPABASE_URL).hostname : '';
} catch { /* ignore */ }

// === Autres hôtes d’images distantes à autoriser ===
const ADDITIONAL_IMAGE_HOSTS = [
  'media.gucci.com',
  'upload.wikimedia.org',
  'fr.louisvuitton.com',
  'assets.christiandior.com',
  'www.wardow.com',
  'static.nike.com',
  'nike.com',
];

const buildRemotePatterns = () => {
  const patterns = [];
  if (SUPABASE_HOST) {
    patterns.push(
      { protocol: 'https', hostname: SUPABASE_HOST, port: '', pathname: '/storage/v1/object/public/**' },
      { protocol: 'https', hostname: SUPABASE_HOST, port: '', pathname: '/storage/v1/signed/**' },
    );
  }
  for (const host of ADDITIONAL_IMAGE_HOSTS) {
    patterns.push({ protocol: 'https', hostname: host, port: '', pathname: '/**' });
  }
  return patterns;
};

const isDev = process.env.NODE_ENV !== 'production';
const isTurbo =
  process.env.TURBOPACK === '1' ||
  (typeof process !== 'undefined' && Array.isArray(process.argv) && process.argv.includes('--turbo'));

const nextConfig = {
  output: 'standalone',
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: ['@getbrevo/brevo', '@sogecommerce/sdk'],

  // Turbopack ne supporte pas compiler.removeConsole. On ne l'applique qu'en build/webpack.
  ...(isTurbo && isDev ? {} : { compiler: { removeConsole: process.env.NODE_ENV === 'production' } }),

  /**
   * IMPORTANT : autoriser certains packages côté serveur
   * (ancienne clé `serverExternalPackages` -> obsolète).
   */
  experimental: {
    optimizeCss: true,
    scrollRestoration: true,
    serverComponentsExternalPackages: ['pdfkit', 'svg-to-pdfkit', 'bwip-js', 'qrcode'],
  },

  env: { SITE_URL: process.env.SITE_URL },

  logging: {
    fetches: { fullUrl: true, hmrRefreshes: true },
    incomingRequests: true,
  },

  webpack: (config, { isServer }) => {
    // Perf / features
    config.experiments = { ...config.experiments, topLevelAwait: true, layers: true };
    config.optimization = { ...config.optimization, moduleIds: 'deterministic', chunkIds: 'deterministic' };

    // Node core fallbacks (côté client uniquement)
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        process: false,
      };
    }

    // ✅ Alias vers la build STANDALONE de PDFKit
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      'drizzle-orm': false, // ignore si présent indirectement
      pdfkit: 'pdfkit/js/pdfkit.standalone.js',
    };

    return config;
  },

  images: {
    remotePatterns: buildRemotePatterns(),
    formats: ['image/avif', 'image/webp'],
  },

  async redirects() {
    return DASHBOARD_HOSTS.map((host) => ({
      source: '/',
      has: [makeHostMatcher(host)],
      destination: '/login',
      permanent: true,
    }));
  },

  async rewrites() {
    const rules = [];
    rules.push({ source: '/avis/:path*', destination: '/avis/:path*' });

    DASHBOARD_HOSTS.forEach((host) => {
      const m = makeHostMatcher(host);
      DASHBOARD_ROUTES.forEach((route) => {
        rules.push({ source: `/${route}`, has: [m], destination: `/${route}` });
        rules.push({ source: `/${route}/:path*`, has: [m], destination: `/${route}/:path*` });
      });
    });

    return rules;
  },
};

// Export avec le plugin next-intl
module.exports = withNextIntl(nextConfig, { timeZone: 'Europe/Paris' });
