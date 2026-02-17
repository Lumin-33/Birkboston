// app/(tm)/[locale]/layout.tsx
// Composant serveur (pas de "use client") pour éviter les décalages d'hydratation.

import type { ReactNode } from "react";
import CreditBanner from "@/components/tm/CreditBanner";
import { Providers } from "@/components/providers";
import frMessages from "@/messages/fr.json";
import enMessages from "@/messages/en.json";
import esMessages from "@/messages/es.json";
import deMessages from "@/messages/de.json";
import itMessages from "@/messages/it.json";
// app/layout.tsx (ou app/[locale]/layout.tsx si c’est le root chez toi)




// Typage des props
type LayoutProps = {
  children: ReactNode;
  params: { locale: string };
};

// Sélecteur des fichiers de traduction
function selectMessages(locale: string) {
  switch (locale.split("-")[0]) {
    case "en":
      return enMessages;
    case "es":
      return esMessages;
    case "de":
      return deMessages;
    case "it":
      return itMessages;
    default:
      return frMessages;
  }
}

export default function LocaleLayout({ children, params }: LayoutProps) {
  const locale = (params.locale || 'fr').split('-')[0];
  const hrefBase = `/${locale}/freshmode`;
  const messages = selectMessages(locale);

  return (
    <div className="min-h-screen flex flex-col bg-[--surface-alt]">
      <Providers locale={locale} messages={messages} timeZone="Europe/Paris">
        <CreditBanner />
        <main className="flex-1">{children}</main>
      </Providers>
    </div>
  );
}
