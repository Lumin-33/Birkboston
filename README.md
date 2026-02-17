# E-Commerce

Plateforme d'administration pour boutiques en ligne.

---

## 🚀 Fonctionnalités

* Dashboard d'administration complet
* Gestion des produits et commandes
* Boutiques personnalisables par vendeur
* Paiement sécurisé avec Sogecommerce
* Internationalisation (9 langues)
* Statistiques et analytics
* Gestion des médias

## 🛠️ Technologies

* Next.js 15 (App Router)
* Supabase (Auth, Database, Storage)
* Tailwind CSS
* shadcn/ui
* next-intl
* @dnd-kit (Drag & Drop)
* Recharts (Graphiques)
* Lucide React (Icons)

## 📁 Structure du projet

```
lumin33-solena/
├── app/                              # Next.js App Router
│   ├── api/                         # Routes API serveur
│   ├── [locale]/                    # Routes internationalisées
│   ├── (neutral)/                   # Route groupes
│   ├── (plain)/
│   ├── (preview)/
│   ├── (tm)/                        # TicketsMaster template
│   ├── actions/                     # Server actions
│   ├── dashboard/                   # Espace administration
│   ├── demarrer/                    # Onboarding
│   ├── middleware/                  # Middleware routes
│   ├── privacy/                     # Mentions légales
│   ├── terms/                       # CGU
│   ├── types/                       # Types Next.js
│   ├── globals.css                  # Styles globaux
│   ├── layout.tsx                   # Root layout
│   └── page.tsx                     # Page accueil
│
├── components/                       # Composants React réutilisables
│   ├── auth/                        # Authentification
│   ├── cart/                        # Panier d'achat
│   ├── checkout/                    # Paiement
│   ├── dashboard/                   # Composants admin
│   ├── formulaire/                  # Formulaires
│   ├── home/                        # Composants accueil
│   ├── icons/                       # Icônes personnalisées
│   ├── layout/                      # Layouts réutilisables
│   ├── lead/                        # Gestion des leads
│   ├── payment-methods/             # Méthodes paiement
│   ├── products/                    # Gestion produits
│   ├── providers/                   # Context providers
│   ├── shop/                        # Composants boutique
│   ├── supplier/                    # Gestion fournisseurs
│   ├── templates/                   # Templates boutiques
│   │   └── TicketsMaster/          # Template billetterie
│   ├── theme/                       # Thèmes
│   ├── three/                       # Composants Three.js
│   ├── tm/                          # Composants TicketsMaster
│   ├── tracking/                    # Tracking analytics
│   ├── ui/                          # Composants UI (shadcn)
│   ├── ux/                          # Composants UX
│   └── *.tsx                        # Composants racine
│
├── config/                           # Configuration globale
│   └── *.ts                         # Fichiers config
│
├── data/                             # Données statiques / fixtures
│   └── *.json|ts                    # Données de test
│
├── docs/                             # Documentation
│
├── hooks/                            # Hooks React personnalisés
│   └── *.ts                         # Hooks réutilisables
│
├── i18n/                             # Internationalisation
│   └── *.ts|json                    # Configs i18n
│
├── lib/                              # Utilitaires et helpers
│   ├── auth/                        # Auth helpers
│   ├── email/                       # Envoi emails
│   ├── facebook/                    # Pixel FB intégrations
│   ├── orders/                      # Logique commandes
│   ├── payment/                     # Logique paiement
│   ├── permissions/                 # Gestion permissions
│   ├── products/                    # Logique produits
│   ├── scrapers/                    # Web scraping
│   ├── server/                      # Utilitaires serveur
│   ├── supabase/                    # Helpers Supabase
│   ├── templates/                   # Logique templates
│   ├── tracking/                    # Tracking (FB, GA)
│   ├── *.ts                         # Utilitaires généraux
│   └── stripe.ts, pipedrive.ts, etc # Intégrations externes
│
├── logs/                             # Fichiers logs
│   └── *.log|txt                    # Logs applicatifs
│
├── messages/                         # Traductions i18n
│   └── [locale].json                # Fichiers langue
│
├── public/                           # Actifs statiques
│   ├── fonts/                       # Polices
│   ├── flags/                       # Drapeaux
│   ├── hero/                        # Images hero
│   ├── icons/                       # Icônes
│   ├── images/                      # Images générales
│   ├── payment-methods/             # Logos paiement
│   ├── pdf/                         # Documents PDF
│   ├── seatmaps/                    # Cartes places assises
│   ├── templates/                   # Assets templates
│   ├── avis/                        # Avis clients
│   ├── robots.txt                   # SEO
│   └── favicon.ico                  # Favicon
│
├── scripts/                          # Scripts Node/utilitaires
│   └── *.ts|js|sh                   # Scripts build, import, etc
│
├── shared/                           # Code partagé frontend/backend
│   └── *.ts                         # Types, constantes partagées
│
├── supabase/                         # Config Supabase
│   ├── migrations/                  # Migrations BD
│   ├── functions/                   # Edge functions
│   └── config.ts                    # Config Supabase
│
├── types/                            # Types TypeScript globaux
│   └── *.ts                         # Définitions de types
│
├── .github/                          # Config GitHub
│   └── workflows/                   # GitHub Actions CI/CD
│
├── .env.example                      # Variables d'env exemple
├── .env.local                        # Variables d'env locales
├── .env.production                   # Variables d'env prod
├── tsconfig.json                     # Config TypeScript
├── next.config.js                    # Config Next.js
├── tailwind.config.ts                # Config Tailwind CSS
├── postcss.config.js                 # Config PostCSS
├── package.json                      # Dépendances
├── Dockerfile                        # Containerisation
├── middleware.ts                     # Middleware Next.js
├── README.md                         # Ce fichier
├── README_DEV.md                     # Guide développement
└── TODO.md                           # Tâches en cours
```

### 📂 Arborescence API (`app/api/`)

```
api/
├── auth/                    # Authentification (login, logout, etc)
├── checkleads/              # Gestion des leads (formulaires)
├── checkout/                # Intégration paiement
├── mollie/                  # API Mollie
├── stripe/                  # API Stripe
│   └── webhook/            # Webhooks Stripe
├── shops/                   # Gestion boutiques
├── products/                # Gestion produits
├── orders/                  # Gestion commandes
├── analytics/               # Analytics
├── email/                   # Envoi emails
├── integrations/            # Intégrations externes
└── [...autres endpoints]
```

## 📦 Installation

1. Cloner le projet

```bash
git clone git@github.com:your-username/GLmarket-shops.git
cd GLmarket-shops
```

2. Installer les dépendances

```bash
npm install
```

3. Configurer les variables d'environnement

```bash
cp .env.example .env.local
```

4. Démarrer le serveur de développement

```bash
npm run dev
```

## 🔑 Variables d'environnement

```env
# URLs
NEXT_PUBLIC_SITE_URL=http://localhost:3001

# Supabase
NEXT_PUBLIC_SUPABASE_URL=votre_url_supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=votre_cle_anon
SUPABASE_SERVICE_ROLE_KEY=votre_cle_service

# Sogecommerce
SOGECOMMERCE_MERCHANT_ID=votre_id_marchand
SOGECOMMERCE_SECRET_KEY=votre_cle_secrete
SOGECOMMERCE_MODE=test

# Email (Brevo)
BREVO_API_KEY=votre_cle_api
BREVO_SENDER_EMAIL=noreply@example.com
BREVO_SENDER_NAME="Votre Nom"

# OpenAI (GPT Fixer)
OPENAI_API_KEY=sk-...

# Brand Configuration (Template Customization)
# Customize these variables to rebrand the entire template
NEXT_PUBLIC_BRAND_NAME=Freshmode
NEXT_PUBLIC_BRAND_DOMAIN=freshmode.fr
NEXT_PUBLIC_BRAND_LOGO_PATH=/logo-freshmode.svg
NEXT_PUBLIC_BRAND_SECONDARY=#196063
NEXT_PUBLIC_BRAND_EMAIL=emailservices@freshmode.fr
NEXT_PUBLIC_BRAND_PHONE_DISPLAY=+33 1 89 70 37 08
# ... (see .env.example for complete list)
```

### 🎨 Brand Configuration Variables

This template is fully customizable via environment variables. You can rebrand the entire application by modifying the `.env` file:

**Brand Identity**
- `NEXT_PUBLIC_BRAND_NAME` - Brand name displayed throughout the site
- `NEXT_PUBLIC_BRAND_DOMAIN` - Brand domain
- `NEXT_PUBLIC_BRAND_LOGO_PATH` - Path to logo file in `/public`
- `NEXT_PUBLIC_BRAND_FAVICON_PATH` - Path to favicon
- `NEXT_PUBLIC_BRAND_COPYRIGHT_NAME` - Name in copyright notice

**Colors**
- `NEXT_PUBLIC_BRAND_PRIMARY` - Primary color (hex)
- `NEXT_PUBLIC_BRAND_SECONDARY` - Secondary/accent color (hex)
- `NEXT_PUBLIC_BRAND_ACCENT` - Accent color for highlights (hex)

**Contact Information**
- `NEXT_PUBLIC_BRAND_EMAIL` - Contact email address
- `NEXT_PUBLIC_BRAND_PHONE` - Phone number (tel: format)
- `NEXT_PUBLIC_BRAND_PHONE_DISPLAY` - Phone number (display format)

**Marketing Content**
- `NEXT_PUBLIC_BRAND_TAGLINE` - Main tagline/slogan
- `NEXT_PUBLIC_BRAND_HERO_TITLE` - Homepage hero title
- `NEXT_PUBLIC_BRAND_HERO_SUBTITLE` - Homepage hero subtitle
- `NEXT_PUBLIC_BRAND_VALUE_PROP_TITLE` - Value proposition title
- `NEXT_PUBLIC_BRAND_NEWSLETTER_TITLE` - Newsletter section title
- `NEXT_PUBLIC_BRAND_CUSTOMER_COUNT` - Number of customers (social proof)

**Product Features** (comma-separated)
- `NEXT_PUBLIC_BRAND_FEATURES` - List of product features/benefits

**Service Promises**
- `NEXT_PUBLIC_BRAND_DELIVERY_TEXT` - Delivery promise text
- `NEXT_PUBLIC_BRAND_PAYMENT_TEXT` - Payment security text
- `NEXT_PUBLIC_BRAND_GUARANTEE_TEXT` - Guarantee/return policy text

See `.env.example` for the complete list of customizable variables.
```

---

## 🤖 GPT Auto Fixer (TypeScript/Next.js 15)

Corrige automatiquement les erreurs de build TypeScript avec GPT-4.

### 📂 Fichiers générés

* `build-errors.txt` → logs d’erreurs
* `build-fixes.md` → correctifs proposés par GPT

### 🧠 Fonctionnement

```bash
npm run ai:watch
```

* Tente un build
* Si échec, enregistre les erreurs
* Demande à GPT des correctifs
* Te demande confirmation pour appliquer les correctifs
* Applique et commit automatiquement si confirmé
* Recommence jusqu’à succès ✅

### 🔧 Options disponibles

* `--max-attempts=3` → limite à 3 tentatives max
* `--dry-run` → simule les patchs sans les appliquer
* `--auto-yes` → applique tous les correctifs sans confirmation (mode non-interactif)

```bash
npm run ai:watch -- --max-attempts=5 --auto-yes
```

---

## 🧚️ Exemple de correctif (GPT)

```json
[
  {
    "file": "components/product-form.tsx",
    "original": "price: \"0\"",
    "replacement": "price: 0",
    "explanation": "Fix: string to number"
  }
]
```

---

## 🔁 Intégration CI (GitHub Actions)

```yml
jobs:
  ai-auto-fix:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: 18
      - name: Install deps
        run: npm install
      - name: Run GPT Fixer
        run: npm run ai:watch -- --auto-yes
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

---

## � Template CBD

Le projet inclut un template complet pour boutiques CBD avec :

- ✅ **Scraping automatique** de produits CBD (cbdmd.com, etc.)
- ✅ **Gestion des variants** (dosages : 1500MG, 3000MG, etc.)
- ✅ **Nettoyage HTML** des descriptions
- ✅ **Ratings & Reviews** automatiques
- ✅ **Catégorisation** intelligente
- ✅ **Page produit dédiée** avec sélection de strength/flavor

### 📚 Documentation CBD

- **[Guide de migration](docs/CBD_MIGRATION.md)** - Intégration rapide (5 min)
- **[Documentation complète](docs/CBD_TEMPLATE.md)** - Détails techniques
- **[Guide de test](docs/CBD_TESTING.md)** - Tests et validation
- **[Récapitulatif](docs/RECAP_CBD_IMPROVEMENTS.md)** - Résumé des améliorations

### 🚀 Démarrage rapide CBD

```bash
# 1. Scraper un produit CBD
curl "http://localhost:3000/api/scrape-product?urls=https://cbdmd.com/products/cbd-gummies&gender=unisex"

# 2. Tester le scraper
npx tsx scripts/test-cbd-scraper.ts

# 3. Vérifier en BDD
SELECT * FROM products WHERE shop_id = 'YOUR_SHOP_ID' ORDER BY created_at DESC LIMIT 5;
```

### 🎯 Fonctionnalités CBD

| Fonctionnalité | Status | Description |
|----------------|--------|-------------|
| Scraping auto | ✅ | Extraction depuis cbdmd.com et autres |
| Variants (strengths) | ✅ | Stockés dans `bundles` (JSONB) |
| Flavors | ✅ | Stockés dans `sizes` |
| Description HTML | ✅ | Nettoyage automatique |
| Ratings/Reviews | ✅ | Ajoutés automatiquement |
| Collections | ✅ | Catégorisation auto |
| Page produit | ✅ | Template prêt à l'emploi |

---

## �📝 License

MIT —
