//app/page.tsx
import FooterLumin from "@/components/FooterLumin";
import Image from "next/image";

export const metadata = {
  title: "Lumin33 – Moteur SaaS e-commerce nouvelle génération",
  description:
    "Lumin33 permet aux entrepreneurs de lancer et gérer des boutiques en ligne en quelques clics. Sécurité, rapidité, conformité RGPD, et support expert basé à Paris.",
};

export default function LandingLumin33() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 pb-20 bg-gradient-to-tr from-[#181823] via-[#25213d] to-[#222c3a] text-white">
      <div className="max-w-3xl mx-auto w-full text-center mt-24">
        <Image
          src="/images/logo-lumin.svg"
          alt="Lumin33"
          width={82}
          height={82}
          className="mx-auto mb-6 drop-shadow-lg"
        />
        <h1 className="text-4xl sm:text-5xl font-extrabold bg-gradient-to-r from-[#eeaeca] via-[#94bbe9] to-[#a9f1df] text-transparent bg-clip-text mb-4">
          lumin33
        </h1>
        <h2 className="text-xl sm:text-2xl font-medium mb-8 text-neutral-200">
          Moteur SaaS e-commerce nouvelle génération<br />
          <span className="text-sm text-[#8cd7f6]">Créé à Paris – hébergé en Europe</span>
        </h2>
        <p className="max-w-xl mx-auto text-base text-neutral-300 mb-10">
          Lumin33 permet à toute entreprise de créer, piloter et faire grandir ses propres boutiques en ligne, en toute autonomie et avec un niveau de sécurité, de performance et de conformité digne des plus grands.
          <br /><br />
          • Solution en marque blanche<br />
          • Paiements intégrés CB, PayPal, Mollie, Apple Pay<br />
          • Support technique réactif<br />
          • Architecture scalable & multi-boutique<br />
          • Données hébergées et protégées en France et UE<br />
        </p>
        {/* SECTION CTA ENRICHIE */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <a
            href="/demarrer"
            className="px-8 py-3 rounded-2xl bg-[#5ec8f8] text-[#242132] font-bold shadow-xl hover:bg-[#8cd7f6] transition"
          >
            Créer ma boutique
          </a>
          <a
            href="mailto:contact@lumin33.fr"
            className="px-8 py-3 rounded-2xl bg-[#fff] text-[#242132] font-bold shadow-xl hover:bg-[#e5e9f2] transition"
          >
            Demander une démo
          </a>
          <a
            href="/privacy"
            className="px-8 py-3 rounded-2xl border border-[#5ec8f8] text-[#8cd7f6] font-bold hover:bg-[#0e192e] transition"
          >
            Politique de confidentialité
          </a>
          <a
            href="/terms"
            className="px-8 py-3 rounded-2xl border border-[#a9f1df] text-[#a9f1df] font-bold hover:bg-[#0e192e] transition"
          >
            Conditions générales
          </a>
          <a
            href="/legacy"
            className="px-8 py-3 rounded-2xl border border-[#f3d6e3] text-[#f3d6e3] font-bold hover:bg-[#0e192e] transition"
          >
            Mentions légales
          </a>
        </div>
        <div className="mt-6 text-sm text-neutral-400">
          SASU lumin33 – 60 rue François 1er, 75008 Paris – RCS Paris 989 001 888
        </div>
      </div>
      <FooterLumin />
    </main>
  );
}
