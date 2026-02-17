//app/(tm)/[locale]/freshmode/faq/page.tsx
import { getShopBySlug } from "@/lib/shops";
import FaqClient from "./FaqClient";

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

  return <FaqClient locale={locale} shop={currentShop} />;
}
