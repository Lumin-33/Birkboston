#!/usr/bin/env bash
set -euo pipefail

# ===== Config =====
TZ_PARIS="Europe/Paris"
TODAY_ISO="${DATE_OVERRIDE:-$(TZ=$TZ_PARIS date +%F)}"   # ex: 2025-08-26
TODAY_SHORT="$(TZ=$TZ_PARIS date +%d-%m-%y)"             # ex: 26-08-25
BRANCH_PREFIX="${BRANCH_PREFIX:-dev-ticketsmaster}"      # change si besoin
DEV_BRANCH="${BRANCH_PREFIX}-${TODAY_SHORT}"             # dev-ticketsmaster-26-08-25
COMMIT_MSG="${1:-feat: ticketsmaster lot ${TODAY_ISO}}"

need() { command -v "$1" >/dev/null 2>&1 || { echo "❌ '$1' introuvable."; exit 1; }; }
need git

echo "🎟  TicketsMaster push"
echo "📅 Date (Paris): $TODAY_ISO | Branche: $DEV_BRANCH"

# 0) Sync
git fetch --all --prune

# 1) Choisir la release du jour (sinon dernière release, sinon main)
RELEASE_TODAY="release-$TODAY_ISO"
if git ls-remote --heads origin "$RELEASE_TODAY" | grep -q "$RELEASE_TODAY"; then
  RELEASE_BASE="$RELEASE_TODAY"
  BASE_REF="origin/$RELEASE_TODAY"
  echo "✅ Base: $RELEASE_BASE (trouvée)"
else
  LAST_RELEASE="$(git ls-remote --heads origin 'refs/heads/release-*' | awk '{print $2}' | sed 's#refs/heads/##' | sort -r | head -1)"
  if [[ -n "${LAST_RELEASE:-}" ]]; then
    RELEASE_BASE="$LAST_RELEASE"; BASE_REF="origin/$LAST_RELEASE"
    echo "ℹ️  Pas de $RELEASE_TODAY. Base retenue: $RELEASE_BASE"
  else
    RELEASE_BASE="main"; BASE_REF="origin/main"
    echo "⚠️  Aucune release trouvée. Base par défaut: main"
  fi
fi

# 2) Ouvrir/créer la branche de dev TicketsMaster basée sur la release choisie
if git rev-parse --verify "$DEV_BRANCH" >/dev/null 2>&1; then
  echo "✅ Branche locale existe: $DEV_BRANCH"
  git switch "$DEV_BRANCH"
else
  echo "🆕 Création de $DEV_BRANCH depuis $BASE_REF"
  git switch -c "$DEV_BRANCH" "$BASE_REF"
fi

# 3) Stage + commit si changements
git add -A
if git diff --cached --quiet; then
  echo "ℹ️  Aucun changement à committer."
else
  echo "📝 Commit: $COMMIT_MSG"
  git commit -m "$COMMIT_MSG"
fi

# 4) Rebase sur la branche distante (si existe), puis push
echo "🔄 Rebase sur origin/$DEV_BRANCH (si présent)"
git pull --rebase origin "$DEV_BRANCH" || true

echo "⬆️  Push → origin/$DEV_BRANCH"
git push -u origin "$DEV_BRANCH"

# 5) PR automatique vers la release du jour (si gh dispo et si base ≠ main)
if command -v gh >/dev/null 2>&1 && [[ "$RELEASE_BASE" != "main" ]]; then
  echo "📦 PR: $DEV_BRANCH → $RELEASE_BASE"
  PR_NUM="$(gh pr list --base "$RELEASE_BASE" --head "$DEV_BRANCH" --json number -q '.[0].number' || true)"
  if [[ -z "${PR_NUM:-}" ]]; then
    BODY="$(git log --pretty='- %h %s' "origin/$RELEASE_BASE..origin/$DEV_BRANCH" || true)"
    gh pr create --base "$RELEASE_BASE" --head "$DEV_BRANCH" \
      --title "merge: $DEV_BRANCH → $RELEASE_BASE" \
      --body "${BODY:-TicketsMaster auto PR $TODAY_ISO}" || true
  else
    echo "ℹ️  PR déjà ouverte (#$PR_NUM)."
  fi
else
  echo "ℹ️  GitHub CLI non trouvé ou base=main — pas de PR auto."
fi

echo "✅ Terminé : $DEV_BRANCH poussé (PR ouverte si possible)."
