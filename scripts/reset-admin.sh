#!/bin/bash

echo "🔐 Réinitialisation du mot de passe admin Supabase..."

# UID Supabase à modifier — remplace par l'UID réel si nécessaire
USER_ID="your_supabase_user_id_here"
NEW_PASSWORD="your_new_password_here"

# Lancement de la commande avec les bonnes variables d'env
NEXT_PUBLIC_SUPABASE_URL="your_supabase_url_here" \
SUPABASE_SERVICE_ROLE_KEY="your_supabase_service_role_key_here" \
NODE_ENV=development \
ts-node scripts/reset-password.ts "$USER_ID" "$NEW_PASSWORD"