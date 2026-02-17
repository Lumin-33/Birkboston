#!/usr/bin/env bash
set -euo pipefail

TZ_PARIS="Europe/Paris"
TODAY="${DATE_OVERRIDE:-$(TZ=$TZ_PARIS date +%F)}"
REL="release-$TODAY"

echo "➡️  git fetch --all --prune"
git fetch --all --prune

# 1) Préparer/Créer la release du jour depuis main
if git ls-remote --heads origin "$REL" | grep -q "$REL"; then
  echo "✅ Release déjà présente: $REL"
  git switch "$REL"
  git pull --ff-only
else
  echo "🆕 Création $REL depuis origin/main"
  git switch --detach origin/main
  git switch -c "$REL"
fi

# 2) Uniquement dev-jokast* (exclut dev-shadrak* et dev-ticketsmaster*)
PREVIEW_BRANCHES=$(
  git branch -r --format='%(refname:short)' \
  | grep -E '^origin/dev-jokast($|[-/].*)' \
  | sort -u
)

if [[ -z "${PREVIEW_BRANCHES:-}" ]]; then
  echo "ℹ️  Aucune branche preview 'dev-jokast*' distante."
else
  echo "🔀 Merge des branches previews autorisées dans $REL :"
  echo "$PREVIEW_BRANCHES"
  for B in $PREVIEW_BRANCHES; do
    if [[ "$B" != "origin/$REL" ]]; then
      echo "   → merge $B (prefer THEIRS on conflicts)"
      # -X theirs = en cas de conflit, on prend la version de la branche mergée
      git merge --no-ff -s recursive -X theirs "$B" -m "merge: $B into $REL" || {
        echo "❌ Conflit bloquant pendant merge de $B. Résous, puis relance."
        exit 1
      }
    fi
  done
fi

# 3) Push de la release mise à jour
git push -u origin "$REL"
echo "✅ Release à jour: $REL"
