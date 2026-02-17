// hooks/use-shop-config.ts
'use client';
import useSWR from 'swr';
import { usePathname } from 'next/navigation';
import { useCurrentShop } from '@/components/providers/shop-provider';

type ApiResp = {
  shop: { id: string; slug: string; name: string } | null;
  theme_config: any | null;
  ui_config: any | null;
  settings: any | null;
};

const fetcher = (url: string) =>
  fetch(url, { cache: 'no-store' }).then((r) => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  });

// routes racine qui ne portent PAS le slug
const NO_SLUG = new Set([
  'home', 'checkout', 'cart', 'videos', 'faq', 'contact',
  'privacy-policy', 'legal', 'login', 'orders', 'dashboard', 'avis',
  'merci', 'stripe', 'product', 'products' // ✅ Ajouter les routes de produits
]);

export function useShopConfig(shopSlug?: string) {
  const shopCtx = useCurrentShop();
  const pathname = usePathname() || '/fr';

  const seg = pathname.split('/').filter(Boolean); // ["fr", "freshmode", "checkout", ...]

  // Chercher le premier segment après la locale qui n'est pas dans NO_SLUG
  let maybeShopFromPath: string | null = null;
  if (seg.length >= 2) {
    // Locales connues (à évaluer en premier segment)
    const knownLocales = new Set(['fr', 'en', 'de', 'es', 'it', 'pt', 'nl', 'ja', 'zh']);

    // Si premier segment est une locale, chercher le shop au 2e segment (startIdx)
    const startIdx = knownLocales.has(seg[0]) ? 1 : 0;
    const firstPotentialShop = seg[startIdx];

    if (firstPotentialShop && !NO_SLUG.has(firstPotentialShop)) {
      maybeShopFromPath = firstPotentialShop;
    }
  }

  // 1) ordre des priorités
  let slug =
    (shopSlug ?? maybeShopFromPath ?? shopCtx?.slug ?? '').trim().toLowerCase();

  // 2) normalisation/fallbacks
  const host =
    typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  const envDefault =
    (process?.env?.NEXT_PUBLIC_DEFAULT_SHOP_SLUG || '').toLowerCase();

  if (!slug || slug === 'home') {
    if (host.includes('freshmode')) slug = 'freshmode';
    else if (envDefault) slug = envDefault;
    else slug = 'freshmode'; // dernier recours pour local/dev
  }

  const key = slug ? `/api/shops/${slug}/config` : null;
  const { data, error, isLoading, mutate } = useSWR<ApiResp>(key, fetcher);

  return {
    shop: data?.shop ?? shopCtx ?? null,
    themeConfig: data?.theme_config ?? null,
    uiConfig: data?.ui_config ?? null,
    settings: data?.settings ?? null,
    // rétro-compat
    config: data?.theme_config ?? null,
    isLoading: Boolean(key) ? isLoading : false,
    isError: error,
    mutate,
  };
}