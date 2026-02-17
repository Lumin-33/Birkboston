#!/bin/bash

echo "🛑 Arrêt du serveur Next.js lancé en mode production..."

PID=$(ps aux | grep "pnpm start" | grep -v grep | awk '{print $2}')

if [ -z "$PID" ]; then
  echo "⚠️ Aucun processus pnpm start trouvé."
else
  kill "$PID"
  echo "✅ Serveur arrêté (PID: $PID)."
fi