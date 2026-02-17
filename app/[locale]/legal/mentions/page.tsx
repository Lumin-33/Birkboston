import { getRequestConfig } from '@/i18n/request';

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}) {
  const { locale } = params;
  return {
    title: locale === 'fr' ? 'Mentions légales' : 'Legal Notice',
  };
}

export default async function MentionsPage({
  params,
}: {
  params: { locale: string };
}) {
  const { locale } = params;
  const { messages } = await getRequestConfig({ locale });

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">{messages.legal?.title ?? 'Mentions légales'}</h1>
      <div className="text-sm mb-8 text-gray-500">Dernière mise à jour : 1er septembre 2025</div>
      <div className="prose prose-neutral max-w-none">
        <h2>1. Éditeur du site</h2>
        <p>
          Le site <b>www.freshmode.fr</b> est édité par&nbsp;:
          <br /><br />
          <b>MEDIA24H</b><br />
          Nom commercial&nbsp;: Bestshowroom<br />
          Raison sociale&nbsp;: MEDIA24H<br />
          Numéro d’immatriculation&nbsp;: 488 199 910<br />
          Siège social&nbsp;: 6 rue Lavoisier, 91430 Igny, France<br />
          Email&nbsp;: <a href="mailto:contact@freshmode.fr">contact@freshmode.fr</a><br />
          Téléphone&nbsp;: <a href="tel:+33 1 89 71 51 92">+33 1 89 71 51 92</a><br /><br />
          Directeur de la publication : Julien Lefebvre
        </p>

        <h2>2. Hébergeur du site</h2>
        <p>
          Le site est hébergé par&nbsp;:<br /><br />
          <b>Vercel Inc.</b><br />
          340 S Lemon Ave #4133<br />
          Walnut, CA 91789, United States<br />
          Site web&nbsp;: <a href="https://vercel.com" target="_blank" rel="noopener noreferrer">vercel.com</a>
        </p>

        <h2>3. Propriété intellectuelle</h2>
        <p>
          Le contenu du site <b>www.freshmode.fr</b> est protégé par le droit d’auteur, le droit des marques et le droit de la propriété intellectuelle.
          <br /><br />
          Toute reproduction, représentation, modification, publication, transmission, dénaturation, totale ou partielle du site ou de son contenu, par quelque procédé que ce soit, et sur quelque support que ce soit, est interdite sans autorisation préalable de MEDIA24H et constitue une contrefaçon pouvant engager la responsabilité civile et pénale de son auteur.
        </p>

        <h2>4. Données personnelles</h2>
        <p>
          Les données personnelles collectées sur le site sont traitées conformément à la loi “Informatique et Libertés” du 6 janvier 1978, et au Règlement Général sur la Protection des Données (RGPD - UE 2016/679).
          <br /><br />
          Le responsable du traitement est MEDIA24H. Les données sont utilisées pour le traitement des commandes, la gestion de la relation client et la publication des avis. Pour plus d’informations, veuillez consulter notre <a href="/privacy-policy">politique de confidentialité</a>.
          <br /><br />
          Toute personne peut exercer ses droits d’accès, de rectification, de suppression, d’opposition, de portabilité et de limitation en adressant un email à : <a href="mailto:contact@freshmode.fr">contact@freshmode.fr</a>
        </p>

        <h2>5. Conditions d’utilisation</h2>
        <p>
          L’utilisation du site implique l’acceptation pleine et entière des <a href="/legal/terms">Conditions Générales de Vente et d’Utilisation (CGV)</a> consultables à tout moment.
        </p>

        <h2>6. Responsabilité</h2>
        <p>
          MEDIA24H décline toute responsabilité pour les dommages pouvant résulter de l’accès ou de l’utilisation du Site, y compris toute détérioration ou virus qui pourraient affecter votre équipement informatique.
        </p>

        <h2>7. Droit applicable et juridiction</h2>
        <p>
          Les présentes mentions légales sont régies par le droit français. En cas de litige, et à défaut d’accord amiable, compétence est attribuée aux juridictions compétentes françaises selon les règles de droit commun.
        </p>
      </div>
    </div>
  );
}