// app/(tm)/[locale]/freshmode/cart/page.tsx
import { getShopBySlug } from "@/lib/shops";
import CartClient from "./CartClient";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  const currentShop = await getShopBySlug("freshmode");
  if (!currentShop) {
    return (
      <main className="p-10 text-center">
        <h1 className="mb-4 text-2xl font-bold">Boutique introuvable.</h1>
      </main>
    );
  }

  return <CartClient locale={locale} shop={currentShop} />;
}