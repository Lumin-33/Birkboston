export default function BillingPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-8"
      style={{
        paddingTop: "11vh",         // Pour mobile/tablette, soft descend
        minHeight: "85vh",          // Assure d’être centré sur écran
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
      }}
    >
      <div style={{ minHeight: "6vh" }} /> {/* Décalage supplémentaire visible */}
      <h1 className="text-3xl sm:text-4xl font-extrabold mb-10 mt-12 text-center text-[#bfa46f] drop-shadow-lg tracking-tight">
        Conditions de facturation & Suivi de commande
      </h1>

      <section className="bg-white/90 rounded-3xl shadow-lg border border-[#f6e9d2] px-6 py-8 mb-10">
        <h2 className="text-xl font-bold mb-4 text-[#232526]">Facture & transparence</h2>
        <ul className="list-disc ml-6 text-lg space-y-2">
          <li>
            <b>Facture instantanée :</b> chaque commande génère automatiquement une facture nominative envoyée à l’adresse e-mail renseignée lors de l’achat.
          </li>
          <li>
            <b>Prix :</b> tous les prix affichés sont en euros TTC (toutes taxes comprises).
          </li>
          <li>
            <b>Archivage :</b> vos factures sont également disponibles sur simple demande à notre support.
          </li>
        </ul>
      </section>

      <section className="bg-white/90 rounded-3xl shadow-lg border border-[#f6e9d2] px-6 py-8 mb-10">
        <h2 className="text-xl font-bold mb-4 text-[#232526]">Modifier ou récupérer une facture</h2>
        <p className="text-lg">
          Vous pouvez demander un duplicata ou une correction de facture à tout moment.
          Notre support traite toutes les demandes sous 24h.
        </p>
        <div className="mt-4 flex justify-center">
          <a
            href="mailto:contact@freshmode.fr"
            className="inline-block px-6 py-3 rounded-2xl bg-gradient-to-r from-[#d4b483] to-[#bfa46f] text-black font-bold shadow hover:brightness-110 transition"
          >
            Contacter le support : contact@freshmode.fr
          </a>
        </div>
      </section>

      <section className="bg-white/85 rounded-3xl shadow border border-[#f6e9d2] px-6 py-8">
        <h2 className="text-xl font-bold mb-4 text-[#232526]">Suivi de votre commande</h2>
        <p className="text-lg">
          À tout moment, vous pouvez suivre l’avancement de votre commande et télécharger votre facture via le lien reçu par email après paiement.
        </p>
        <p className="text-base mt-2 text-[#bfa46f] font-semibold">
          En cas de question ou de besoin urgent, notre équipe reste disponible 7j/7.
        </p>
      </section>
      <div style={{ minHeight: "10vh" }} /> {/* Garde une marge en bas aussi */}
    </main>
  );
}
