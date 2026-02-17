import React from "react";

type FAQProps = {
  className?: string;
};

export default function FAQ({ className = "" }: FAQProps) {
  return (
    <section
      className={`
        w-full max-w-2xl mx-auto mb-8
        rounded-2xl border border-[#f6e9d2] shadow-xl
        px-2 sm:px-0
        bg-white/95
        ${className}
      `}
      style={{
        color: "#111",
        boxShadow: "0 4px 32px 0 rgba(30,30,30,0.09)",
      }}
    >
      <details className="mb-3 border-b border-gray-200 group">
        <summary className="cursor-pointer py-3 px-4 font-semibold text-lg group-open:text-black transition-all" style={{ color: "#222" }}>
          Quels produits proposez-vous ?
        </summary>
        <div className="py-2 px-4 text-base" style={{ color: "#111" }}>
          Nous proposons une sélection exclusive de sacs de luxe, fabriqués avec un savoir-faire d’exception, en séries limitées, alliant qualité, raffinement et durabilité.
        </div>
      </details>
      <details className="mb-3 border-b border-gray-200 group">
        <summary className="cursor-pointer py-3 px-4 font-semibold text-lg group-open:text-black transition-all" style={{ color: "#222" }}>
          Quels sont les délais de livraison ?
        </summary>
        <div className="py-2 px-4 text-base" style={{ color: "#111" }}>
          La livraison est généralement assurée sous 8 jours ouvrés en France métropolitaine. Vous recevrez un suivi dès l’expédition de votre commande.
        </div>
      </details>
      <details className="mb-3 border-b border-gray-200 group">
        <summary className="cursor-pointer py-3 px-4 font-semibold text-lg group-open:text-black transition-all" style={{ color: "#222" }}>
          Puis-je retourner un produit ?
        </summary>
        <div className="py-2 px-4 text-base" style={{ color: "#111" }}>
          Oui, vous disposez de 14 jours pour nous retourner votre commande si elle ne vous convient pas, conformément à notre politique “Satisfait ou remboursé”.
        </div>
      </details>
      <details className="mb-3 border-b border-gray-200 group">
        <summary className="cursor-pointer py-3 px-4 font-semibold text-lg group-open:text-black transition-all" style={{ color: "#222" }}>
          Pourquoi le nom “BOUTIQUES PARTENAIRES / LUMIN33” apparaît-il sur mon relevé bancaire&nbsp;?
        </summary>
        <div className="py-2 px-4 text-base" style={{ color: "#111" }}>
          Pour sécuriser tous les paiements et simplifier la gestion de nos boutiques, nous utilisons la plateforme <b>LUMIN33</b> en tant qu’opérateur de paiement agréé. C’est pourquoi le libellé <b>“BOUTIQUES PARTENAIRES / LUMIN33”</b> s’affichera sur votre relevé bancaire, quelle que soit la boutique partenaire sur laquelle vous commandez.<br /><br />
          <span className="text-gray-500 text-sm">Ceci garantit la confidentialité de votre achat et une sécurité maximale à chaque étape du paiement.</span>
        </div>
      </details>

      <details className="mb-3 border-b border-gray-200 group">
        <summary className="cursor-pointer py-3 px-4 font-semibold text-lg group-open:text-black transition-all" style={{ color: "#222" }}>
          Comment contacter le service client ?
        </summary>
        <div className="py-2 px-4 text-base" style={{ color: "#111" }}>
          Vous pouvez nous écrire à <a href="mailto:contact@freshmode.fr" className="underline">contact@freshmode.fr</a> ou via le formulaire de contact disponible sur le site. Réponse sous 48h maximum.
        </div>
      </details>
    </section>
  );
}
