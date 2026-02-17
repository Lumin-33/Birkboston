#!/usr/bin/env bash
# scripts/dev-with-ngrok.sh
set -euo pipefail

ACCOUNT="${1:-${NGROK_ACCOUNT:-lumin33}}"  # lumin33 par défaut
PORT="${PORT:-3000}"
REGION="${NGROK_REGION:-eu}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOCAL_URL="http://localhost:$PORT"
NGROK_LOG="/tmp/ngrok_${ACCOUNT}.log"

command -v ngrok >/dev/null 2>&1 || { echo "❌ ngrok n'est pas installé."; exit 1; }
command -v curl  >/dev/null 2>&1 || { echo "❌ curl n'est pas installé.";  exit 1; }

# Domaine réservé par compte
case "$ACCOUNT" in
  lumin33)          DOMAIN="unrecluse-yun-unemigrant.ngrok-free.dev" ;;
  glmarket|glowrich) DOMAIN="glowrich.ngrok.io" ;;
  *) echo "Compte ngrok inconnu: $ACCOUNT"; exit 1 ;;
esac

# Bascule sur le bon compte (écrit l'authtoken dans la config globale)
bash "$SCRIPT_DIR/switch-ngrok-account.sh" "$ACCOUNT"

# Argument --config optionnel (seulement si NGROK_CONFIG est défini ET existe)
CONFIG_ARG=()
if [ -n "${NGROK_CONFIG:-}" ] && [ -f "$NGROK_CONFIG" ]; then
  CONFIG_ARG=(--config "$NGROK_CONFIG")
else
  echo "ℹ️  NGROK_CONFIG non défini, utilisation de la config ngrok par défaut."
fi

echo "🚀 Ouverture du tunnel Ngrok ($REGION) vers $LOCAL_URL -> https://$DOMAIN"
# NOTE: on passe le port nu (ex: 3000), ngrok sait le résoudre.
ngrok http "${CONFIG_ARG[@]}" --region "$REGION" --domain "$DOMAIN" "$PORT" >"$NGROK_LOG" 2>&1 &
NGROK_PID=$!

cleanup() {
  echo "🛑 Fermeture du tunnel Ngrok (PID: $NGROK_PID)"
  kill "$NGROK_PID" >/dev/null 2>&1 || true
}
trap cleanup INT TERM EXIT

echo -n "⏳ Attente de la disponibilité de https://$DOMAIN "
FOUND=0
for i in $(seq 1 30); do
  sleep 1
  if curl -sS -I --max-time 2 "https://$DOMAIN" >/dev/null; then
    echo -e "\n🌐 URL publique Ngrok : https://$DOMAIN"
    FOUND=1
    break
  fi
  echo -n "."
  if [ "$i" -eq 30 ]; then
    echo -e "\n❌ Impossible de joindre https://$DOMAIN"
    echo "📄 Logs ngrok :"; tail -n +1 "$NGROK_LOG" || true
    exit 1
  fi
done

[ "$FOUND" -eq 1 ] || exit 1

echo "⚙️ Lancement de Next.js (npm run dev)..."
npm run dev
