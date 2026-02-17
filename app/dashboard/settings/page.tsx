//app/dashboard/settings/page.tsx
import { SettingsOverview } from "@/components/dashboard/settings-overview";

import { locales } from '@/i18n/config';

type PageProps = {
  params: Promise<{ locale: string }>;
};

export default async function SettingsPage(props: PageProps) {
  const params = await props.params;
  const { locale } = params;

  return (
    <div className="space-y-10">
      <SettingsOverview />
    </div>
  );
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}