// app/[locale]/[shop]/layout.tsx
import type { ReactNode } from "react";
import ShopTemplateRenderer from "@/components/templates/ShopTemplateRenderer";
import "@/app/globals.css";

export const dynamic = "force-dynamic";

type Params = { locale: string; shop: string };

export default function ShopLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Params;
}) {
  const { locale, shop } = params;

  // ⚠️ Plus de notFound pour acces-concert : on passe par le renderer
  return (
    <ShopTemplateRenderer
      locale={locale}
      shop={{ slug: shop }}     // le renderer détecte "acces-concert"
    >
      {children}
    </ShopTemplateRenderer>
  );
}
