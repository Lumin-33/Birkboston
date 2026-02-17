// app/(tm)/[locale]/freshmode/home/page.tsx
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

import { getShopBySlug } from "@/lib/shops";
import HomeClient from "./HomeClient";

type Params = { locale: string };

export default async function Page({ params }: { params: Promise<Params> }) {
  const { locale } = await params;

  const currentShop = await getShopBySlug("freshmode");
  if (!currentShop) {
    return (
      <main className="p-10 text-center">
        <h1 className="mb-4 text-2xl font-bold">Boutique introuvable.</h1>
      </main>
    );
  }

  return (
    <HomeClient
      locale={locale}
      shop={currentShop}
    />
  );
}
