import { Building2, Globe2, Mail, Phone } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <main className="max-w-3xl mx-auto py-16 px-4 sm:px-8">
      <h1 className="text-3xl sm:text-4xl font-extrabold mb-2 text-black tracking-tight">
        Mentions légales
      </h1>
      <div className="text-xs text-gray-500 mb-8">
        Dernière mise à jour : 1er septembre 2025
      </div>

      <div className="space-y-8">

        {/* Intro */}
        <div className="bg-white/90 border-l-4 border-black/70 shadow rounded-xl p-5">
          <p className="text-sm">
            Conformément aux dispositions des articles 6-III et 19 de la Loi n°2004-575 du 21 juin 2004 pour la confiance dans l’économie numérique (LCEN), il est porté à la connaissance des utilisateurs du site <b className="underline">www.freshmode.fr</b> les présentes mentions légales.
          </p>
        </div>

        {/* Éditeur du site */}
        <section>
          <h2 className="text-xl font-bold flex items-center gap-2 mb-2"><Building2 className="w-5 h-5" /> 1. Éditeur du site</h2>
          <div className="bg-black/90 text-white rounded-lg shadow p-5 mb-2">
            <ul className="space-y-1">
              <li><span className="font-semibold">MEDIA24H</span></li>
              <li>Nom commercial : <span className="font-semibold">BESTSHOWROOM</span></li>
              <li>Raison sociale : MEDIA24H</li>
              <li>Numéro d’immatriculation : 488 199 910</li>
              <li>Siège social : 6 rue Lavoisier, 91430 Igny, France</li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <a href="mailto:contact@freshmode.fr" className="underline underline-offset-2">contact@freshmode.fr</a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                <a href="tel:+33189703708" className="underline underline-offset-2">+33 1 89 70 37 08</a>
              </li>
            </ul>
            <div className="mt-3 text-xs text-gray-200">
              Directeur de la publication : Julien Lefebvre
            </div>
          </div>
        </section>

        {/* Hébergeur */}
        <section>
          <h2 className="text-xl font-bold flex items-center gap-2 mb-2"><Globe2 className="w-5 h-5" /> 2. Hébergeur du site</h2>
          <div className="bg-white/90 border border-gray-200 rounded-lg p-5">
            <ul className="space-y-1">
              <li><b>Vercel Inc.</b></li>
              <li>340 S Lemon Ave #4133</li>
              <li>Walnut, CA 91789, United States</li>
              <li>
                Site web : <a href="https://vercel.com" className="underline underline-offset-2" target="_blank" rel="noopener noreferrer">vercel.com</a>
              </li>
            </ul>
          </div>
        </section>

        {/* Propriété intellectuelle */}
        <section>
          <h2 className="text-xl font-bold mb-2">3. Propriété intellectuelle</h2>
          <div className="bg-gray-50 rounded-lg p-5">
            <p>
              Le contenu du site <b>www.freshmode.fr</b> est protégé par le droit d’auteur, le droit des marques et le droit de la propriété intellectuelle.
              <br /><br />
              Toute reproduction, représentation, modification, publication, transmission, dénaturation, totale ou partielle du site ou de son contenu, par quelque procédé que ce soit, et sur quelque support que ce soit, est interdite sans autorisation préalable de MEDIA24H et constitue une contrefaçon pouvant engager la responsabilité civile et pénale de son auteur.
            </p>
          </div>
        </section>

        {/* Données personnelles */}
        <section>
          <h2 className="text-xl font-bold mb-2">4. Données personnelles</h2>
          <div className="bg-gray-50 rounded-lg p-5">
            <p>
              Les données personnelles collectées sur le site sont traitées conformément à la loi “Informatique et Libertés” du 6 janvier 1978, et au Règlement Général sur la Protection des Données (RGPD - UE 2016/679).
              <br /><br />
              Le responsable du traitement est MEDIA24H. Les données sont utilisées pour le traitement des commandes, la gestion de la relation client et la publication des avis. Pour plus d’informations, veuillez consulter notre politique de confidentialité disponible sur le site.
              <br /><br />
              Toute personne peut exercer ses droits d’accès, de rectification, de suppression, d’opposition, de portabilité et de limitation en adressant un email à : <a href="mailto:contact@freshmode.fr" className="underline underline-offset-2">contact@freshmode.fr</a>
            </p>
          </div>
        </section>

        {/* Conditions d'utilisation */}
        <section>
          <h2 className="text-xl font-bold mb-2">5. Conditions d’utilisation</h2>
          <div className="bg-gray-50 rounded-lg p-5">
            <p>
              L’utilisation du site implique l’acceptation pleine et entière des Conditions Générales de Vente et d’Utilisation (CGV) consultables à tout moment à l’adresse suivante :
              <br />
              <a href="https://www.freshmode.fr/legal/terms" className="underline underline-offset-2">https://www.freshmode.fr/pages/cgv</a>
            </p>
          </div>
        </section>

        {/* Responsabilité */}
        <section>
          <h2 className="text-xl font-bold mb-2">6. Responsabilité</h2>
          <div className="bg-gray-50 rounded-lg p-5">
            <p>
              MEDIA24H décline toute responsabilité pour les dommages pouvant résulter de l’accès ou de l’utilisation du Site, y compris toute détérioration ou virus qui pourraient affecter votre équipement informatique.
            </p>
          </div>
        </section>

        {/* Droit applicable */}
        <section>
          <h2 className="text-xl font-bold mb-2">7. Droit applicable et juridiction</h2>
          <div className="bg-gray-50 rounded-lg p-5">
            <p>
              Les présentes mentions légales sont régies par le droit français. En cas de litige, et à défaut d’accord amiable, compétence est attribuée aux juridictions compétentes françaises selon les règles de droit commun.
            </p>
          </div>
        </section>

      </div>
    </main>
  );
}