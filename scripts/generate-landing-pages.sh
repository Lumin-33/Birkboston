#!/bin/bash

# Définition des slugs
OFFERS=(
  offres-70
  offres-flash
  ventes-privees
  luxe-a-prix-mini
  paiement-4x
  dernieres-pieces
)

STYLES=(
  sacs-luxe
  sacs-cuir
  sacs-tendance
  sacs-petite-taille
  sacs-maxi-capacite
  sacs-a-moins-de-500
  sacs-femmes
  sacs-pour-elle
  sacs-haute-qualite
)

BONUS=(
  promo-juillet
  freshmode
  tendance-ete
  inspire-par-les-stars
  idee-cadeau
  top-ventes
)

ALL_SLUGS=("${OFFERS[@]}" "${STYLES[@]}" "${BONUS[@]}")

# Répertoires
SOURCE_DIR="$(dirname "$0")/../app/[locale]/landing/products"
BASE_DIR="$(dirname "$0")/../app/[locale]/landing"

# Fonction pour slug → titre
slug_to_title() {
  echo "$1" | sed -E 's/-/ /g' | sed -E 's/\b(.)/\U\1/g'
}

# Génération
for slug in "${ALL_SLUGS[@]}"; do
  DEST_DIR="$BASE_DIR/$slug"

  # 1. Copier le dossier si absent
  if [ ! -d "$DEST_DIR" ]; then
    cp -r "$SOURCE_DIR" "$DEST_DIR"
    echo "📁 Créé : $DEST_DIR"
  else
    echo "⚠️ Déjà existant : $DEST_DIR"
  fi

  # 2. Générer metadata.ts avec image personnalisée
  title=$(slug_to_title "$slug")
  cat > "$DEST_DIR/metadata.ts" <<EOF
export const metadata = {
  title: "$title – Bestshowroom.fr",
  description: "Découvrez nos sacs tendance avec jusqu’à -70% de réduction. Paiement en 4x sans frais – livraison rapide.",
  openGraph: {
    title: "$title – Bestshowroom.fr",
    description: "Stock ultra limité. Sacs de luxe accessibles. Offres exclusives aujourd’hui seulement.",
    images: [
      {
        url: "https://www.freshmode.fr/images/landing/$slug.jpeg",
        width: 1200,
        height: 630,
        alt: "$title – Bestshowroom",
      },
    ],
    siteName: "Bestshowroom",
    type: "website",
    url: "https://www.freshmode.fr/fr/landing/$slug",
  },
};
EOF

  echo "📝 metadata.ts mis à jour pour $slug"
done

echo "✅ Toutes les landing pages sont prêtes avec metadata personnalisés."
