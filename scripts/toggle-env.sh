#!/bin/bash

ENV_FILE=".env.local"

if grep -q "NEXT_PUBLIC_SITE_URL=http://localhost:3001" "$ENV_FILE"; then
  echo "🔁 Passage au mode Ngrok (https://glowrich.ngrok.io)"

  sed -i '' 's|NEXT_PUBLIC_SITE_URL=http://localhost:3001|NEXT_PUBLIC_SITE_URL=https://glowrich.ngrok.io|' "$ENV_FILE"
  sed -i '' 's|SITE_URL=http://localhost:3001|SITE_URL=https://glowrich.ngrok.io|' "$ENV_FILE"

else
  echo "🔁 Passage au mode Local (http://localhost:3001)"

  sed -i '' 's|NEXT_PUBLIC_SITE_URL=https://glowrich.ngrok.io|NEXT_PUBLIC_SITE_URL=http://localhost:3001|' "$ENV_FILE"
  sed -i '' 's|SITE_URL=https://glowrich.ngrok.io|SITE_URL=http://localhost:3001|' "$ENV_FILE"
fi

echo "✅ Mise à jour terminée. Redémarre ton serveur si besoin."