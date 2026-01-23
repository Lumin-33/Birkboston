"use client";

import { useEffect, useState } from "react";


interface LegalMentionPageProps {
  params?: { locale: string };
  [key: string]: any;
}

export default function LegalMention({ params, ...props }: LegalMentionPageProps) {
  const [messages, setMessages] = useState<any>({ legal: { title: "Mentions légales" } });
  const locale = params?.locale || 'fr';

  // Si vous avez besoin de charger des messages i18n côté client
  useEffect(() => {
    // Ici vous pourriez charger vos messages de traduction si nécessaire
    // Pour l'instant, on utilise des valeurs par défaut
    const defaultMessages = {
      legal: {
        title: locale === 'fr' ? 'Mentions légales' : 'Legal Notice'
      }
    };
    setMessages(defaultMessages);
  }, [locale]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">{messages.legal?.title ?? 'Mentions légales'}</h1>
      <div className="text-sm mb-8 text-gray-500">
        {locale === 'fr' ? 'Dernière mise à jour : 1er septembre 2025' : 'Last updated: September 1st, 2025'}
      </div>
      <div className="prose prose-neutral max-w-none">
        <h2>{locale === 'fr' ? '1. Éditeur du site' : '1. Website Publisher'}</h2>
        <p>
          {locale === 'fr' ? (
            <>
              Le site <b>www.solena-paris.com</b> est édité par&nbsp;:
              <br /><br />
              <b>MEDIA24H</b><br />
              Nom commercial&nbsp;: solena-paris<br />
              Raison sociale&nbsp;: MEDIA24H<br />
              Numéro d'immatriculation&nbsp;: 488 199 910<br />
              Siège social&nbsp;: 6 rue Lavoisier, 91430 Igny, France<br />
              Email&nbsp;: <a href="mailto:contact@solena-paris.com">contact@solena-paris.com</a><br />
              Téléphone&nbsp;: <a href="tel:+33 1 89 71 51 92">+33 1 89 71 51 92</a><br /><br />
              Directeur de la publication : Julien Lefebvre
            </>
          ) : (
            <>
              The website <b>www.solena-paris.com</b> is published by:
              <br /><br />
              <b>MEDIA24H</b><br />
              Trade name: solena-paris<br />
              Company name: MEDIA24H<br />
              Registration number: 488 199 910<br />
              Headquarters: 6 rue Lavoisier, 91430 Igny, France<br />
              Email: <a href="mailto:contact@solena-paris.com">contact@solena-paris.com</a><br />
              Phone: <a href="tel:+33 1 89 71 51 92">+33 1 89 71 51 92</a><br /><br />
              Publication Director: Julien Lefebvre
            </>
          )}
        </p>

        <h2>{locale === 'fr' ? '2. Hébergeur du site' : '2. Website Host'}</h2>
        <p>
          {locale === 'fr' ? 'Le site est hébergé par' : 'The website is hosted by'}&nbsp;:<br /><br />
          <b>Vercel Inc.</b><br />
          340 S Lemon Ave #4133<br />
          Walnut, CA 91789, United States<br />
          Site web&nbsp;: <a href="https://vercel.com" target="_blank" rel="noopener noreferrer">vercel.com</a>
        </p>

        <h2>{locale === 'fr' ? '3. Propriété intellectuelle' : '3. Intellectual Property'}</h2>
        <p>
          {locale === 'fr' ? (
            <>
              Le contenu du site <b>www.solena-paris.com</b> est protégé par le droit d'auteur, le droit des marques et le droit de la propriété intellectuelle.
              <br /><br />
              Toute reproduction, représentation, modification, publication, transmission, dénaturation, totale ou partielle du site ou de son contenu, par quelque procédé que ce soit, et sur quelque support que ce soit, est interdite sans autorisation préalable de MEDIA24H et constitue une contrefaçon pouvant engager la responsabilité civile et pénale de son auteur.
            </>
          ) : (
            <>
              The content of the website <b>www.solena-paris.com</b> is protected by copyright, trademark law, and intellectual property rights.
              <br /><br />
              Any reproduction, representation, modification, publication, transmission, alteration, total or partial, of the site or its content, by any process whatsoever, and on any medium whatsoever, is prohibited without prior authorization from MEDIA24H and constitutes counterfeiting that may engage the civil and criminal liability of its author.
            </>
          )}
        </p>

        <h2>{locale === 'fr' ? '4. Données personnelles' : '4. Personal Data'}</h2>
        <p>
          {locale === 'fr' ? (
            <>
              Les données personnelles collectées sur le site sont traitées conformément à la loi "Informatique et Libertés" du 6 janvier 1978, et au Règlement Général sur la Protection des Données (RGPD - UE 2016/679).
              <br /><br />
              Le responsable du traitement est MEDIA24H. Les données sont utilisées pour le traitement des commandes, la gestion de la relation client et la publication des avis. Pour plus d'informations, veuillez consulter notre <a href="/privacy-policy">politique de confidentialité</a>.
              <br /><br />
              Toute personne peut exercer ses droits d'accès, de rectification, de suppression, d'opposition, de portabilité et de limitation en adressant un email à : <a href="mailto:contact@solena-paris.com">contact@solena-paris.com</a>
            </>
          ) : (
            <>
              Personal data collected on the site is processed in accordance with the "Data Protection Act" of January 6, 1978, and the General Data Protection Regulation (GDPR - EU 2016/679).
              <br /><br />
              The data controller is MEDIA24H. The data is used for order processing, customer relationship management, and review publication. For more information, please consult our <a href="/privacy-policy">privacy policy</a>.
              <br /><br />
              Any person may exercise their rights of access, rectification, deletion, opposition, portability, and limitation by sending an email to: <a href="mailto:contact@solena-paris.com">contact@solena-paris.com</a>
            </>
          )}
        </p>

        <h2>{locale === 'fr' ? '5. Conditions d\'utilisation' : '5. Terms of Use'}</h2>
        <p>
          {locale === 'fr' ? (
            <>
              L'utilisation du site implique l'acceptation pleine et entière des <a href="/legal/terms">Conditions Générales de Vente et d'Utilisation (CGV)</a> consultables à tout moment.
            </>
          ) : (
            <>
              Use of the site implies full acceptance of the <a href="/legal/terms">General Terms and Conditions of Sale and Use</a> available at any time.
            </>
          )}
        </p>

        <h2>{locale === 'fr' ? '6. Responsabilité' : '6. Liability'}</h2>
        <p>
          {locale === 'fr' ? (
            'MEDIA24H décline toute responsabilité pour les dommages pouvant résulter de l\'accès ou de l\'utilisation du Site, y compris toute détérioration ou virus qui pourraient affecter votre équipement informatique.'
          ) : (
            'MEDIA24H disclaims all responsibility for damages that may result from accessing or using the Site, including any deterioration or viruses that could affect your computer equipment.'
          )}
        </p>

        <h2>{locale === 'fr' ? '7. Droit applicable et juridiction' : '7. Applicable Law and Jurisdiction'}</h2>
        <p>
          {locale === 'fr' ? (
            'Les présentes mentions légales sont régies par le droit français. En cas de litige, et à défaut d\'accord amiable, compétence est attribuée aux juridictions compétentes françaises selon les règles de droit commun.'
          ) : (
            'These legal notices are governed by French law. In case of dispute, and failing an amicable agreement, jurisdiction is attributed to the competent French courts according to common law rules.'
          )}
        </p>
      </div>
    </div>
  );
}