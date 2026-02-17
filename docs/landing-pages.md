# 📄 Documentation – Génération des Landing Pages Campagnes

## 🎯 Objectif

Créer dynamiquement des pages cloquées pour chaque campagne marketing (Facebook, WhatsApp, etc.) avec une image Open Graph propre + redirection automatique vers `/fr/products` (sauf pour les bots).

---

## 🚀 Commande de génération

Lancer ce script pour créer toutes les pages landing disponibles **avec image OG personnalisée** :

```bash
./scripts/generate-landing-pages.sh
```

> Le script :
> - duplique `app/[locale]/landing/products` → chaque slug cible
> - crée ou remplace `metadata.ts` dans chaque dossier
> - lie une image personnalisée `public/images/landing/<slug>.jpeg`

---

## 📁 Répertoire source

```bash
app/[locale]/landing/products
```

Ce dossier contient la structure de base à dupliquer :
- `page.tsx` → Redirection vers `/fr/products` sauf si bot (cloaking SSR).
- `metadata.ts` → Image OG + description + titre propre pour les previews.

---

## 🌐 Liste des liens de campagne utilisables

Copie-colle ces liens dans tes pubs, emails, A/B tests :

### 🟡 Offres marketing :
- `/fr/landing/offres-70`
- `/fr/landing/offres-flash`
- `/fr/landing/ventes-privees`
- `/fr/landing/luxe-a-prix-mini`
- `/fr/landing/paiement-4x`
- `/fr/landing/dernieres-pieces`

### 🟣 Styles ou usages :
- `/fr/landing/sacs-luxe`
- `/fr/landing/sacs-cuir`
- `/fr/landing/sacs-tendance`
- `/fr/landing/sacs-petite-taille`
- `/fr/landing/sacs-maxi-capacite`
- `/fr/landing/sacs-a-moins-de-500`
- `/fr/landing/sacs-femmes`
- `/fr/landing/sacs-pour-elle`
- `/fr/landing/sacs-haute-qualite`

### 🔵 Bonus / tracking :
- `/fr/landing/promo-juillet`
- `/fr/landing/freshmode`
- `/fr/landing/tendance-ete`
- `/fr/landing/inspire-par-les-stars`
- `/fr/landing/idee-cadeau`
- `/fr/landing/top-ventes`

---

## 🧼 Bonnes pratiques

- **Ne jamais inclure de nom de marque réelle dans le slug** (`/sacs-prada`, `/gucci` = ❌).
- Préfère des slugs marketing génériques (`/sacs-luxe`, `/offres-flash`, etc.).
- Chaque image est attendue dans :
  ```
  public/images/landing/<slug>.jpeg
  ```
- Si une image n’existe pas, l’aperçu sera cassé.

---

## ✏️ Ajouter un nouveau lien personnalisé

1. Ajoute ton slug dans `ALL_SLUGS` dans :
```bash
/scripts/generate-landing-pages.sh
```

2. Lancer :
```bash
./scripts/generate-landing-pages.sh
```

3. Ajoute ton image dans :
```bash
/public/images/landing/<slug>.jpeg
```

✅ Ton lien est prêt.
