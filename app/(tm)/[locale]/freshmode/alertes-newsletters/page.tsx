//app/(tm)/[locale]/freshmode/alertes-newsletters/page.tsx
import { getShopBySlug } from "@/lib/shops";
import AlertesClient from "./AlertesClient";

type Props = { params: Promise<{ locale: string }> };

export default async function Page({ params }: Props) {
  const { locale } = await params;

  const currentShop = await getShopBySlug("freshmode");
  if (!currentShop) {
    return (
      <main className="p-10 text-center">
        <h1 className="mb-4 text-2xl font-bold">Boutique introuvable.</h1>
      </main>
    );
  }

  return <AlertesClient locale={locale} shop={currentShop} />;
}
