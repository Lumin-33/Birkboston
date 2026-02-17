export default function FAQ2() {
  return (
          <section className="w-full max-w-2xl mx-auto mt-2 mb-8">
            <details className="mb-3 border-b">
              <summary className="cursor-pointer py-3 px-4 font-medium">Informations sur la livraison</summary>
              <div className="py-2 px-4 text-sm">
                La livraison est généralement assurée sous 8 jours ouvrés en France métropolitaine. Vous recevrez un suivi dès l’expédition de votre commande.
              </div>
            </details>
            <details className="mb-3 border-b">
              <summary className="cursor-pointer py-3 px-4 font-medium">14 jours pour changer d'avis</summary>
              <div className="py-2 px-4 text-sm">
                vous disposez de 14 jours pour nous retourner votre commande si elle ne vous convient pas, conformément à notre politique “Satisfait ou remboursé.
              </div>
            </details>
          </section>
  );
}