export default function ShippingPolicyPage() {
  return (
    <main className="max-w-3xl mx-auto pt-24 md:pt-32 px-4 sm:px-8 pb-16">
      <h1 className="text-3xl font-bold mb-6">Politique d’expédition</h1>
      <p>
        Toutes les commandes sont expédiées depuis la France sous 48h ouvrées, hors week-end et jours fériés. La livraison est gratuite en France métropolitaine dès 100 € d’achats.
      </p>
      <p className="mt-4">
        Un numéro de suivi vous sera envoyé par email dès l’expédition de votre colis. Pour toute question, contactez-nous à{" "}
        <a href="mailto:contact@freshmode.fr" className="underline">contact@freshmode.fr</a>.
      </p>
    </main>
  );
}