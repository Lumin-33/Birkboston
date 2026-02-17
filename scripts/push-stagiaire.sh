#!/usr/bin/env bash
# scripts/push-stagiaire.sh
set -euo pipefail

# ===== Config =====
TZ_PARIS="Europe/Paris"
TODAY="${DATE_OVERRIDE:-$(TZ=$TZ_PARIS date +%F)}"        # ex: 2025-09-03
DEV_PREFIX="${DEV_PREFIX:-dev-jokast}"
DEV_BRANCH="${DEV_PREFIX}-${TODAY}"                       # ex: dev-jokast-2025-09-03
DEFAULT_MSG="feat: lot ${TODAY} (stagiaire)"
COMMIT_MSG="${1:-$DEFAULT_MSG}"

# PR options
AUTO_PR="${AUTO_PR:-1}"            # 1 = créer/mettre à jour la PR dev->release
WAIT_CHECKS="${WAIT_CHECKS:-0}"    # 1 = attendre les checks GH
MERGE_DEV_PR="${MERGE_DEV_PR:-0}"  # 1 = merge auto la PR dev->release (déconseillé côté stagiaire)
DELETE_DEV_BRANCH="${DELETE_DEV_BRANCH:-0}"  # 1 = supprime la branche distante au merge (si MERGE_DEV_PR=1)

require() { command -v "$1" >/dev/null 2>&1 || { echo "❌ '$1' introuvable."; exit 1; }; }
require git

echo "👷 Stagiaire push | Date: $TODAY"
echo "👉 Branche cible: $DEV_BRANCH"

# 0) Sync remotes
echo "➡️  git fetch --all --prune"
git fetch --all --prune

# 1) Choisir la base (release du jour > dernière release > main)
RELEASE_TODAY="release-$TODAY"
if git ls-remote --heads origin "$RELEASE_TODAY" | grep -q "$RELEASE_TODAY"; then
  RELEASE_BASE="$RELEASE_TODAY"
  BASE_REF="origin/$RELEASE_TODAY"
  echo "✅ Base: $RELEASE_BASE (remote)"
else
  # dernière release par date (tri lexicographique OK avec YYYY-MM-DD)
  LAST_RELEASE="$(git branch -r --list 'origin/release-*' --sort=-refname | head -n1 | sed 's#^[ *]*##')"
  if [[ -n "${LAST_RELEASE:-}" ]]; then
    RELEASE_BASE="${LAST_RELEASE#origin/}"
    BASE_REF="$LAST_RELEASE"
    echo "ℹ️  Pas de $RELEASE_TODAY. Base retenue: $RELEASE_BASE"
  else
    RELEASE_BASE="main"
    BASE_REF="origin/main"
    echo "⚠️  Aucune release trouvée. Base par défaut: main"
  fi
fi

# 2) Créer/ouvrir la branche du jour
if git rev-parse --verify "$DEV_BRANCH" >/dev/null 2>&1; then
  echo "✅ Branche locale présente: $DEV_BRANCH"
  git switch "$DEV_BRANCH"
else
  echo "🆕 Création de $DEV_BRANCH depuis $BASE_REF"
  git switch -c "$DEV_BRANCH" "$BASE_REF"
fi

# 3) Se mettre à jour avant tout: stash → rebase → un-stash
STASHED=0
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "📦 Modifs locales détectées → stash temporaire"
  git stash push -u -m "auto-stash $TODAY"
  STASHED=1
fi

echo "🔄 Rebase sur $BASE_REF (force sync avant push)"
git fetch origin
git rebase "$BASE_REF"

if [[ $STASHED -eq 1 ]]; then
  echo "📦 Restauration du stash"
  if ! git stash pop; then
    echo "❌ Conflits après 'stash pop'. Résous les conflits puis:"
    echo "   - 'git add -A' et 'git rebase --continue' si en rebase"
    echo "   - relance le script ensuite."
    exit 1
  fi
fi

# 3bis) Mise à jour avec la release du jour
echo "🔄 Sync avec release du jour ($RELEASE_TODAY)"
if git ls-remote --heads origin "$RELEASE_TODAY" | grep -q "$RELEASE_TODAY"; then
  git pull --rebase origin "$RELEASE_TODAY"
  echo "✅ Branche sync avec $RELEASE_TODAY"
else
  echo "⚠️ Pas de release du jour ($RELEASE_TODAY) — on reste sur $RELEASE_BASE"
fi


# 4) Commit des changements locaux (si présents)
git add -A
if git diff --cached --quiet; then
  echo "ℹ️  Aucun changement à committer."
else
  echo "📝 Commit: $COMMIT_MSG"
  git commit -m "$COMMIT_MSG"
fi

# 5) Sécurité: vérifier que HEAD intègre la base
if ! git merge-base --is-ancestor "$BASE_REF" HEAD; then
  echo "❌ Votre HEAD n'intègre pas $BASE_REF. Rebase requis (il a dû échouer)."
  echo "   Corrigez les conflits puis relancez, ou faites : git rebase $BASE_REF"
  exit 1
fi

# 6) Rebase rapide sur la branche distante homonyme (si elle existe), puis push
echo "🔁 Rebase rapide sur origin/$DEV_BRANCH (si présent)"
git pull --rebase origin "$DEV_BRANCH" || true

echo "⬆️  Push vers origin/$DEV_BRANCH"
git push -u origin "$DEV_BRANCH"

# 7) PR auto vers la base (release du jour le cas échéant)
if [[ "$AUTO_PR" == "1" ]]; then
  if command -v gh >/dev/null 2>&1; then
    if [[ "$RELEASE_BASE" != "main" ]]; then
      echo "📦 PR → $RELEASE_BASE"
      PR_NUM="$(gh pr list --base "$RELEASE_BASE" --head "$DEV_BRANCH" --json number -q '.[0].number' || true)"
      if [[ -z "${PR_NUM:-}" ]]; then
        BODY="$(git log --pretty='- %h %s' "origin/$RELEASE_BASE..origin/$DEV_BRANCH" || true)"
        PR_NUM="$(gh pr create --base "$RELEASE_BASE" --head "$DEV_BRANCH" \
          --title "merge: $DEV_BRANCH → $RELEASE_BASE" \
          --body "${BODY:-Auto-PR $TODAY}" \
          --json number -q '.number')"
        echo "✅ PR créée: #$PR_NUM"
      else
        echo "ℹ️  PR déjà ouverte (#$PR_NUM)."
      fi

      if [[ "$WAIT_CHECKS" == "1" ]]; then
        echo "⏳ Checks PR #${PR_NUM:-?}"
        gh pr checks "${PR_NUM:-0}" --watch || true
      fi

      if [[ "$MERGE_DEV_PR" == "1" ]]; then
        echo "🔀 Merge PR #${PR_NUM:-?} (dev → release)"
        if [[ "$DELETE_DEV_BRANCH" == "1" ]]; then
          gh pr merge "${PR_NUM:-0}" --merge --delete-branch || true
        else
          gh pr merge "${PR_NUM:-0}" --merge || true
        fi
      fi
    else
      echo "ℹ️  Base=main. Pas de PR auto (dev→main désactivé)."
    fi
  else
    echo "ℹ️  GitHub CLI (gh) non trouvé — push sans PR."
  fi
else
  echo "ℹ️  AUTO_PR=0 — pas de PR auto."
fi

echo "✅ Terminé : $DEV_BRANCH synchronisée avec $RELEASE_BASE et poussée."