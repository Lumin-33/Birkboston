import FooterLumin from "@/components/FooterLumin";

export const metadata = {
  title: "Conditions générales d’utilisation – lumin33",
  description:
    "Conditions générales d’utilisation du moteur SaaS lumin33 : gestion, responsabilités et cadre légal pour les utilisateurs et boutiques partenaires.",
};

export default function TermsSasu() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 bg-white">
      <img src="/images/logo-lumin.svg" alt="Lumin33" className="h-20 mb-8" />
      <h1 className="text-3xl font-bold mb-4 text-center">
        Conditions Générales d’Utilisation – lumin33
      </h1>
      <div className="max-w-2xl text-base mx-auto text-center">
        <b>SASU lumin33</b>
        <br />
        60 rue François 1er, 75008 Paris
        <br />
        RCS Paris 989 001 888
        <br />
        <br />
        <b>Objet :</b> lumin33 est un moteur SaaS dédié à la création, gestion et maintenance de boutiques e-commerce, offrant à ses utilisateurs une suite complète de services numériques sécurisés.<br /><br />
        <b>Activités principales :</b> Développement de solutions pour la vente en ligne, gestion de catalogue et commandes, outils de pilotage et support technique associés.<br /><br />
        <b>Utilisation :</b> L’accès et l’utilisation de la plateforme lumin33 impliquent l’acceptation pleine et entière des présentes conditions générales.<br />
        L’utilisateur bénéficie d’une licence personnelle, non exclusive et non transférable d’utilisation des outils proposés.<br />
        Toute reproduction, diffusion ou commercialisation du service sans autorisation écrite préalable est interdite.<br /><br />
        <b>Responsabilité :</b> lumin33 intervient en tant que prestataire technique. Les boutiques utilisant la plateforme sont juridiquement et commercialement indépendantes. lumin33 ne saurait être tenu responsable des contenus, offres ou transactions opérés par les boutiques.<br /><br />
        <b>Droit applicable :</b> Les présentes conditions sont soumises au droit français.<br /><br />
        <i>Pour toute demande relative à ces conditions : contact@lumin33.fr</i>
      </div>
      <FooterLumin />
    </main>
  );
}
