import { locales } from '@/i18n/config';

type PageProps = {
  params: { locale: string };
};

export default async function PrivacyPage(props: PageProps) {
  const { locale } = props.params;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Politique de confidentialité ({locale})</h1>  

      <div className="prose prose-neutral">
        <h2>1. Collecte des données</h2>
        <p>Nous collectons les données personnelles suivantes :</p>
        <ul>
          <li>Informations d'identification (nom, prénom, email)</li>
          <li>Données de connexion et d'utilisation</li>
          <li>Informations commerciales</li>
          <li>Données de paiement</li>
        </ul>

        <h2>2. Utilisation des données</h2>
        <p>Vos données sont utilisées pour :</p>
        <ul>
          <li>Gérer votre compte et vos commandes</li>
          <li>Améliorer nos services</li>
          <li>Personnaliser votre expérience</li>
          <li>Respecter nos obligations légales</li>
        </ul>

        <h2>3. Protection des données</h2>
        <p>Nous mettons en œuvre des mesures techniques et organisationnelles pour protéger vos données :</p>
        <ul>
          <li>Chiffrement des données sensibles</li>
          <li>Accès restreint aux données</li>
          <li>Surveillance des systèmes</li>
          <li>Formation du personnel</li>
        </ul>

        <h2>4. Partage des données</h2>
        <p>Vos données peuvent être partagées avec :</p>
        <ul>
          <li>Nos sous-traitants techniques</li>
          <li>Nos partenaires commerciaux</li>
          <li>Les autorités compétentes</li>
        </ul>

        <h2>5. Vos droits</h2>
        <p>Conformément au RGPD, vous disposez des droits suivants :</p>
        <ul>
          <li>Droit d'accès à vos données</li>
          <li>Droit de rectification</li>
          <li>Droit à l'effacement</li>
          <li>Droit à la portabilité</li>
          <li>Droit d'opposition</li>
        </ul>

        <h2>6. Cookies</h2>
        <p>Nous utilisons des cookies pour :</p>
        <ul>
          <li>Assurer le fonctionnement du site</li>
          <li>Analyser le trafic</li>
          <li>Personnaliser le contenu</li>
        </ul>

        <h2>7. Contact</h2>
        <p>
          Pour toute question concernant vos données personnelles, contactez notre DPO :<br />
          <strong>dpo@ecommerce-international.com</strong>
        </p>
      </div>
    </div>
  );
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}
