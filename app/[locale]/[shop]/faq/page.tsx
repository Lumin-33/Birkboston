// app/[locale]/[shop]/faq/page.tsx
import { redirect } from "next/navigation";

type Props = { params: { locale: string; shop: string } };

export default async function Page({ params }: Props) {
  const { locale, shop } = params;

  // 🔒 Cas particulier : Ticketmaster a sa propre implémentation dans (tm)
  if (shop === "acces-concert") {
    redirect(`/${locale}/freshmode/faq`);
  }

  // ✅ Pour les autres shops, redirection vers la FAQ générique
  // Tu peux plus tard créer des FAQ spécifiques par shop si besoin
  redirect(`/${locale}/${shop}/home#faq`);
}
