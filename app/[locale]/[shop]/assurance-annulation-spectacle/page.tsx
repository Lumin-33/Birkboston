// app/[locale]/[shop]/faq/page.tsx
import { redirect } from "next/navigation";

type Props = { params: { locale: string; shop: string } };

export default async function Page({ params }: Props) {
  const { locale, shop } = params;

  // Sécurité : si on tombe ici pour TM (ne devrait pas arriver car (tm) est prioritaire)
  if (shop === "acces-concert") {
    redirect(`/${locale}/freshmode/assurance-annulation-spectacle`);
  }

  // Pour les autres shops, renvoyer vers la assurance-annulation-spectacle générique du shop
  // (adapte ici si tu as une page spécifique par shop)
  redirect(`/${locale}/assurance-annulation-spectacle`);
}
