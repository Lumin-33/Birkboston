# 🚀 Développement local Lumin33 + Ngrok (domaine custom)

## Prérequis

- Ngrok v3+ installé : https://ngrok.com/download
- Node.js installé (compatible Next.js)
- Token Ngrok du compte **renaud@lumin33.com** (où `webhook.lumin33.fr.ngrok.dev` est réservé)
- Dépendances du projet installées (`npm install`)

---

## 1. Basculer sur le bon compte Ngrok

```bash
./scripts/switch-ngrok-account.sh lumin33
```
Bascule le compte Ngrok actif sur renaud@lumin33.com

## 2. Lancer Ngrok + Next.js en un clic

./scripts/dev-with-ngrok.sh

- Lance le tunnel public https://webhook.lumin33.fr.ngrok.dev → localhost:3001

- Démarre Next.js (npm run dev)

- Ferme automatiquement Ngrok à la fin

---

## 3. (Optionnel) Basculer la config d’environnement

```bash
./scripts/toggle-env.sh lumin33
```

- Copie .env.lumin33 → .env.local

- Définit SITE_URL=https://webhook.lumin33.fr.ngrok.dev pour l’app

---

## 4. Checklist

- Vérifier que le compte Ngrok affiché dans la console est bien renaud@lumin33.com

- Vérifier que le tunnel est bien en ligne : https://webhook.lumin33.fr.ngrok.dev

- Les webhooks, liens externes, et intégrations doivent pointer sur cette URL pendant le dev

---
docs

## FAQ rapide

- Erreur "reserved for another account" : relance ./scripts/switch-ngrok-account.sh lumin33

- Tunnel inaccessible ? : Vérifie que le token Ngrok est bien celui du bon compte, et que le domaine est bien réservé

- Webhooks : mets à jour l’URL du webhook côté tiers si tu changes de tunnel