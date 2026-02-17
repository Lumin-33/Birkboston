import { notFound } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";

interface Props {
  params: { shop: string; locale: string };
}

const SAAS_ADMIN_SLUG = "lumin33";

export default function ShopLogin({ params }: Props) {
  if (!params?.shop) return notFound();

  const isAdmin = params.shop === SAAS_ADMIN_SLUG;

  return (
    <LoginForm
      isAdmin={isAdmin}
      shopSlug={params.shop}
      title={isAdmin ? "Connexion Admin Lumin33" : `Connexion boutique ${params.shop}`}
      description={
        isAdmin
          ? "Accès réservé à l'administration centrale Lumin33"
          : "Connectez-vous à l'interface de gestion de la boutique"
      }
    />
  );
}
