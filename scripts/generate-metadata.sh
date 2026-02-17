#!/bin/bash

# Chemin vers les dossiers landing
BASE_DIR="$(dirname "$0")/../app/[locale]/landing"

# Fonction utilitaire pour convertir le slug en titre lisible
slug_to_title() {
  echo "$1" | sed -E 's/-/ /g' | sed -E 's/\b(.)/\U\1/g'
}

# Boucle sur tous les sous-dossiers
for dir in "$BASE_DIR"/*; do
  if [ -d "$dir" ]; then
    slug=$(basename "$dir")
    title=$(slug_to_title "$slug")
    metadata_file="$dir/metadata.ts"

    cat > "$metadata_file" <<EOF
export const metadata = {
  title: "$title – Bestshowroom.fr",
  description: "Découvrez nos sacs tendance avec jusqu’à -70% de réduction. Paiement en 4x sans frais – livraison rapide.",
  openGraph: {
    title: "$title – Bestshowroom.fr",
    description: "Stock ultra limité. Sacs de luxe accessibles. Offres exclusives aujourd’hui seulement.",
    images: [
      {
        url: "https://www.freshmode.fr/images/fake-bag.jpeg",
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

    echo "✅ Fichier metadata généré : $metadata_file"
  fi
done

echo "🚀 Tous les fichiers metadata.ts ont été créés."
