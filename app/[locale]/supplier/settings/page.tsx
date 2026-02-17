import { locales } from "@/i18n/config";

type PageProps = {
  params: { locale: string };
};

export default async function SupplierSettingsPage({ params }: PageProps) {
  const { locale } = params;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">
        Paramètres fournisseur ({locale})
      </h1>
      {/* Ton contenu ici */}
    </div>
  );
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}
