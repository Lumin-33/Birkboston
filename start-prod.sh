#!/bin/bash

PORT=3000
URL="http://localhost:$PORT"
LOGIN_URL="$URL/fr/login"
PRODUCT_URL="$URL/fr/products/super-star-en-cuir-avec-etoile-et-contrefort-en-daim-bleu-petrole-or-golden-goose-official-website"

echo "🚀 Lancement de l'application en mode production..."

# 1. Build
echo "🛠 Build de l'application..."
npm run build || { echo "❌ Build échouée"; exit 1; }

# 2. Start serveur Next.js en arrière-plan
echo "🧾 Démarrage du serveur Next.js en arrière-plan..."
mkdir -p logs
npm run start > logs/prod.log 2>&1 &

# 3. Attente que le serveur soit prêt
echo "⏳ Attente du serveur..."
until curl --output /dev/null --silent --head --fail $URL; do
  printf '.'
  sleep 1
done
echo ""

# 4. Ouvrir deux fenêtres distinctes (macOS + Chrome)
echo "🌐 Ouverture des pages dans des fenêtres séparées..."
osascript <<EOF
tell application "Google Chrome"
    activate
    set win1 to make new window
    set URL of active tab of win1 to "$LOGIN_URL"
    delay 1
    set win2 to make new window
    set URL of active tab of win2 to "$PRODUCT_URL"
end tell
EOF

echo "✅ Serveur prêt et pages ouvertes. Suivi des logs : tail -f logs/prod.log"
tail -f logs/prod.log