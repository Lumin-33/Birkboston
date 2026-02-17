#!/usr/bin/env bash
set -euo pipefail

echo "🔎 Recherche des remplacements involontaires du NOM DE TEMPLATE…"

# 1) Revenir à 'ticketmaster' pour les checks/assignations de TEMPLATE (tpl/template/templateSlug)
#    (n'affecte pas le slug de shop)
rg -RIl --hidden --no-ignore \
  -e "template\s*[:=]\s*['\"]acces-concerts['\"]" \
  -e "tpl\s*===?\s*['\"]acces-concerts['\"]" \
  -e "templateSlug\s*=\s*['\"]acces-concerts['\"]" \
  --glob '!{node_modules,.next,.git,dist,coverage,.vercel}' . \
| while read -r f; do
  echo "✏️  Patch template → ticketmaster : $f"
  # macOS: -i '' ; Linux: -i
  sed -i.bak \
    -e "s/\btemplate\s*:\s*['\"]acces-concerts['\"]/template: 'ticketmaster'/g" \
    -e "s/\btemplate\s*=\s*['\"]acces-concerts['\"]/template = 'ticketmaster'/g" \
    -e "s/\btpl\s*===\s*['\"]acces-concerts['\"]/tpl === 'ticketmaster'/g" \
    -e "s/\btemplateSlug\s*=\s*['\"]acces-concerts['\"]/templateSlug = 'ticketmaster'/g" \
    "$f"
done

# 2) Revenir à 'ticketmaster' dans theme_config.template si remplacé
rg -RIl --hidden --no-ignore \
  -e "theme_config[^\\n]*template[^\\n]*acces-concerts" \
  --glob '!{node_modules,.next,.git,dist,coverage,.vercel}' . \
| while read -r f; do
  echo "✏️  Patch theme_config.template → ticketmaster : $f"
  sed -i.bak \
    -e 's/\("template"\s*:\s*"\)acces-concerts"/\1ticketmaster"/g' \
    -e "s/\btheme_config\.template\s*=\s*['\"]acces-concerts['\"]/theme_config.template = 'ticketmaster'/g" \
    "$f"
done

# 3) Cas connus (issus de ton diff) à remettre proprement
#    - app/(preview)/[locale]/preview/[slug]/page.tsx
#    - app/[locale]/layout.tsx (isFullTemplate & resolveFbNamespace)
#    - components/templates/ShopWithProductPreview.tsx
#    - app/[locale]/home/page.tsx (templateSlug côté domaine TM)

fix_file() {
  local file="$1"
  [[ -f "$file" ]] || return 0
  echo "✏️  Fix ciblé : $file"
  sed -i.bak \
    -e "s/\btemplate\s*=\s*'acces-concerts'/template = 'ticketmaster'/g" \
    -e "s/\btheme_config:\s*{[^}]*template:\s*'acces-concerts'/theme_config: { template: 'ticketmaster'/g" \
    -e "s/\btpl\s*===\s*'acces-concerts'/tpl === 'ticketmaster'/g" \
    -e "s/\btemplateSlug\s*=\s*'acces-concerts'/templateSlug = 'ticketmaster'/g" \
    "$file"
}

fix_file "app/(preview)/[locale]/preview/[slug]/page.tsx"
fix_file "app/[locale]/layout.tsx"
fix_file "components/templates/ShopWithProductPreview.tsx"
fix_file "app/[locale]/home/page.tsx"

echo "✅ Terminé. Vérifie le diff puis supprime les .bak si ok."
