#!/usr/bin/env bash
set -euo pipefail

# ====== Config ======
TZ_PARIS="Europe/Paris"
TODAY="${DATE_OVERRIDE:-$(TZ=$TZ_PARIS date +%F)}"   # ex: 2025-10-18

# ====== YESTERDAY ======
if date -v-1d +%F >/dev/null 2>&1; then
  YESTERDAY="$(date -v-1d -j -f %F "$TODAY" +%F)"
else
  YESTERDAY="$(date -d "$TODAY -1 day" +%F)"
fi

BACKMERGE="${BACKMERGE:-merge}"

RELEASE="release-$TODAY"
RELEASE_YESTERDAY="release-$YESTERDAY"
SCOPE="${SCOPE:-lumin33}"                             # Vercel team
PROJECT="${PROJECT:-clone1}"                          # Vercel project
ROOT="$(git rev-parse --show-toplevel)"
DEPLOY_DIR="$ROOT/_main-deploy"
AUTO_COMMIT_MSG="${AUTO_COMMIT_MSG:-chore: local updates before shipping $TODAY}"
WAIT_CHECKS="${WAIT_CHECKS:-1}"

echo "🚢 Ship Release | Date: $TODAY (yesterday: $YESTERDAY)"
git fetch --all --prune

# ====== 1) Préparer/Créer la release ======
if git ls-remote --heads origin "$RELEASE" | grep -q "$RELEASE"; then
  echo "✅ Release existe déjà: $RELEASE"
  git switch "$RELEASE"
  git pull --ff-only
else
  echo "🆕 Création de $RELEASE depuis origin/main"
  git switch --detach origin/main
  git switch -c "$RELEASE"
  git push -u origin "$RELEASE"
fi

# ====== 2) Back-merge de la release d’hier ======
if git ls-remote --heads origin "$RELEASE_YESTERDAY" | grep -q "$RELEASE_YESTERDAY"; then
  echo "🔀 Back-merge ($RELEASE_YESTERDAY → $RELEASE)"
  git switch "$RELEASE"
  git pull --ff-only
  git merge --no-ff "origin/$RELEASE_YESTERDAY" -m "merge: $RELEASE_YESTERDAY into $RELEASE" || {
    echo "❌ Conflit lors du merge $RELEASE_YESTERDAY → $RELEASE"
    exit 1
  }
  git push
else
  echo "ℹ️ Pas de release d’hier ($RELEASE_YESTERDAY)."
fi

# ====== 3) PR release → main ======
git switch "$RELEASE"
git pull --ff-only

REL_ONLY=$(git rev-list --left-right --count "origin/main...origin/$RELEASE" | awk '{print $2}')
if [[ "${REL_ONLY:-0}" -eq 0 ]]; then
  echo "✔️  Rien à merger: $RELEASE == main."
else
  echo "📦 PR $RELEASE → main"
  PR_REL_MAIN="$(gh pr list --base main --head "$RELEASE" --state open --json number -q '.[0].number' || true)"
  if [[ -z "${PR_REL_MAIN:-}" ]]; then
    BODY="$(git log --pretty='- %h %s' "origin/main..origin/$RELEASE" || true)"
    gh pr create --base main --head "$RELEASE" \
      --title "$RELEASE → main" \
      --body "${BODY:-Auto-PR $TODAY}"
    PR_REL_MAIN="$(gh pr list --base main --head "$RELEASE" --state open --json number -q '.[0].number' || true)"
  else
    echo "ℹ️ PR déjà ouverte: #$PR_REL_MAIN"
  fi

  if [[ -n "${PR_REL_MAIN:-}" && "$WAIT_CHECKS" == "1" ]]; then
    echo "⏳ Checks PR #$PR_REL_MAIN"
    gh pr checks "$PR_REL_MAIN" --watch || true
  fi

  echo "🔀 Merge PR #${PR_REL_MAIN:-?} (release → main)"
  gh pr merge "${PR_REL_MAIN:-0}" --merge
fi

# ====== 4) Déploiement PRODUCTION ======
echo "🚀 Deploy Production (Vercel) — Project: $PROJECT | Team: $SCOPE"

git worktree prune || true
rm -rf ".git/worktrees/_main-deploy" "_main-deploy" || true

git -C "$ROOT" worktree add -d "$DEPLOY_DIR" origin/main
pushd "$DEPLOY_DIR" >/dev/null

# --- Préparation du scope
SCOPE_FLAG=(--scope "$SCOPE")

# --- Vercel link & deploy
if [[ ! -f ".vercel/project.json" ]]; then
  vercel link --project "$PROJECT" "${SCOPE_FLAG[@]}" --yes >/dev/null
fi

vercel pull --yes --environment=production "${SCOPE_FLAG[@]}" >/dev/null
vercel deploy --prod --yes "${SCOPE_FLAG[@]}"

popd >/dev/null
git -C "$ROOT" worktree remove "$DEPLOY_DIR" || true

echo "✅ Done. $RELEASE merged & deployed to production."
