#!/usr/bin/env bash
set -euo pipefail

SRC="${SRC:-dev-ticketsmaster-25-08-25}"

need() { command -v "$1" >/dev/null 2>&1 || { echo "❌ '$1' introuvable"; exit 1; }; }
need git

echo "🔄 fetch remotes…"
git fetch --all --prune

# Vérifier que la branche source existe côté remote
if ! git ls-remote --heads origin "$SRC" | grep -q "$SRC"; then
  echo "❌ La branche distante 'origin/$SRC' est introuvable."
  exit 1
fi

# Récupérer la liste des releases distantes triées (une par ligne)
releases="$(git for-each-ref --format='%(refname:short)' refs/remotes/origin/release-* \
  | sed 's#^origin/##' | sort || true)"

if [ -z "${releases:-}" ]; then
  echo "❌ Aucune branche release-* distante trouvée."
  exit 1
fi

echo "📦 Releases ciblées:"
printf ' - %s\n' $releases

# S’assurer d’être à jour sur la source (local facultatif)
if git show-ref --verify --quiet "refs/heads/$SRC"; then
  git switch "$SRC" || true
else
  git switch -c "$SRC" "origin/$SRC"
fi
git pull --rebase origin "$SRC" || true
git push -u origin "$SRC" || true

# Merge SRC -> chaque release
for REL in $releases; do
  echo "=== Merge $SRC → $REL ==="
  if git show-ref --verify --quiet "refs/heads/$REL"; then
    git switch "$REL"
  else
    git switch -c "$REL" --track "origin/$REL"
  fi
  git pull --ff-only

  if ! git merge --no-ff "origin/$SRC" -m "merge: $SRC → $REL (manual)"; then
    echo "⚠️ Conflits sur $REL. Résous puis :"
    echo "   git add -A && git commit && git push origin $REL"
    exit 1
  fi

  git push origin "$REL"
done

# PR release la plus récente -> main
LATEST="$(echo "$releases" | tail -n 1)"
echo "🧭 Release la plus récente: $LATEST"

DIFF="$(git rev-list --left-right --count "origin/main...origin/$LATEST" | awk '{print $2}')"
if [ "${DIFF:-0}" -gt 0 ]; then
  echo "📝 Création/merge PR $LATEST → main"
  if command -v gh >/dev/null 2>&1; then
    # Créer la PR (sans --json pour compatibilité)
    gh pr create --base main --head "$LATEST" \
      --title "$LATEST → main (TicketsMaster manual merge)" \
      --body "$(git log --pretty='- %h %s' "origin/main..origin/$LATEST" || true)" || true

    # Récupérer le numéro via 'gh pr list' (qui supporte --json chez toi)
    PR_NUM="$(gh pr list --base main --head "$LATEST" --json number -q '.[0].number' || true)"
    [ -z "${PR_NUM:-}" ] && { echo "❌ Impossible de récupérer le numéro de PR."; exit 1; }

    gh pr checks "$PR_NUM" --watch
    gh pr merge "$PR_NUM" --merge
  else
    echo "ℹ️  gh non installé: ouvre la PR manuellement $LATEST → main."
    exit 0
  fi
else
  echo "✔️ Rien à merger : main est déjà au niveau de $LATEST."
fi

