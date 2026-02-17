#!/bin/bash
# scripts/scrape-nike-mind.sh

URL="https://www.nike.com/fr/t/mules-davant-match-mind-001-pour-2YHliYUW/HQ4307-600"
SHOP_ID="freshmode"

echo "Envoi de la requête de scraping pour Nike Mind 001 à freshmode..."

curl -X POST http://localhost:3000/api/scrape-any \
     -H "Content-Type: application/json" \
     -d "{
       \"url\": \"$URL\",
       \"shop_id\": \"$SHOP_ID\",
       \"category_slug\": \"chaussures\",
       \"category_name\": \"Chaussures\",
       \"category_label\": \"Main\"
     }"

echo -e "\nTerminé."
