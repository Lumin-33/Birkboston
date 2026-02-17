export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { notFound } from 'next/navigation';
import ShopWithProductPreview from '@/components/templates/ShopWithProductPreview';
import { getShopBySlug } from '@/lib/shops';

import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';

// Page props (Next 15 with async params/searchParams)
type PageProps = {
  params: { slug: string; locale?: string };
  searchParams: Record<string, string | undefined>;
};

// Minimal ThemeCfg type used in this preview page
type ThemeCfg = {
  components?: string[] | null;
  colors?: {
    primary?: string | null;
    secondary?: string | null;
    text?: string | null;
    accent?: string | null;
  } | null;
  template?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  textColor?: string | null;
  accentColor?: string | null;
  [key: string]: any;
};

function tryParseJSON<T = unknown>(raw?: string): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    try {
      return JSON.parse(decodeURIComponent(raw)) as T;
    } catch {
      return null;
    }
  }
}

export default async function PreviewPage({ params, searchParams }: PageProps) {
  const locale = params.locale ?? "fr"; // fallback obligatoire
  const { slug } = params;
  const qs = searchParams;

  // Chargement des messages i18n
  const messages = await getMessages({ locale });

  // Charger le shop
  const shop = await getShopBySlug(slug).catch(() => null);

  const baseCfg = ((shop?.theme_config ?? {}) as ThemeCfg) ?? {};

  // components: query > config > []
  let components: string[] =
    (typeof qs.components === 'string'
      ? qs.components.split(',').map((s) => s.trim()).filter(Boolean)
      : Array.isArray(baseCfg.components)
        ? baseCfg.components
        : []) ?? [];

  // Reels passés via query
  const videoReels = tryParseJSON<any[]>(qs.reels) ?? [];

  if (videoReels.length && !components.includes('videoReels')) {
    components = [...components, 'videoReels'];
  }

  // Template: query > config > shop.template > 'minimal'
  let requestedTemplate =
    (qs.template ||
      baseCfg.template ||
      (shop as any)?.template ||
      'minimal') + '';

  let template = requestedTemplate.toLowerCase();

  // Mapping Solena -> BirkBoston
  if ((shop?.slug === 'freshmode' || shop?.slug === 'solena-paris') &&
    (template === 'freshmode' || !qs.template)) {
    template = 'birkboston';
  }

  // Mode preview sans shop (ex: ticketmaster)
  let previewShop:
    | {
      id: string;
      slug?: string;
      name?: string;
      template?: string;
      theme_config?: any;
      settings?: { videoReels?: unknown };
    }
    | undefined;

  if (!shop && (template === 'ticketmaster' || slug === 'acces-concert')) {
    previewShop = {
      id: 'preview',
      name: 'TicketsMaster',
      slug,
      template: 'ticketmaster',
      theme_config: {
        template: 'ticketmaster',
        colors: { primary: '#1261E1', secondary: '#0E51BD' },
        components,
      },
      settings: videoReels.length ? { videoReels } : undefined,
    };
    template = 'ticketmaster';
  }

  // 🎨 Couleurs (PRIORITÉ À LA QUERY)
  const primary =
    qs.primary ??
    baseCfg.colors?.primary ??
    baseCfg.primaryColor ??
    '#000000';

  const secondary =
    qs.secondary ??
    baseCfg.colors?.secondary ??
    baseCfg.secondaryColor ??
    '#ffffff';

  const textColor =
    qs.textColor ??
    baseCfg.colors?.text ??
    baseCfg.textColor ??
    '#ffffff';

  const accentColor =
    qs.accentColor ??
    baseCfg.colors?.accent ??
    baseCfg.accentColor ??
    '#d4af37';

  // Si pas de shop et pas de mode preview → 404
  if (!shop && !previewShop) return notFound();

  // Theme config final (utilisé par les templates)
  const themeConfig = {
    template,
    colors: {
      primary: String(primary),
      secondary: String(secondary),
      text: String(textColor),
      accent: String(accentColor),
    },
    primaryColor: String(primary),
    secondaryColor: String(secondary),
    textColor: String(textColor),
    accentColor: String(accentColor),
    components,
  };

  // Shop final strictement typé
  const shopForPreview =
    previewShop
      ? previewShop
      : {
        id: String(shop!.id),
        slug: shop!.slug ?? undefined,
        name: shop!.name ?? undefined,
        template: shop!.template ?? undefined,
        theme_config: shop!.theme_config ?? undefined,
        settings: videoReels.length
          ? { videoReels }
          : Array.isArray((shop as any)?.settings?.videoReels)
            ? { videoReels: (shop as any).settings.videoReels }
            : undefined,
      };

  // 🛠️ INSERTION FORCÉE DES COULEURS PREVIEW DANS la config shop (override DB)
  if (shopForPreview.theme_config) {
    shopForPreview.theme_config.colors = {
      ...(shopForPreview.theme_config.colors || {}),
      primary,
      secondary,
      text: textColor,
      accent: accentColor,
    };
    shopForPreview.theme_config.primaryColor = primary;
    shopForPreview.theme_config.secondaryColor = secondary;
    shopForPreview.theme_config.textColor = textColor;
    shopForPreview.theme_config.accentColor = accentColor;
  } else {
    shopForPreview.theme_config = {
      colors: { primary, secondary, text: textColor, accent: accentColor },
      primaryColor: primary,
      secondaryColor: secondary,
      textColor: textColor,
      accentColor: accentColor,
    };
  }

  return (
    <NextIntlClientProvider messages={messages} locale={locale}>
      <div className="min-h-dvh bg-white">
        <ShopWithProductPreview
          templateSlug={themeConfig.template}
          themeConfig={themeConfig}
          locale={locale}
          shop={shopForPreview}
        />
      </div>
    </NextIntlClientProvider>
  );
}
