#!/bin/bash

echo "🚮 Suppression des fichiers non utilisés..."

FILES_TO_DELETE=(
  "./hooks/use-sogecommerce.ts"
  "./components/providers/email-provider.tsx"
  "./lib/email.ts"
  "./app/api/sogecommerce/create/route.ts"
)

for file in "${FILES_TO_DELETE[@]}"; do
  if [ -f "$file" ]; then
    rm "$file"
    echo "🗑️ Supprimé : $file"
  else
    echo "⚠️ Fichier introuvable : $file (déjà supprimé ?)"
  fi
done

echo "✅ Nettoyage terminé !"
