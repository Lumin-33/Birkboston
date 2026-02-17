# 📦 Clonage d’une nouvelle marque

Guide pas-à-pas pour créer un nouveau site marque à partir de ce projet (multi-marques), avec un focus Windows/PowerShell.

---

## ✅ Prérequis

- Windows 10/11 avec PowerShell 5+ (par défaut)
- Git installé et un accès à GitHub
- Node.js 18+ (idéalement LTS) et npm
- Comptes/accès si utilisés par la marque (optionnel selon périmètre):
  - Supabase (URL + ANON + SERVICE ROLE)
  - E-mailing (Brevo/Sib – clé API + domaine d’envoi vérifié)
  - Paiement (Sogecommerce, Mollie, Stripe…)
  - Pixel Meta/TikTok (IDs)

---

## 🚀 Étapes rapides (TL;DR)

1) Créer un nouveau dépôt GitHub à partir de ce projet
- Recommandé: utilisez ce repo comme « Template » sur GitHub
- Alternative: fork puis renommez; ou clone local + changez le remote

2) Cloner et installer

```powershell
# Cloner votre NOUVEAU dépôt
git clone https://github.com/<org>/<nouveau-repo>.git
cd <nouveau-repo>

# Installer les dépendances
npm i
```

3) Générer un fichier .env pour la marque

```powershell
# Exemple: Ma Marque, domaine mamarque.fr, couleurs perso
./scripts/clone-brand.ps1 -BrandName "Ma Marque" -Domain "mamarque.fr" -PrimaryColor "#0052CC" -PrimaryHover "#003F99" -SecondaryColor "#00B894" -Email "noreply@mamarque.fr" -LogoPath "/logo-mamarque.svg" -ShopSlug "mamarque"
```

Notes PowerShell:
- Les couleurs hex doivent être entre guillemets: "#FF0000"
- Email/Logo/Slug sont optionnels; des valeurs par défaut seront utilisées si omis

4) Activer la config locale et vérifier

```powershell
# Activer votre fichier env pour le dev
Copy-Item .env.MaMarque .env.local -Force

# (Optionnel) Vérifier rapidement quelques variables clés
npm run env:check

# Lancer en dev
npm run dev
```

5) Remplacer les assets visuels
- Placez votre logo dans `public/` (ex: `public/logo-mamarque.svg`)
- Assurez-vous que `BRAND_LOGO_PATH` pointe vers le bon chemin (ex: `/logo-mamarque.svg`)

6) Faire un build de vérification

```powershell
npm run build
```

---

## 🧭 Comment ça marche (fallbacks « || »)

- Les champs marque (nom, domaine, couleurs, namespace Facebook, shop slug, logo, email d’envoi) sont lus via variables d’environnement.
- Si une variable n’est pas définie, la valeur par défaut historique (acces-concert) est utilisée pour éviter toute régression.
- Priorités typiques selon les zones:
  - UI (client): thème → `NEXT_PUBLIC_*` → défauts
  - Serveur/API/Emails: `BRAND_*` → défauts

Concrètement:
- Couleurs: `NEXT_PUBLIC_BRAND_PRIMARY` || `BRAND_PRIMARY_COLOR` || défaut
- Secondaire/hover idem
- Namespace Facebook: `NEXT_PUBLIC_FACEBOOK_NAMESPACE` || `BRAND_FB_NAMESPACE` || dérivé du nom de marque
- Shop slug: `NEXT_PUBLIC_TM_SHOP_SLUG` || `BRAND_SHOP_SLUG` || `acces-concert`

---

## 🔧 Variables utiles (extrait)

Public (côté navigateur):
- `NEXT_PUBLIC_BRAND_PRIMARY`, `NEXT_PUBLIC_BRAND_PRIMARY_HOVER`, `NEXT_PUBLIC_BRAND_SECONDARY`
- `NEXT_PUBLIC_FACEBOOK_NAMESPACE`
- `NEXT_PUBLIC_TM_SHOP_SLUG`
- `NEXT_PUBLIC_SITE_URL` (URL publique du site)
- `NEXT_PUBLIC_SITE_DOMAIN`

Serveur (privées):
- `BRAND_NAME`, `BRAND_DOMAIN`, `BRAND_LOGO_PATH`
- `BRAND_EMAIL_SENDER`
- `BRAND_PRIMARY_COLOR`, `BRAND_PRIMARY_HOVER_COLOR`, `BRAND_SECONDARY_COLOR`
- `BRAND_FB_NAMESPACE`, `BRAND_SHOP_SLUG`
- `SUPABASE_*`, `BREVO_*`, `VADS_*`/`SOGE_*` (si utilisés), `OPENAI_API_KEY` (scripts), etc.

Le script `clone-brand.ps1` génère déjà la majorité de ces variables.

---

## 🧪 Checklist post-clonage

- Accueil affiche le bon nom de marque et le bon logo
- Couleurs primaires/secondaires visibles dans la navbar, boutons, hover
- Recherche: suggestions s’ouvrent dès que 2 caractères sont saisis (champ en haut)
- E-mails (ex: panier abandonné) comportent le nom/logo/couleurs de la marque et des liens vers votre domaine
- Meta/TikTok pixels: IDs renseignés si activés
- Paiement (si configuré): page de paiement et notifications OK

---

## ☁️ Déploiement (ex: Vercel)

1) Créer un nouveau projet et connecter votre dépôt
2) Renseigner les variables d’environnement dans le dashboard (copiez depuis `.env.MaMarque`, sans les secrets non utilisés)
3) Définir `NEXT_PUBLIC_SITE_URL=https://mamarque.fr` lorsque le domaine est relié
4) Ajouter le domaine (ex: `mamarque.fr`) dans Vercel et configurer vos DNS
5) Vérifier les webhooks/externe: mettez à jour les URLs si des intégrations tierces sont utilisées (ex: `/api/notify` pour Sogecommerce)

Option: staging
- Créez un préfixe de domaine (ex: `staging.mamarque.fr`) et un fichier `.env.MaMarque.staging` variant `NEXT_PUBLIC_SITE_URL`/clés

---

## 🧱 Stratégie GitHub recommandée (multi-marques)

- Template repository: créez des dépôts par marque à partir du template. Avantages: isolation des secrets, historique dédié, PRs par marque
- Conserver un remote « upstream » pour les mises à jour du socle:

```powershell
# Dans votre dépôt de marque
git remote add upstream https://github.com/<org>/<repo-socle>.git
# Récupérer les nouveautés
git fetch upstream
# Fusionner une branche socle (ex: main) dans votre branche de marque
git merge upstream/main
```

---

## 🆘 Dépannage (Windows)

- « cross-env n’est pas reconnu » lors de `npm run dev`:
  - `npm i` réinstallera les devDependencies; sinon `npm i -D cross-env`
- Couleurs ignorées: vérifiez que vous avez bien copié `.env.MaMarque` en `.env.local` et relancé `npm run dev`
- Hex sans guillemets: en PowerShell, passez `-PrimaryColor "#0052CC"`
- Port 3000 occupé: stoppez l’autre service ou lancez `set PORT=3001; npm run dev`
- Éléments d’UI encore « acces-concert »: c’est volontaire si variables non définies (fallbacks). Définissez les `BRAND_*`/`NEXT_PUBLIC_*` manquantes

---

## 📂 Points de paramétrage utiles dans le code

- `scripts/clone-brand.ps1` — génération des `.env` marque
- `config/branding.ts` et `lib/branding.ts` — infos de base de marque (peuvent rester minimalistes si tout passe par env)
- `components/templates/TicketsMaster/Template.tsx` — couleurs/namespace (consomme les fallbacks)
- `components/templates/TicketsMaster/components/TMNavbar.tsx` — recherche (UX suggestions)
- `lib/email/templates/remind-abandoned.ts` — e-mails marque (logo/CTA/couleurs via env)
- `app/api/remind-abandoned/route.ts` — expéditeur, domaines, cadences via env

---

## 📝 Exemple complet de génération

```powershell
./scripts/clone-brand.ps1 -BrandName "Concert Plus" -Domain "concertplus.fr" -PrimaryColor "#D10000" -PrimaryHover "#A30000" -SecondaryColor "#222222" -Email "noreply@concertplus.fr" -LogoPath "/logo-concertplus.svg" -ShopSlug "concert-plus"
Copy-Item .env.ConcertPlus .env.local -Force
npm run dev
```

Bon clonage ✨

---

## 🌐 Configurer les variables d’environnement sur Vercel (CLI)

1) Installer et se connecter

```powershell
npm i -g vercel
vercel login
```

2) Lier le projet local au projet Vercel (dans le NOUVEAU repo)

```powershell
vercel link
```

3) Ajouter une variable (exemples)

```powershell
# Une seule var en production
"https://mamarque.fr" | vercel env add NEXT_PUBLIC_SITE_URL production

# Même var sur les 3 environnements
"https://mamarque.fr" | vercel env add NEXT_PUBLIC_SITE_URL development
"https://preview.mamarque.fr" | vercel env add NEXT_PUBLIC_SITE_URL preview
"https://mamarque.fr" | vercel env add NEXT_PUBLIC_SITE_URL production
```

4) Importer en masse depuis un fichier .env de la marque (PowerShell)

```powershell
$envFile = ".env.MaMarque"
$targets = @("development","preview","production")
Get-Content $envFile |
  Where-Object { $_ -match '^\s*[^#].+=.+$' } |
  ForEach-Object {
    $parts = $_.Split('=',2)
    $key = $parts[0].Trim()
    $val = $parts[1]
    foreach ($t in $targets) {
      $val | vercel env add $key $t
    }
  }
```

Conseils:
- Exécute `vercel env ls` pour vérifier.
- Évite d’importer des variables non nécessaires (nettoie ton `.env.MaMarque` avant import).
- Mets à jour `NEXT_PUBLIC_SITE_URL` à ton domaine final en production.
