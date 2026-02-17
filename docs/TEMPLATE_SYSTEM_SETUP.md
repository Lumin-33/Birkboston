# 🚀 Guide de Mise en Place - Système de Templates

## 📋 Résumé des Changements

Le système est maintenant en place pour gérer les templates et leurs configurations (notamment les méthodes de paiement) sans casser le code existant.

### ✅ Fichiers Créés

1. **API Routes**
   - `app/api/dashboard/templates/[slug]/config/route.ts` - Configuration par template
   - `app/api/dashboard/all-shops/route.ts` - Liste des boutiques

2. **Pages Dashboard**
   - `app/dashboard/templates/page.tsx` - Interface de gestion (MODIFIÉ)
   - `app/dashboard/templates/page.module.css` - Styles

3. **Migration Base de Données**
   - `supabase/migrations/init_template_payment_methods.sql` - Tables + seed data

---

## 🔧 Étapes de Déploiement

### 1️⃣ Base de Données (Supabase)

Exécute le script SQL dans Supabase SQL Editor :

```bash
# Ouvre Supabase Dashboard → SQL Editor
# Copie/colle le contenu de:
supabase/migrations/init_template_payment_methods.sql

# Puis clique "Run"
```

Cela va créer :
- ✅ `template_configs` - Configs par boutique
- ✅ `template_payment_methods` - Méthodes disponibles
- ✅ `shop_payment_methods` - Méthodes activées
- ✅ `shop_deployments` - Historique déploiements
- ✅ `template_config_logs` - Audit trail
- ✅ Seed data pour BirkBoston, Solena, Default

### 2️⃣ Vérification des Routes Existantes

Les routes suivantes **existent déjà** et n'ont pas été modifiées :
- ✅ `/api/dashboard/templates` (GET/POST/PUT)
- ✅ `/api/dashboard/shops/create-full` (création boutique complète)
- ✅ `components/templates/ShopTemplateRenderer.tsx`
- ✅ `components/templates/BirkBoston/*`

### 3️⃣ Test Local

```bash
# 1. Démarrer le serveur
npm run dev

# 2. Accéder au dashboard templates
# http://localhost:3000/dashboard/templates

# 3. Vérifier que tu vois:
# - Liste des boutiques (dropdown)
# - Liste des templates (grille)
# - Méthodes de paiement (après sélection)
```

### 4️⃣ Workflow Utilisateur

```
┌─────────────────────────────────────────────────────────┐
│ 1. Dashboard → Templates                                 │
│    ↓                                                     │
│ 2. Sélectionner une boutique (dropdown)                 │
│    ↓                                                     │
│ 3. Sélectionner un template (ex: BirkBoston)            │
│    ↓                                                     │
│ 4. Voir les méthodes de paiement disponibles            │
│    ↓                                                     │
│ 5. Cocher/décocher les méthodes souhaitées              │
│    ↓                                                     │
│ 6. Cliquer "Sauvegarder"                                │
│    ↓                                                     │
│ 7. Config enregistrée en DB ✅                           │
└─────────────────────────────────────────────────────────┘
```

---

## 🎯 Prochaines Étapes (Optionnel)

### A. Auto-déploiement Vercel (si besoin)

Ajouter dans `app/api/dashboard/templates/[slug]/config/route.ts` après la sauvegarde :

```typescript
// Trigger GitHub workflow
await fetch(`https://api.github.com/repos/${owner}/${repo}/dispatches`, {
  method: "POST",
  headers: {
    Authorization: `token ${process.env.GITHUB_TOKEN}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    event_type: "template-config-updated",
    client_payload: { shopId, templateSlug },
  }),
});
```

### B. Page de Création de Boutique

Vérifier que `app/dashboard/shops/create/page.tsx` existe et appelle `/api/dashboard/shops/create-full`.

### C. Preview en Temps Réel

Ajouter un iframe de preview dans `dashboard/templates/page.tsx` :

```tsx
{selectedShop && (
  <iframe
    src={`/dashboard/preview/${selectedShop.slug}`}
    className={styles.preview}
  />
)}
```

---

## 🔍 Vérifications de Sécurité

### RLS (Row Level Security) à Ajouter

Dans Supabase, active RLS sur les nouvelles tables :

```sql
-- Enable RLS
ALTER TABLE public.template_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_config_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Admins peuvent tout faire
CREATE POLICY "Admins can do everything"
ON public.template_configs
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.admins
    WHERE admins.user_id = auth.uid()
  )
);

-- Répéter pour les autres tables...
```

---

## 📊 Tests à Effectuer

### Test 1 : Liste des Templates
```bash
curl http://localhost:3000/api/dashboard/templates
```
Résultat attendu : `{ dbTemplates: [...], fsTemplates: [...] }`

### Test 2 : Liste des Boutiques
```bash
curl http://localhost:3000/api/dashboard/all-shops
```
Résultat attendu : `{ success: true, shops: [...] }`

### Test 3 : Config d'un Template
```bash
curl "http://localhost:3000/api/dashboard/templates/birkboston/config?shop_id=XXX"
```
Résultat attendu : `{ success: true, paymentMethods: [...] }`

### Test 4 : Sauvegarde Config
```bash
curl -X POST "http://localhost:3000/api/dashboard/templates/birkboston/config?shop_id=XXX" \
  -H "Content-Type: application/json" \
  -d '{"paymentMethods":[{"id":"xxx","enabled":true}]}'
```
Résultat attendu : `{ success: true, config: {...} }`

---

## ⚠️ Points d'Attention

1. **Compatibilité Existante**
   - ✅ Aucun fichier existant n'a été cassé
   - ✅ Les routes existantes fonctionnent toujours
   - ✅ Les templates BirkBoston continuent de fonctionner

2. **Migration Supabase**
   - ⚠️ Execute le SQL une seule fois
   - ⚠️ Vérifie que les tables n'existent pas déjà avant

3. **Environnement Variables**
   - Si tu veux l'auto-déploiement : ajoute `GITHUB_TOKEN` et `VERCEL_TOKEN`

---

## 🎉 Résultat Final

Tu peux maintenant :
- ✅ Lister tous les templates disponibles
- ✅ Sélectionner une boutique
- ✅ Choisir un template pour cette boutique
- ✅ Configurer les méthodes de paiement
- ✅ Sauvegarder en base de données
- ✅ (Optionnel) Déclencher un redéploiement Vercel

**Sans casser le code existant!** 🚀
