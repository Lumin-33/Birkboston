#!/bin/bash

echo "🔄 Lancement de la collecte des URLs produit..."
npx tsx scripts/collect-product-urls.ts

echo "⏳ Attente 2 secondes pour s'assurer de l'écriture du fichier..."
sleep 2

echo "🚀 Lancement du scraping en masse depuis product-urls.json..."
npx tsx scripts/bulk-scrape-any.ts

echo "✅ Scraping complet terminé."