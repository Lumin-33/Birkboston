# 🚀 Quick Start - Système de Templates

## 1️⃣ Migration DB (UNE SEULE FOIS)

```bash
# Ouvre Supabase Dashboard → SQL Editor
# Copie/colle et exécute:
supabase/migrations/init_template_payment_methods.sql
```

## 2️⃣ Test Local

```bash
# Démarrer le serveur
npm run dev

# Tester les APIs
node scripts/test-template-system.js

# Accéder au dashboard
# http://localhost:3000/dashboard/templates
```

## 3️⃣ Utilisation

1. Va sur `/dashboard/templates`
2. Sélectionne une **boutique** (dropdown en haut)
3. Sélectionne un **template** (grid)
4. Coche/décoche les **méthodes de paiement**
5. Clique **"Sauvegarder"**
6. ✅ Config enregistrée!

## 4️⃣ Vérifications Rapides

```bash
# Templates disponibles
curl http://localhost:3000/api/dashboard/templates | jq

# Boutiques actives
curl http://localhost:3000/api/dashboard/all-shops | jq

# Config d'un template (remplace SHOP_ID)
curl "http://localhost:3000/api/dashboard/templates/birkboston/config?shop_id=SHOP_ID" | jq
```

## 5️⃣ Fichiers Créés

✅ `app/api/dashboard/templates/[slug]/config/route.ts` - API config
✅ `app/api/dashboard/all-shops/route.ts` - API liste shops
✅ `app/dashboard/templates/page.tsx` - Interface (modifié)
✅ `app/dashboard/templates/page.module.css` - Styles
✅ `supabase/migrations/init_template_payment_methods.sql` - Migration
✅ `docs/TEMPLATE_SYSTEM_SETUP.md` - Guide complet
✅ `TEMPLATE_SYSTEM_SUMMARY.md` - Résumé
✅ `scripts/test-template-system.js` - Tests

## 6️⃣ Tables DB Créées

- `template_configs` - Config par boutique
- `template_payment_methods` - Méthodes disponibles
- `shop_payment_methods` - Méthodes actives
- `shop_deployments` - Historique déploiements
- `template_config_logs` - Audit trail

## 7️⃣ En Cas de Problème

```bash
# Relancer le serveur
npm run dev

# Vérifier les logs
# Console navigateur (F12)
# Supabase Dashboard → Logs

# Vérifier les erreurs
npm run build
```

## 🎯 Prochaines Étapes

- [ ] Ajouter RLS sur les tables
- [ ] Ajouter config couleurs
- [ ] Ajouter config fonts
- [ ] Intégrer auto-déploiement Vercel

---

**Tout fonctionne sans casser le code existant!** 🚀
