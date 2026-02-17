#!/usr/bin/env bash
set -euo pipefail

echo "🔎 Pré-scan des occurrences 'acces-concerts'…"
grep -RIn --color=never "\bticketmaster\b" \
  --exclude-dir={node_modules,.next,.git,dist,coverage} \
  --exclude='*.log' --exclude='*.lock' --exclude='.DS_Store' . \
  | wc -l

echo "🧭 Construction de la liste de fichiers à patcher (exclusion du template)…"
FILES=$(grep -RIl \
  --exclude-dir={node_modules,.next,.git,dist,coverage,components/templates/TicketsMaster} \
  --exclude='*.log' --exclude='*.lock' --exclude='.DS_Store' \
  '\bticketmaster\b' . || true)

if [ -z "${FILES}" ]; then
  echo "✅ Aucune occurrence (hors template)."
  exit 0
fi

echo "✏️  Remplacement *slug* 'acces-concerts' -> 'acces-concerts' dans les fichiers applicatifs…"
# macOS (BSD sed) avec backup .bak
for f in $FILES; do
  # On remplace uniquement les littéraux string (simple/double quotes) les plus courants
  sed -i.bak \
    -e 's/"acces-concerts"/"acces-concerts"/g' \
    -e "s/'acces-concerts'/'acces-concerts'/g" \
    -e 's#/acces-concerts/#/acces-concerts/#g' \
    "$f"
done

echo "🧹 Nettoyage des .bak (si tout est OK)…"
find . -type f -name "*.bak" -delete

echo "✅ Renommage terminé."
