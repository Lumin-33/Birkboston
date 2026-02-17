#!/bin/bash

# Lance la synchro Supabase -> Pipedrive via ton API Next.js
API_URL="http://localhost:3001/api/sync-pipedrive/sync-pipedrive"

echo "Envoi de la synchronisation vers $API_URL"
echo

curl -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -w "\n---\nStatus: %{http_code}\n" \
  --silent

echo