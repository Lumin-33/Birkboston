// app/(neutral)/[locale]/checkout/page.tsx
'use client';
import CustomerStepPageClient from '@/components/checkout/CustomerStepPageClient';

export default function Page({
  params,
}: { params: { locale: string } }) {
  const { locale } = params;
  // @ts-ignore - Allow rendering Client Component; Vercel TS may misinfer JSX types here
  return <CustomerStepPageClient locale={locale} />;
}
