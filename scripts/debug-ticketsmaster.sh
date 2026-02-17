#!/usr/bin/env bash
# Debug API ticketsmaster avec logs + curl

set -euo pipefail

SCOPE="lumin33"
PROJECT="lumin33-solena"

echo "🔍 Recherche du dernier déploiement Production..."
DEPLOY_URL=$(vercel ls $PROJECT --scope $SCOPE | grep Production | grep Ready | head -n 1 | awk '{print $2}')

if [[ -z "$DEPLOY_URL" ]]; then
  echo "❌ Aucun déploiement prod trouvé"
  exit 1
fi

echo "➡️  Déploiement courant: $DEPLOY_URL"

# Lancer logs Vercel en arrière-plan avec grep ciblé
echo "📡 Ouverture des logs (filtrés sur shops/config)..."
(vercel logs "$DEPLOY_URL" --scope $SCOPE | grep "shops/config") &

LOG_PID=$!

# Laisser les logs se connecter
sleep 3

# Déclencher l'appel API
echo "🌐 Test requête API → /api/shops/ticketsmaster/config"
curl -i https://www.acces-concerts.fr/api/shops/ticketsmaster/config

# Attendre les logs quelques secondes puis tuer le process
sleep 5
kill $LOG_PID || true
