// app/[locale]/page.tsx
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { locales } from "@/i18n/config";

type PageProps = {
  params: { locale: string };
};

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export default async function LocaleHomePage(props: PageProps) {
  const { locale } = props.params;

  // On redirige direct vers /fr/home
  redirect(`/${locale}/home`);
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}
