# 🚀 Vercel Web Analytics - Mise à jour Temps Réel

## ✅ Modifications effectuées

### 1. Migration SQL (`supabase/migrations/20260116_add_realtime_analytics.sql`)

Nouvelle table pour les événements bruts :
- `vercel_analytics_events` : stocke chaque pageview individuellement
- Fonction RPC `online_sessions(project_id, minutes)` : calcule les utilisateurs en ligne
- Index de performance pour queries rapides
- Contrainte unique pour éviter les doublons exacts

### 2. Drain Vercel (`app/api/vercel/drain/route.ts`)

**Améliorations de sécurité et robustesse** :
- ✅ Validation stricte de la signature HMAC SHA1
- ✅ Gestion d'erreur JSON.parse avec try/catch
- ✅ Validation que le payload est un array
- ✅ Filtrage des events invalides (sans projectId/timestamp)
- ✅ Logs améliorés pour debugging

**Nouvelle fonctionnalité - Double insertion** :
1. Insert dans `vercel_analytics_events` (événements bruts pour temps réel)
2. Upsert dans `vercel_analytics` (agrégation journalière, logique existante préservée)

### 3. API Analytics (`app/api/vercel/analytics/route.ts`)

**Nouveau calcul temps réel** :
- Appel RPC `online_sessions()` pour compter les sessions actives (5 min)
- Retourne toujours `onlineUsers` même si 0
- Guard `Array.isArray()` sur les données Supabase
- Logs enrichis avec le nombre d'utilisateurs en ligne

### 4. Dashboard (`components/dashboard/vercel-stats.tsx`)

**Polling temps réel** :
- ✅ Refetch automatique toutes les 10 secondes
- ✅ Cleanup de l'interval au unmount
- ✅ Guard `Array.isArray()` pour éviter les crashes
- ✅ Carte "En ligne maintenant" toujours visible (affiche 0 si aucun visiteur)
- ✅ Animation pulse sur l'indicateur si utilisateurs > 0

### 5. Documentation (`docs/VERCEL_ANALYTICS_SETUP.md`)

Guide complet :
- Installation et configuration du Drain
- Variables d'environnement requises
- Vérification et dépannage
- Architecture du système
- Notes sur les limitations et évolutions

### 6. Scripts de test

- `scripts/test-vercel-drain.ts` : Script Node.js pour tester l'endpoint
- `test-drain.sh` : Script shell wrapper

## 🎯 Résultat final

### Avant
- ❌ Pas de temps réel
- ❌ onlineUsers toujours à 0
- ❌ Pas de polling (données statiques)
- ⚠️ Drain fragile (pas de validation stricte)

### Après
- ✅ Temps quasi-réel (polling 10s)
- ✅ Calcul des utilisateurs en ligne (5 min glissantes)
- ✅ Données actualisées automatiquement
- ✅ Drain robuste (validation, gestion d'erreurs)
- ✅ Double stockage : agrégé (historique) + brut (temps réel)
- ✅ Compatibilité totale avec l'existant

## 📋 Checklist d'installation

- [ ] 1. Exécuter la migration SQL dans Supabase
- [ ] 2. Ajouter `DRAIN_SIGNATURE_SECRET` dans `.env.local` et Vercel
- [ ] 3. Configurer le Drain dans Vercel Dashboard (Team Settings > Drains)
- [ ] 4. Déployer sur Vercel
- [ ] 5. Tester avec `npm run test:drain` ou visiter le site
- [ ] 6. Vérifier les logs Vercel et Supabase
- [ ] 7. Rafraîchir le dashboard et observer "En ligne maintenant"

## 🔗 Fichiers modifiés

```
✨ Nouveaux fichiers :
├── supabase/migrations/20260116_add_realtime_analytics.sql
├── docs/VERCEL_ANALYTICS_SETUP.md
├── scripts/test-vercel-drain.ts
└── test-drain.sh

🔧 Fichiers modifiés :
├── app/api/vercel/drain/route.ts
├── app/api/vercel/analytics/route.ts
└── components/dashboard/vercel-stats.tsx
```

## 🚨 Points d'attention

1. **Migration SQL requise** : Sans elle, les nouveaux endpoints crasheront (table manquante)

2. **Secret de signature** : Doit être identique dans :
   - `.env.local` (dev)
   - Variables Vercel (prod)
   - Configuration du Drain Vercel

3. **Pas d'historique avant le Drain** : Normal, Vercel ne fournit pas d'API publique

4. **Project ID requis** : Passer le bon `projectId` au composant `<VercelStats />`

## 🧪 Tester localement

```bash
# 1. Démarrer le serveur de dev
npm run dev

# 2. Dans un autre terminal, tester le drain
DRAIN_SIGNATURE_SECRET=your_secret npx tsx scripts/test-vercel-drain.ts

# Ou avec le script shell
chmod +x test-drain.sh
DRAIN_SIGNATURE_SECRET=your_secret ./test-drain.sh
```

## 📊 Vérifier que ça marche

1. **Supabase** : Vérifier qu'il y a des lignes dans `vercel_analytics_events`
2. **Dashboard** : La carte "En ligne maintenant" s'actualise toutes les 10s
3. **Logs Vercel** : Voir `✅ [DRAIN] Stored X raw pageview events`

---

**Date** : 16 janvier 2026  
**Statut** : ✅ Prêt pour production  
**Breaking changes** : ❌ Aucun (100% rétrocompatible)
