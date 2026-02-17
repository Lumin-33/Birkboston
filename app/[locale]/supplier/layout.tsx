export const dynamic = "force-dynamic";

import { locales } from "@/i18n/config";


export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default function SupplierOrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}