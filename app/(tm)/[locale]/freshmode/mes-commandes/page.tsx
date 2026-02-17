//app/(tm)/[locale]/freshmode/mes-commandes/page.tsx
import { getShopBySlug } from "@/lib/shops";
import { notFound } from "next/navigation";
import MyOrdersClient from "./MyOrdersClient";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export default async function Page({ params }: PageProps) {
  const { locale } = await params;

  const shop = await getShopBySlug("freshmode");
  if (!shop) return notFound();

  return <MyOrdersClient locale={locale} shop={shop} />;
}





