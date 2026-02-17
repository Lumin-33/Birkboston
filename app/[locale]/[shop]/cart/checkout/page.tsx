// app/[locale]/[shop]/cart/checkout/page.tsx
import CheckoutClient from "./CheckoutClient";

type PageProps = {
  params: { locale: string; shop: string };
};

export default function Page({ params }: PageProps) {
  const { locale, shop } = params;
  return <CheckoutClient locale={locale} shop={shop} />;
}
