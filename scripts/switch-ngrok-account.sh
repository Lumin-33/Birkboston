#!/bin/bash
set -euo pipefail

# ⚠️ Mets à jour si besoin
TOKEN_GLMARKET="2zRWAMJlUx0XoT8gdoaZSBL3gOz_7NHnUfSqywvhDG8vGGsD2"
TOKEN_LUMIN33="2Jc3WmF0beHaZO9hBrY4F42ivwz_7qc7eAqq3VExphAePLm3Y"

usage() { echo "Utilisation : $0 [glmarket|lumin33]"; exit 1; }
[[ $# -eq 1 ]] || usage

case "$1" in
  glmarket)
    ngrok config add-authtoken "$TOKEN_GLMARKET"
    echo "✅ Ngrok lié au compte GLMARKET."
    ;;
  lumin33)
    ngrok config add-authtoken "$TOKEN_LUMIN33"
    echo "✅ Ngrok lié au compte LUMIN33."
    ;;
  *)
    usage
    ;;
esac
