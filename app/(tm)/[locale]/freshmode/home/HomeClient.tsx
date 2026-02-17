'use client';

import BirkBostonHomepage from "@/components/templates/BirkBoston/Homepage";

export default function HomeClient({
  shop,
  locale,
}: {
  shop: any;
  locale: string;
}) {
  return (
    <BirkBostonHomepage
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
