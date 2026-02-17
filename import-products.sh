#!/bin/bash
INPUT="product - FEMME.csv"

# Ignore l'en-tête (urls,prix)
tail -n +2 "$INPUT" | while IFS=, read -r url prix
do
  prix_clean=$(echo "$prix" | tr -dc '0-9.') # retire le "€" et autres caractères
  echo "Import: $url - Prix: $prix_clean"
  curl "http://localhost:3001/api/scrape-product?urls=$url&price=$prix_clean"
  echo ""
done