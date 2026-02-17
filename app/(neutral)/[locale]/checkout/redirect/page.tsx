import CheckoutRedirectClient from '@/components/checkout/CheckoutRedirectClient';

export const dynamic = 'force-dynamic';

type Search = Record<string, string | string[] | undefined>;

export default function Page({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: Search;
}) {
  const { locale } = params;
  const raw = searchParams;
  const sp: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) sp[k] = Array.isArray(v) ? v[0] ?? '' : v ?? '';
  return <CheckoutRedirectClient locale={locale} sp={sp} />;
}
