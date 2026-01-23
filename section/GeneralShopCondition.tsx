import { locales } from '@/i18n/config';

const toc = [
    "ARTICLE 1 - DÉFINITION",
    "ARTICLE 2 - OBJET ET DOMAINE D’APPLICATION DES CGV",
    "ARTICLE 3 - VERSION EN VIGUEUR DES CGV",
    "ARTICLE 4 - CONDITIONS D’UTILISATION DU SITE",
    "ARTICLE 5 - DESCRIPTION DES PRODUITS",
    "ARTICLE 6 - RÉALISATION DES COMMANDES",
    "ARTICLE 7 - PRIX",
    "ARTICLE 7 bis - ENCAISSEMENT & OPÉRATEUR DE PAIEMENT",
    "ARTICLE 8 - LIVRAISON DES PRODUITS COMMANDÉS",
    "ARTICLE 9 - RÉCEPTION DES PRODUITS PAR LE CLIENT",
    "ARTICLE 10 - DROIT DE RÉTRACTATION",
    "ARTICLE 11 - PUBLICATION DES AVIS",
    "ARTICLE 12 - GARANTIE",
    "ARTICLE 13 - LIMITATION DE RESPONSABILITÉ",
    "ARTICLE 14 - PROTECTION DES DONNÉES PERSONNELLES",
    "ARTICLE 15 - PROPRIÉTÉ INTELLECTUELLE",
    "ARTICLE 16 - LIENS DE TIERS",
    "ARTICLE 17 - LOI APPLICABLE",
    "ARTICLE 18 - LITIGES",
    "ARTICLE 19 - COORDONNÉES",
];

export default  function TermsShop() {
    return (
        <main className="max-w-3xl mx-auto py-10 px-3 sm:px-8">
            <h1 className="text-3xl sm:text-4xl font-extrabold mb-1 text-black tracking-tight">
                Conditions Générales de Vente et d’Utilisation (CGV)
            </h1>
            <div className="text-xs text-gray-500 mb-4">
                Dernière mise à jour : 29 juillet 2025
            </div>
            <nav className="mb-10 bg-neutral-100 border border-neutral-200 rounded-xl p-4 shadow-sm">
                <div className="font-semibold text-black mb-2">Table des matières</div>
                <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-black/80">
                    {toc.map((title, i) => (
                        <li key={title} className="whitespace-nowrap">
                            <span className="font-mono font-bold text-black/60">{i + 1 < 10 ? `0${i + 1}` : i + 1}</span>
                            <span className="ml-2">{title.replace(/^ARTICLE \d+ - /, "")}</span>
                        </li>
                    ))}
                </ul>
            </nav>
            <div className="prose prose-neutral max-w-none text-black">

                <p>
                    Les présentes Conditions Générales de Vente et d’Utilisation (désignées ci-après « CGV ») régissent les relations entre d’une part solena-paris, ayant pour numéro d’immatriculation 488199910, ayant son siège à 6 RUE LAVOISIER, 91430 IGNY, dont le nom commercial est solena-paris (ci-après « solena-paris »), et d’autre part toute personne physique agissant à titre non professionnel ayant effectué une visite et/ou un achat sur le site www.solena-paris.com (le « Site »), ci-dessous dénommée « l’Utilisateur ».
                </p>
                <p>
                    Le Site utilise une solution SaaS opérée par Sogecommerce pour le compte de solena-paris et de ses boutiques partenaires.
                </p>
                <p>
                    À titre liminaire, il convient de définir les termes utilisés par les présentes CGV.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 1 - DÉFINITION</h2>
                <ul>
                    <li><b>Client :</b> tout utilisateur du Site qui dispose d’un compte client sur le Site et/ou qui réalise un achat d’un Produit par l’intermédiaire du Site. Chaque Client est un Utilisateur du Site.</li>
                    <li><b>Commande :</b> process qui consiste pour le Client à choisir les Produits qu’il souhaite acheter. Cette Commande est finalisée lorsque le Client a choisi les produits qu’il souhaite se faire livrer ainsi que les options de livraison et lorsqu’il a finalisé le paiement de ces produits.</li>
                    <li><b>Produit :</b> désigne tout produit qui peut être visionné ou acheté sur le Site par un Utilisateur. Il peut s’agir d’un produit présent sur le Site et non encore acheté par l’Utilisateur, ou bien d’un produit présent (ou non) sur le Site et acheté par l’Utilisateur.</li>
                    <li><b>Utilisateur :</b> toute personne physique qui accède au Site, indépendamment du fait qu’elle soit Client ou non.</li>
                </ul>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 2 - OBJET ET DOMAINE D’APPLICATION DES CGV</h2>
                <p>
                    Les présentes CGV sont accessibles à tout moment sur le Site. Elles ont pour objet de définir les conditions de Commande, de paiement, de livraison et de gestion des éventuels retours des Produits commandés par les Clients ainsi que les conditions dans lesquelles les Utilisateurs peuvent accéder ou utiliser le Site.<br />
                    Ces CGV sont systématiquement communiquées à tout Client préalablement à la passation de Commande et prévaudront, le cas échéant, sur toute autre version ou tout autre document contradictoire.<br />
                    Le Client déclare avoir pris connaissance des présentes CGV et les avoir acceptées avant la passation de sa Commande. La validation de la Commande par le Client vaut acceptation sans restriction ni réserve des présentes CGV.<br />
                    Lorsqu’il visite l’une quelconque des parties de ce Site sans réaliser de commande, chaque Utilisateur s’engage, sans restriction ni réserve, à respecter les présentes CGV.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 3 - VERSION EN VIGUEUR DES CGV</h2>
                <p>
                    Les CGV peuvent faire l'objet de modifications ultérieures afin de prendre en compte toute injonction ou recommandation administrative, ainsi que toute évolution légale, jurisprudentielle, et/ou technique.<br />
                    Dans tous les cas la version des CGV applicable à l'achat du Client est celle en vigueur sur le Site à la date de passation de la commande. La nouvelle version des CGV seront opposables aux Utilisateurs du Site et aux Clients à compter de leur mise en ligne et ne peuvent s'appliquer aux transactions conclues antérieurement.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 4 - CONDITIONS D’UTILISATION DU SITE</h2>
                <p>
                    Le Site est hébergé sur Shopify Inc, fournisseur de la plateforme numérique d’e-commerce qui permet à solena-paris la présentation et la vente de ses Produits et services.<br />
                    En acceptant ces CGV, l’Utilisateur déclare avoir la capacité requise pour contracter et acquérir les Produits proposés sur le Site.<br />
                    solena-paris n'a pas vocation à vendre les Produits sur le Site à des professionnels, mais uniquement à des consommateurs ou à des non professionnels, pour leurs besoins personnels. solena-paris pourra réduire ou refuser les commandes d'un même Produit (ou de plusieurs Produits) passées, notamment en quantités importantes,  avec la même carte de crédit et/ou utilisant la même adresse de facturation et/ou d’expédition.<br />
                    L’Utilisateur s’engage à ne pas utiliser les Produits ou services de ce Site à toute fin illégale ou non autorisée.<br />
                    L’Utilisateur s’engage à ne pas mettre en péril le bon fonctionnement du Site par l’utilisation de moyens informatiques tels que les vers, les virus ou tout autre code ou procédé informatique de nature préjudiciable pour le Site.<br />
                    Le service du Site, son fonctionnement ainsi que toute partie ou tout contenu du service du Site, peuvent être interrompus à tout moment par solena-paris, et ce sans préavis ou toute autre information préalable de l’Utilisateur. solena-paris n’est pas responsable de toute suspension ou interruption du service, d’une partie du service du Site ou du fonctionnement de celui-ci.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 5 - DESCRIPTION DES PRODUITS</h2>
                <p>
                    Les Produits proposés à la vente sont ceux présentés sur le Site de solena-paris.<br />
                    Les caractéristiques principales des Produits, regroupant l'ensemble des informations substantielles requises par la réglementation applicable et notamment les spécifications, illustrations et indications de dimensions ou de capacité des Produits, sont présentées sur le Site dans la partie description.<br />
                    Le Client est tenu de se reporter au descriptif de chaque Produit afin d'en connaître les propriétés, les particularités essentielles avant toute passation de Commande. Le choix et l'achat d'un Produit sont de la seule responsabilité du Client.<br />
                    L’Utilisateur déclare être informé que des photographies des Produits sont présentes sur le Site, et qu’elles permettent un affichage aussi clair que possible de l’apparence des Produits.<br />
                    L’Utilisateur reconnaît cependant que solena-paris ne peut assurer que les Produits tels qu’ils seront affichés sur le terminal de l’Utilisateur et tels qu’ils seront reçus seront exactement identiques aux photographies, en raison notamment des contraintes techniques de mise à disposition des photographies sur le Site.<br />
                    Les offres de Produits s'entendent dans la limite des stocks disponibles, tels que précisés lors de la passation de la Commande.<br />
                    Pour tous les Produits expédiés hors Union européenne et DOM-TOM, le prix sera calculé hors taxes sur la facture. Des droits de douane ou autres taxes locales ou droits d'importation ou taxes d'état sont susceptibles d'être exigibles. Ils seront à la charge et relèvent de la seule responsabilité du Client.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 6 - RÉALISATION DES COMMANDES</h2>
                <p>
                    <b>Passation de la Commande</b><br />
                    Toute Commande s’effectue uniquement à partir du Site selon les modalités ci-après.<br />
                    Pour passer sa Commande, il appartient au Client de :<br />
                </p>
                <ul>
                    <li>Sélectionner sur le Site les Produits qu'il désire commander et les ajouter à son panier. La passation de la Commande s’effectue sans qu’il soit nécessaire de créer un compte personnel sur le Site ;</li>
                    <li>Renseigner ses coordonnées et l’adresse de livraison ;</li>
                    <li>Choisir le mode de livraison.</li>
                </ul>
                <p>
                    Le Client a la possibilité de vérifier le détail de sa Commande, son prix total et de corriger d'éventuelles erreurs avant de confirmer sa Commande. Le Client s’engage à fournir des informations relatives à ses coordonnées qui sont à jour, complètes, exactes et exhaustives.<br />
                    L'enregistrement d'une Commande sur le Site est réalisé lorsque le Client valide sa Commande via le bouton prévu à cet effet. Cette validation implique l'acceptation de l'intégralité des présentes CGV.<br />
                    <b>Confirmation de la Commande</b><br />
                    La Commande n'est définitive qu'après l'envoi au Client, par courrier électronique à l’adresse email indiquée par celui-ci lors de la passation de sa Commande, de la confirmation de l'acceptation de la commande par solena-paris sans délai et après encaissement de l'intégralité du prix par celui-ci.<br />
                    Toute Commande passée sur le Site, validée par le Client et confirmée par solena-paris, dans les conditions et selon les modalités ci-dessus décrites, constitue la formation d'un contrat conclu à distance entre le Client et solena-paris.<br />
                    Le Client pourra suivre l'évolution de sa Commande sur le Site par le moyen du numéro de suivi indiqué par solena-paris dans l’email de confirmation de sa Commande.<br />
                    <b>Modification et annulation de la Commande par le Client</b><br />
                    Une fois confirmée et acceptée par solena-paris dans les conditions décrites ci-dessus et en cours d’envoi, la Commande n'est pas modifiable par le Client et ne peut être annulée par celui-ci, hors l'exercice du droit de rétractation ou cas de force majeure.<br />
                    <b>Modification et annulation de la commande par solena-paris</b><br />
                    solena-paris se réserve le droit d'annuler ou de refuser toute commande d'un Client avec lequel il existerait un litige relatif au paiement d'une commande antérieure.<br />
                    En cas de modification ou d’annulation d’une Commande par solena-paris, celui-ci avertit le Client, sans délai, en le notifiant/contactant par les différents moyens suivants :<br />
                </p>
                <ul>
                    <li>Par courrier électronique à l’adresse email indiquée par le Client lors de la passation de sa commande ;</li>
                    <li>Par téléphone au numéro de téléphone fourni par le Client lors de la passation de sa commande.</li>
                </ul>
                <p>
                    En cas d’annulation de la Commande par solena-paris, le Client sera remboursé dans un délai de 14 jours à compter de la notification au Client de l’annulation de la Commande.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 7 - PRIX</h2>
                <p>
                    <b>Montants appliqués</b><br />
                    Les prix des Produits appliqués au Client correspondent à ceux qui sont affichés sur le Site au moment de sa Commande. Les prix sont exprimés en Euros, toutes taxes comprises (TTC) et tiennent compte des taxes applicables au jour de la Commande.<br />
                    Ils tiennent également compte d'éventuelles réductions qui seraient consenties par solena-paris et indiquées sur le Site. Toute annonce de réduction de prix indiquera le prix pratiqué par solena-paris avant l'application de la réduction de prix.<br />
                    Les tarifs ne comprennent pas les frais de traitement, les frais d'expédition, de transport et de livraison, qui sont facturés en supplément, dans les conditions indiquées sur le Site et calculés préalablement à la passation de la Commande.<br />
                    L’Utilisateur reconnaît et accepte que le prix des Produits peut être modifié sans préavis. En particulier, ces modifications peuvent avoir lieu en raison des variations des prix des matières premières, des frais logistiques ou toute autre raison.
                </p>
                <b>Frais de livraison</b>
                <p>
                    Les frais de livraison sont précisés toutes taxes comprises sur le Site et sont indiqués au Client lors de la passation de la Commande. Ils sont mis à la charge exclusive du Client. Le Client est informé que les frais de livraison dépendent du territoire de l’adresse de livraison du Produit. Ils ne comprennent pas les éventuels droits de douane ou autres taxes locales ou droits d'importation ou taxes d'état susceptibles d'être exigés qui seront également à la charge du Client.
                </p>
                <b>Modalités de paiement</b>
                <p>
                    Les Commandes passées sur le Site sont des commandes avec obligation de paiement.<br />
                    Le prix est payable comptant, en totalité au jour de la passation de la Commande par le Client, par voie de paiement sécurisé, selon les modalités suivantes :
                </p>
                <ul>
                    <li>Par Paypal ;</li>
                    <li>Par Apple Pay ;</li>
                    <li>Par cartes bancaires : Carte Bancaire, Visa, MasterCard, American Express.</li>
                </ul>
                <p>
                    Le paiement par carte bancaire est irrévocable, sauf en cas d'utilisation frauduleuse de la carte. Dans ce cas, le Client peut demander l'annulation du paiement et la restitution des sommes correspondantes.<br />
                    solena-paris ne sera pas tenu de procéder à la délivrance des Produits commandés par le Client si celui-ci ne lui en paye pas le prix en totalité dans les conditions et ci-dessus indiquées.<br />
                    Les paiements effectués par le Client ne seront considérés comme définitifs qu'après encaissement effectif des sommes dues, par solena-paris.<br />
                    En outre, solena-paris pourra, en cas de non-respect des conditions de paiement figurant ci-dessus, de suspendre ou d'annuler la livraison des Commandes en cours effectuées par le Client. solena-paris pourra également refuser toute commande ou livraison en cas de refus d’autorisation de paiement par carte bancaire des organismes bancaires, en cas de non-paiement ou de paiement partiel.<br />
                    Sauf preuve contraire, les données enregistrées dans le système informatique de Shopify pour solena-paris constituent la preuve de l'ensemble des transactions conclues avec le Client.
                </p>
                {/* -------------- AJOUT NOUVEL ARTICLE 7 BIS ----------------- */}
                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 7 bis - ENCAISSEMENT & OPÉRATEUR DE PAIEMENT</h2>
                <p>
                    Afin d’assurer la sécurité des paiements et la gestion multi-boutique, le règlement des achats effectués sur le Site est traité par la plateforme sécurisée <b>Sogecommerce</b>, opérateur de paiement pour solena-paris et ses boutiques partenaires.<br />
                    Ainsi, il est possible que le libellé figurant sur le relevé bancaire du Client soit <b>“BOUTIQUES PARTENAIRES / Sogecommerce”</b> ou un libellé similaire.<br />
                    Cette mention garantit la traçabilité et la sécurité de chaque transaction. Pour toute question, le Client peut contacter le service client via les coordonnées indiquées à l’article 19.
                </p>

                {/* ---------- Paiement en plusieurs fois ---------- */}
                <p>
                    Le Site propose, sous conditions d’éligibilité, une facilité de paiement en plusieurs fois sans frais. Cette option est clairement affichée au moment du passage de commande et disponible via les partenaires de paiement du Site. En cas d’acceptation, le Client s’engage à honorer l’ensemble des échéances prévues.
                </p>


                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 8 - LIVRAISON DES PRODUITS COMMANDÉS</h2>
                <p>
                    <b>Livraison des Produits</b><br />
                    Les Produits sont livrés à l’adresse renseignée par le Client au moment de la Commande.<br />
                    Les délais de livraisons sont indiqués sur le Site et précisés au moment de la Commande, ils comprennent les délais d’expédition, de traitement et d’acheminement de la Commande. Ils peuvent varier en fonction du mode de livraison et du territoire choisi. En tout état de cause, les Produits sont délivrés dans un délai de 2 à 10 jours ouvrés à compter de la Commande à l'adresse indiquée par le Client lors de sa Commande sur le Site. En cas de retard de livraison consécutif à un retard du transporteur, le Client en sera informé dans les meilleurs délais.<br />
                    Sauf cas particulier ou indisponibilité d'un ou plusieurs Produits, les Produits commandés seront délivrés en une seule fois.<br />
                    Le Client est informé qu’en cas de rupture de stock momentanée, générée par une forte demande, ou en cas de retard
                    Le Client est informé qu’en cas de rupture de stock momentanée, générée par une forte demande, ou en cas de retard d’expédition, les délais de livraison peuvent être augmentés.

                    <b>Défaut de livraison</b><br />
                    En cas de défaut de livraison, le Client reconnaît et accepte expressément qu’il est tenu d’apporter les éventuelles preuves de l’absence de livraison. Il s’engage à les fournir dans les plus brefs délais à solena-paris afin que solena-paris puisse, à sa propre discrétion et en appréciation des éléments de preuve fournis par le Client, décider d’un renvoi de Produits identiques à ceux commandés au Client, et ce sans aucun frais supplémentaire à la charge du Client.<br />
                    En outre, si les Produits commandés n'ont pas été délivrés dans un délai de livraison mentionné au moment de la Commande, le Client pourra demander à solena-paris l’annulation de sa Commande, après l’avoir mis en demeure de s’exécuter dans un délai supplémentaire raisonnable non respecté par solena-paris.<br />
                    En cas d’annulation, la totalité des sommes versées par le Client lui seront alors restituées au plus tard dans les quatorze (14) jours à compter de la demande d’annulation de sa Commande.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 9 - RÉCEPTION DES PRODUITS PAR LE CLIENT</h2>
                <p>
                    Le Client est tenu de vérifier dès réception, l'état de l'emballage et la conformité des Produits délivrés.<br />
                    Le transfert de risque de perte et de détérioration s'y rapportant, ne sera réalisé qu'au moment où le Client prendra physiquement possession des Produits.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 10 - DROIT DE RÉTRACTATION</h2>
                <p>
                    Conformément aux dispositions légales en vigueur, le Client dispose d'un délai de quatorze (14) jours à compter de la réception des Produits pour exercer son droit de rétractation auprès de solena-paris, sans avoir à justifier de motifs ni à payer de pénalité, à fin d'échange ou de remboursement.<br />
                    Les retours des Produits sont à effectuer dans leur état d'origine et complets (emballage, accessoires, notice...) permettant leur remise sur le marché à l'état neuf, accompagnés du justificatif d'achat et du bon de retour. Les retours sont à effectuer dans un délai de 14 jours à compter de la notification à solena-paris de la décision de rétractation du Client.<br />
                    Les Produits endommagés, salis ou incomplets ne sont pas repris. Pour des raisons d’hygiène ou de protection de la santé et en application de l’article L.221-28 du code de la consommation, le droit de rétractation du Client est exclu pour les Produits qui ont été descellés.<br />
                    Le Client exerce son droit de rétractation auprès de solena-paris en adressant une demande claire et non ambiguë de se rétracter avec le numéro de commande par email à l’adresse suivante : <a href="mailto:contact@solena-paris.com" className="underline">contact@solena-paris.com</a>. Un accusé de réception sera immédiatement communiqué au Client.<br />
                    En cas d'exercice du droit de rétractation dans le délai susvisé, seuls le prix du ou des Produits achetés et les frais de livraison sont remboursés, les frais de retour restent à la charge du Client.<br />
                    Le remboursement sera effectué dans un délai de 14 jours à compter de la réception du ou des Produits retournés par le Client à solena-paris.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 11 - PUBLICATION DES AVIS</h2>
                <p>
                    solena-paris propose aux Clients la possibilité de publier des avis ou commentaires sur leurs achats.<br />
                    L’objectif est de fournir aux Utilisateurs des retours d’expérience sur l’utilisation des Produits de solena-paris.
                </p>
                <b>Conditions de dépôts d’avis</b>
                <ul>
                    <li>Le Client s’engage à ne pas déposer des avis diffamatoires, injurieux, obscènes, offensants, violents ou incitant à la violence, politique, raciste ou xénophobe et de manière générale contraire aux lois et règlements en vigueur, aux droits des personnes ou aux bonnes mœurs ;</li>
                    <li>Portant atteinte à la vie privée de tiers ;</li>
                    <li>Portant atteinte au droit d'auteur ou à tous droits de tiers.</li>
                </ul>
                <p>
                    Aucune contrepartie n'est fournie par solena-paris en échange d'un dépôt d'avis.<br />
                    Les avis sont déposés soit spontanément par l’Utilisateur, soit à l’issue d’un relevé d’achats vérifiés.<br />
                    Dans tous les cas les avis font l’objet d’une modération.
                </p>
                <b>Classement des avis</b>
                <p>
                    Par défaut, les avis sont classés dans l'ordre chronologique, du plus récent au plus ancien. L’Utilisateur peut modifier les règles d’affichage selon les critères de tri proposés sur le Site.
                </p>
                <b>Délais de publication et de conservation</b>
                <p>
                    Un délai de 8 jours maximum est à prévoir entre le dépôt de l’avis et sa publication.<br />
                    L’avis reste en ligne pendant un délai maximum de 3 ans à compter de son dépôt. Ils sont ensuite supprimés ou anonymisés.
                </p>
                <b>Modération</b>
                <p>
                    Les avis sont soumis à une modération de solena-paris qui dispose de la faculté de ne pas publier ou de supprimer des commentaires incluant des données personnelles ou non conformes.<br />
                    solena-paris peut refuser de publier un avis dans de nombreux cas, par exemple : note incohérente, avis hors sujet, informations personnelles, avis destiné à porter une réclamation, etc.
                </p>
                <b>Autorisation d'exploitation</b>
                <p>
                    L’auteur de l’avis autorise, à titre gratuit, l'utilisation des commentaires et photos dont il est l'auteur par solena-paris pour une exploitation en relation avec la commercialisation et la promotion du produit sur lequel il porte.<br />
                    À cette fin, l’auteur de l’avis concède à solena-paris les droits d'exploitation suivants : reproduction, représentation, diffusion, adaptation et dérivés.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 12 - GARANTIE</h2>
                <p>
                    Conformément à ses obligations légales, solena-paris répond des défauts de conformité apparaissant sur votre produit dans un délai de 2 ans à compter de sa livraison.
                    <br /><br />
                    Le Client dispose d’un délai de deux ans à compter de la délivrance du bien pour obtenir la mise en œuvre de la garantie légale de conformité en cas d’apparition d’un défaut de conformité.<br />
                    Durant ce délai, le Client n’est tenu d’établir que l’existence du défaut de conformité et non la date d’apparition de celui-ci. Lorsque le contrat de vente du bien prévoit la fourniture d’un contenu numérique ou d’un service numérique de manière continue pendant une durée supérieure à deux ans, la garantie légale est applicable à ce contenu numérique ou ce service numérique tout au long de la période de fourniture prévue. Durant ce délai, le Client n’est tenu d’établir que l’existence du défaut de conformité affectant le contenu numérique ou le service numérique et non la date d’apparition de celui-ci.<br />
                    La garantie légale de conformité emporte obligation pour solena-paris, le cas échéant, de fournir toutes les mises à jour nécessaires au maintien de la conformité du bien.<br />
                    La garantie légale de conformité donne au Client droit à la réparation ou au remplacement du bien dans un délai de trente jours suivant sa demande, sans frais et sans inconvénient majeur pour lui.<br />
                    Si le bien est réparé dans le cadre de la garantie légale de conformité, le Client bénéficie d’une extension de six mois de la garantie initiale.<br />
                    Si le Client demande la réparation du bien, mais que solena-paris impose le remplacement, la garantie légale de conformité est renouvelée pour une période de deux ans à compter de la date de remplacement du bien.<br />
                    Le Client peut obtenir une réduction du prix d’achat en conservant le bien ou mettre fin au contrat en se faisant rembourser intégralement contre restitution du bien, si :
                </p>
                <ul>
                    <li>solena-paris refuse de réparer ou de remplacer le bien ;</li>
                    <li>La réparation ou le remplacement du bien intervient après un délai de trente jours ;</li>
                    <li>La réparation ou le remplacement du bien occasionne un inconvénient majeur pour le Client, notamment lorsque le Client supporte définitivement les frais de reprise ou d’enlèvement du bien non conforme, ou s’il supporte les frais d’installation du bien réparé ou de remplacement ;</li>
                    <li>La non-conformité du bien persiste en dépit de la tentative de mise en conformité de solena-paris restée infructueuse.</li>
                </ul>
                <p>
                    Le Client a également droit à une réduction du prix du bien ou à la résolution du contrat lorsque le défaut de conformité est si grave qu’il justifie que la réduction du prix ou la résolution du contrat soit immédiate. Le Client n’est alors pas tenu de demander la réparation ou le remplacement du bien au préalable.<br />
                    Le Client n’a pas droit à la résolution de la vente si le défaut de conformité est mineur.<br />
                    Toute période d’immobilisation du bien en vue de sa réparation ou de son remplacement suspend la garantie qui restait à courir jusqu’à la délivrance du bien remis en état.<br />
                    Les droits mentionnés ci-dessus résultent de l’application des articles L. 217-1 à L. 217-32 du Code de la consommation.<br />
                    Si solena-paris fait obstacle de mauvaise foi à la mise en œuvre de la garantie légale de conformité encourt une amende civile d’un montant maximal de 300 000 euros, qui peut être porté jusqu’à 10 % du chiffre d’affaires moyen annuel (article L. 241-5 du Code de la consommation).<br />
                    Le Client bénéficie également de la garantie légale des vices cachés en application des articles 1641 à 1649 du Code civil, pendant une durée de deux ans à compter de la découverte du défaut. Cette garantie donne droit à une réduction de prix si le bien est conservé ou à un remboursement intégral contre restitution du bien.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 13 - LIMITATION DE RESPONSABILITÉ</h2>
                <p>
                    La responsabilité de solena-paris ne saurait être engagée dans les cas suivants :
                </p>
                <ul>
                    <li>En cas de non-respect de la législation du pays dans lequel les Produits sont délivrés, qu’il appartient au Client de vérifier avant passation de sa Commande ;</li>
                    <li>En cas de mauvaise utilisation des Produits, d’utilisation à des fins professionnelles, de négligence ou défaut d’entretien de la part du Client ;</li>
                    <li>En cas de dommages résultant de problèmes de connexion à internet du Client ;</li>
                    <li>En cas d’usure normale du Produit ;</li>
                    <li>En cas de survenance d’un évènement de force majeure au sens de l'article 1218 du code civil.</li>
                </ul>

                {/* ... ARTICLE 14 Données Personnelles (à moderniser si besoin) ... */}
                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 14 - PROTECTION DES DONNÉES PERSONNELLES</h2>
                <p>
                    Dans le cadre du traitement de la commande et de la livraison des Produits, solena-paris collecte et traite, en qualité de responsable de traitement, les données personnelles du Client conformément à la réglementation relative à la protection des données à caractère personnel telle qu’issue de la loi n°78-17 du 6 janvier 1978 relative à l’informatique, aux fichiers et aux libertés, dite loi « Informatique et Libertés » et du Règlement UE 2016/679 sur la protection des données ou « RGPD ».<br />
                    Les données personnelles demandées au Client sont nécessaires au traitement de sa commande, à la facturation, au suivi de la relation contractuelle avec le Client et à la publication des avis. Ces données peuvent être communiquées aux éventuels partenaires et sous-traitants de solena-paris ou de Sogecommerce chargés de l'exécution, du traitement, de la gestion et du paiement des commandes, ainsi que de la livraison des Produits.<br />
                    Les données peuvent être hébergées chez des prestataires techniques conformes RGPD (notamment Supabase, Vercel, Stripe, Mollie, Sogecommerce, etc.).<br />
                    Pour en savoir plus sur la gestion des informations le concernant et sur ses droits, le Client est invité à consulter la politique de confidentialité des données accessible sur le Site à l’adresse indiquée.
                </p>
                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 15 - PROPRIÉTÉ INTELLECTUELLE</h2>
                <p>
                    solena-paris est titulaire des droits de propriété intellectuelle afférents au contenu du Site, comprenant notamment les données, les textes, les images, les photographies, les dénominations, les marques et les logos, qui sont protégés par le droit de la propriété intellectuelle.<br />
                    En dehors des exceptions légales et en application de l’article L.122-4 du code de la propriété intellectuelle, toute reproduction, représentation, traduction, adaptation, transformation intégrale ou partielle de ce contenu, ainsi que tout arrangement, réalisé par tous moyens et procédés quelconques et sans le consentement préalable de solena-paris, est illicite et est susceptible de constituer un délit de contrefaçon permettant d’engager la responsabilité civile et pénale de son auteur.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 16 - LIENS DE TIERS</h2>
                <p>
                    L’Utilisateur reconnaît que certains contenus et services disponibles par le biais du Site pourraient inclure des éléments provenant de tierces parties.<br />
                    L’Utilisateur reconnaît que les liens provenant de tierces parties sur ce Site pourraient le rediriger vers des sites web de tiers qui ne sont pas affiliés à solena-paris. solena-paris n’est pas tenue d’examiner ou d’évaluer le contenu ou l’exactitude de ces sites, et ne garantit pas et n’assume aucune responsabilité quant à tout contenu, site web, produit, service ou autre élément accessible sur ou depuis ces sites tiers.<br />
                    solena-paris avertit l’Utilisateur qu’il est tenu de lire attentivement les politiques et pratiques des tierces parties et de bien les comprendre avant de s’engager dans toute transaction. Les plaintes, réclamations, préoccupations, ou questions concernant les produits de ces tiers doivent être soumises à ces mêmes tiers.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 17 - LOI APPLICABLE</h2>
                <p>
                    Les présentes CGV et les opérations qui en découlent sont soumises à la loi française.<br />
                    Elles sont rédigées en langue française. Dans le cas où elles seraient traduites en une ou plusieurs langues, seul le texte français ferait foi en cas de litige. Des traductions peuvent être proposées à titre informatif uniquement.
                </p>


                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 18 - LITIGES</h2>
                <p>
                    Le Client peut former une réclamation écrite qu’il adresse à solena-paris soit par email, soit via le formulaire de contact disponible sur le Site.<br />
                    En cas de litiges relatifs aux présentes CGV, les Parties essaieront dans la mesure du possible de résoudre leur litige à l'amiable.<br />
                    À défaut d'accord amiable, tous les litiges auxquels les opérations d'achat et de vente conclues en application des présentes CGV pourraient donner lieu, concernant tant leur validité, leur interprétation, leur exécution, leur résiliation, leurs conséquences et leurs suites et qui n'auraient pu être résolues entre les parties soumis aux tribunaux territorialement compétents dans les conditions de droit commun.<br />
                    Il sera également bientôt possible de recourir à un médiateur de la consommation. Des démarches sont en cours.
                </p>

                <h2 className="!mt-12 !mb-2 font-bold text-black">ARTICLE 19 - COORDONNÉES</h2>
                <p>
                    Les Utilisateurs peuvent poser des questions relatives aux présentes CGV à l’adresse suivante : <a href="mailto:contact@solena-paris.fr" className="underline">contact@solena-paris.fr</a><br />
                    Un conseiller vous répond sous 24h/48h maximum, 7j/7 hors jours fériés.
                </p>

            </div> {/* fermeture de la div.prose */}
        </main>
    );
}

// Obligatoire Next 15 pour génération de toutes les langues
export function generateStaticParams() {
    return locales.map((locale) => ({ locale }));
}