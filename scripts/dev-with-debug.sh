#!/bin/bash

# Configuration des ports
INSPECT_PORT=9229
ROUTER_PORT=$((INSPECT_PORT + 1))
APP_PORT=3000

echo "🚀 Lancement de Next.js avec debug sur port $INSPECT_PORT"
echo "🧠 Le router s'attachera sur $ROUTER_PORT"

# 🔁 Libérer le port 9229 s'il est bloqué
if lsof -ti tcp:$INSPECT_PORT >/dev/null; then
  PID=$(lsof -ti tcp:$INSPECT_PORT)
  echo "🧹 Libération du port $INSPECT_PORT (PID: $PID)"
  kill -9 $PID
fi

# 🔁 Libérer le port 3000 s'il est bloqué
if lsof -ti tcp:$APP_PORT >/dev/null; then
  PID=$(lsof -ti tcp:$APP_PORT)
  echo "🧹 Port $APP_PORT occupé (PID: $PID), fermeture..."
  kill -9 $PID
fi

# 🧠 Lancer Next.js avec debug
NODE_OPTIONS="--inspect=$INSPECT_PORT" npx next dev --turbo &
NEXT_PID=$!

# 👮 Trap pour fermeture propre
trap "echo '🛑 Interruption. Fermeture de Next.js (PID $NEXT_PID)'; kill $NEXT_PID; exit" INT

# 🕓 Attente de l'ouverture du port router
echo "⏳ Attente que Next.js Router soit actif sur le port $ROUTER_PORT..."
until lsof -i tcp:$ROUTER_PORT >/dev/null 2>&1; do
  sleep 0.5
done

echo "✅ Serveur Next.js Router actif sur le port $ROUTER_PORT"
echo "📎 Tu peux maintenant attacher VS Code au port $ROUTER_PORT"

# 👀 Garde le processus en avant-plan
wait $NEXT_PID
