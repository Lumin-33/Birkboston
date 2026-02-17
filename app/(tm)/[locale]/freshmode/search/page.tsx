//app/(tm)/[locale]/freshmode/search/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SearchResultsClient from "./SearchResultsClient";

export const metadata: Metadata = {
  title: "Résultats de recherche",
};

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string | null; city?: string | null }>;
};

export default async function Page({ params, searchParams }: PageProps) {
  const { locale } = await params;
  const sp = await searchParams;

  if (!locale) notFound();

  // Fallback SSR pour l’hydratation (client prendra la main ensuite)
  const initialQ = (sp.q || sp.city || "").toString();

  return (
    <div className="min-h-screen bg-white">
      <SearchResultsClient locale={locale} shop="acces-concert" initialQ={initialQ} />
    </div>
  );
}
