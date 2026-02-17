// app/[locale]/landing/products/page.tsx
"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LandingRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    const timeout = setTimeout(() => {
      router.replace("/fr/products");
    }, 1000); // délai d'1 seconde avant redirection

    return () => clearTimeout(timeout);
  }, [router]);

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-2xl font-bold mb-4">Chargement de la boutique...</h1>
      <p className="text-gray-600 text-sm">Merci de patienter, vous allez être redirigé vers nos meilleures offres 💼</p>
    </div>
  );
}
