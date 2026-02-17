#!/usr/bin/env bash
# scripts/fix-ticketmaster-alias.sh

set -euo pipefail

echo "🚀 Renommage ticketsmaster -> ticketmaster..."

FILES=$(grep -R "ticketsmaster" ./app ./components ./lib | cut -d: -f1 | sort -u)

for f in $FILES; do
  echo "🔧 patch: $f"
  sed -i.bak 's/ticketsmaster/freshmode/g' "$f"
  rm -f "${f}.bak"
done

echo "✅ Patch terminé."
