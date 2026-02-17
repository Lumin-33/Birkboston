// app/legacy/page.tsx

import FooterLumin from "@/components/FooterLumin";

export const metadata = {
  title: "Mentions légales – lumin33",
  description:
    "Mentions légales de lumin33, moteur SaaS e-commerce immatriculé à Paris. Toutes les informations légales, adresse du siège, RCS, et droits associés.",
};

export default function LegacySasu() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 bg-white">
      <img src="/images/logo-lumin.svg" alt="Lumin33" className="h-20 mb-8 drop-shadow-lg" />
      <h1 className="text-3xl font-bold mb-4 text-center">
        Mentions légales – lumin33
      </h1>
      <div className="max-w-2xl text-base mx-auto text-center">
        <b>Éditeur de la plateforme</b>
        <br />
        SASU lumin33<br />
        60 rue François 1er, 75008 Paris<br />
        Immatriculation RCS Paris&nbsp;: 989 001 888<br />
        <br />
        <b>Contact :</b>
        <br />
        <a href="mailto:contact@lumin33.fr" className="underline text-blue-700">contact@lumin33.fr</a>
        <br /><br />
        <b>Hébergement :</b>
        <br />
        Lumin33 utilise des serveurs sécurisés hébergés au sein de l’Union Européenne, garantissant conformité RGPD et sécurité maximale.
        <br /><br />
        <b>Objet :</b>
        <br />
        lumin33 est un moteur SaaS, solution technique et logicielle destinée aux professionnels souhaitant gérer leur propre boutique en ligne. Toute utilisation est soumise à l’acceptation des <a href="/terms" className="underline text-blue-700">conditions générales d’utilisation</a>.
        <br /><br />
        <b>Droits de propriété intellectuelle :</b>
        <br />
        L’ensemble des contenus, marques, logos, chartes graphiques et logiciels lumin33 sont protégés au titre de la propriété intellectuelle. Toute reproduction ou diffusion non autorisée est interdite.<br /><br />
        <b>Données personnelles :</b>
        <br />
        Pour en savoir plus sur la gestion de vos données, consultez notre <a href="/privacy" className="underline text-blue-700">politique de confidentialité</a>.
        <br /><br />
        <b>Responsabilité :</b>
        <br />
        L’éditeur n’est pas responsable des contenus publiés ou des activités réalisées par les boutiques partenaires opérant sur la plateforme lumin33.
        <br /><br />
        <i>Dernière mise à jour : juillet 2025</i>
      </div>
       <FooterLumin />
    </main>
  );
}
