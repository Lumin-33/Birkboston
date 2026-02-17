// app/[locale]/[shop]/search/page.tsx
import { notFound } from "next/navigation";
import SearchResultsClient from "@/app/(tm)/[locale]/freshmode/search/SearchResultsClient";

type PageProps = {
  params: { locale: string; shop: string };
  searchParams?: { q?: string | null; city?: string | null };
};

export const metadata = { title: "Résultats de recherche" };

export default async function Page({ params, searchParams }: PageProps) {
  const { locale, shop } = params;
  if (!locale || !shop) notFound();

  const q = (searchParams?.q || searchParams?.city || "").toString();
  return (
    <div className="min-h-screen bg-white">
      <SearchResultsClient locale={locale} shop={shop} initialQ={q} />
    </div>
  );
}
