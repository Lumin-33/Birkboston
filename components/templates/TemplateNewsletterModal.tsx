//components/templates/TemplateNewsletterModal.tsx
'use client';

import ShopWelcomeModal from '@/components/ui/ShopWelcomeModal';
import { useShopConfig } from '@/hooks/use-shop-config';

export default function TemplateNewsletterModal({ shop }: { shop?: any }) {
  // on lit la config dynamique stockée en DB (via /api/shops/[id]/config)
  const { config } = useShopConfig(shop?.slug);

  const shopName = shop?.name ?? config?.shop?.name ?? 'Votre boutique';
  const cfg =
    config?.ui_config?.newsletterModal ?? {
      enabled: true,
      theme: 'blackOnWhite' as const,
      delayMs: 800,
      showAgainAfterDays: 14,
      headline: 'PROFITEZ DE 10 % DE RÉDUCTION',
      subcopy:
        "Inscrivez-vous pour recevoir une remise sur votre première commande et un accès exclusif à nos meilleures offres.",
      imageUrl: undefined,
    };

  if (!cfg?.enabled) return null;

  return (
    <ShopWelcomeModal
      shopName={shopName}
      theme={cfg.theme}
      delayMs={cfg.delayMs}
      showAgainAfterDays={cfg.showAgainAfterDays}
      headline={cfg.headline}
      subcopy={cfg.subcopy}
      imageUrl={cfg.imageUrl || undefined}
      // 👉 ancre : on centre la fenêtre au niveau du ProductShowcase
      anchorSelector="#product-showcase-anchor"
      onSubscribe={async (email) => {
        await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            shopId: shop?.id ?? config?.shop?.id,
            source: 'welcome_modal',
          }),
        });
      }}
    />
  );
}
