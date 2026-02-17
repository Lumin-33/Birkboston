'use client';

import BirkBostonFaQPage from "@/components/templates/BirkBoston/FaQPage";

export default function FaqClient({
  shop,
  locale,
}: {
  shop: any;
  locale: string;
}) {
  return (
    <BirkBostonFaQPage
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
