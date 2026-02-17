#!/bin/bash

# 📦 Forcer Node.js v20 pour ce projet
if command -v nvm >/dev/null 2>&1; then
  echo '🔄 Activation de Node.js v20 via .nvmrc'
  nvm use 20 || nvm install 20
else
  echo '❌ NVM non détecté. Veuillez installer NVM : https://github.com/nvm-sh/nvm'
fi
