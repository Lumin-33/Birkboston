'use client';

import BirkBostonContactPage from "@/components/templates/BirkBoston/ContactPageSolena";

export default function AperturesClient({
  shop,
  locale,
}: {
  shop: any;
  locale: string;
}) {
  return (
    <BirkBostonContactPage
      locale={locale}
      shop={{
        slug: shop.slug,
        name: shop.name,
        settings: shop.settings,
      }}
      themeConfig={shop.theme_config}
    />
  );
}
