# Vercel Web Analytics - Configuration Complète

## 🎯 Vue d'ensemble

Ce système collecte les analytics Vercel en temps quasi-réel via un **Drain** configuré dans votre équipe Vercel, et les affiche dans le dashboard avec :
- **Total des visites** (agrégées par jour)
- **Utilisateurs en ligne** (sessions actives dans les 5 dernières minutes)
- **Moyenne par jour**
- **Jour pic**

## 📋 Prérequis

1. Projet déployé sur Vercel avec Web Analytics activé
2. Compte Supabase avec accès à la base de données
3. Accès aux paramètres de l'équipe Vercel (Team Settings)

## 🚀 Installation

### 1. Migration de la base de données

Exécutez le script SQL de migration dans votre console Supabase :

```bash
# Chemin du fichier
supabase/migrations/20260116_add_realtime_analytics.sql
```

Ce script crée :
- Table `vercel_analytics_events` (événements bruts)
- Fonction RPC `online_sessions()` (calcul des utilisateurs en ligne)
- Index de performance
- Contrainte unique pour éviter les doublons exacts

### 2. Configuration des variables d'environnement

Ajoutez dans `.env.local` :

```env
# Supabase (déjà configuré normalement)
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here

# Vercel Drain Signature (généré à l'étape 3)
DRAIN_SIGNATURE_SECRET=your_random_secret_here
```

**⚠️ Important** : `SUPABASE_SERVICE_ROLE_KEY` ne doit JAMAIS être exposée côté client. Elle est utilisée uniquement dans les routes API.

### 3. Configuration du Drain Vercel

#### a) Générer un secret de signature

```bash
# Générer un secret aléatoire sécurisé
openssl rand -hex 32
```

Copiez le résultat dans `DRAIN_SIGNATURE_SECRET` (fichier `.env.local` ET Vercel Environment Variables).

#### b) Créer le Drain dans Vercel

1. Aller sur [Vercel Dashboard](https://vercel.com/dashboard)
2. Sélectionner votre équipe (Team Settings)
3. Aller dans **Drains** > **Add Drain**
4. Sélectionner **Web Analytics**
5. Configuration :
   - **Name** : `Lumin33 Analytics`
   - **Endpoint URL** : `https://votre-domaine.com/api/vercel/drain`
   - **Secret** : Collez le secret généré à l'étape a)
   - **Projects** : Sélectionnez le(s) projet(s) à monitorer

6. **Save** et notez le `Project ID` affiché

#### c) Tester le Drain

```bash
# Vérifier que l'endpoint est accessible
curl https://votre-domaine.com/api/vercel/drain

# Devrait retourner :
# {"ok":true,"message":"Vercel Drain endpoint ready"}
```

### 4. Configuration du Dashboard

Dans votre composant dashboard, passez le `projectId` Vercel :

```tsx
import { VercelStats } from '@/components/dashboard/vercel-stats';

export default function DashboardPage() {
  return (
    <div>
      <VercelStats projectId="prj_xxxxxxxxxxxxx" />
    </div>
  );
}
```

## 🔍 Vérification

### Logs du Drain (Vercel Logs)

Après quelques visites sur votre site :

```
✅ [DRAIN] Received 12 analytics events
✅ [DRAIN] Stored 12 raw pageview events
✅ [DRAIN] Stored 1 pageview stats
```

### Logs de l'API Analytics (Next.js Console)

```
📊 Fetching analytics from Vercel Drain (Supabase) [2026-01-15 → 2026-01-16]...
✅ Analytics retrieved from Supabase: 2 days, 234 total visits, 3 online [2026-01-15 → 2026-01-16]
```

### Données dans Supabase

**Table `vercel_analytics`** (agrégation journalière) :
```sql
SELECT project_id, date, pageviews 
FROM vercel_analytics 
ORDER BY date DESC 
LIMIT 10;
```

**Table `vercel_analytics_events`** (événements bruts) :
```sql
SELECT project_id, event_type, path, ts 
FROM vercel_analytics_events 
ORDER BY ts DESC 
LIMIT 20;
```

**Utilisateurs en ligne** :
```sql
SELECT online_sessions('prj_xxxxxxxxxxxxx', 5);
```

## 🔧 Dépannage

### Aucune donnée n'apparaît

1. **Vérifier que le Drain est actif** :
   - Vercel Dashboard > Drains > Status doit être "Active"
   - Vérifier les logs Vercel pour voir si des events sont envoyés

2. **Vérifier la signature** :
   - Le `DRAIN_SIGNATURE_SECRET` doit être identique dans :
     - Variables d'environnement Vercel (production)
     - Fichier `.env.local` (développement)
     - Configuration du Drain Vercel

3. **Vérifier les permissions Supabase** :
   ```sql
   -- Vérifier que le service_role peut insérer
   SELECT current_user;
   ```

4. **Tester manuellement** :
   ```bash
   # Envoyer un event de test (avec la vraie signature)
   # Voir le script test-drain.ts pour un exemple
   ```

### "Invalid signature" (403)

- Le secret configuré dans Vercel Drain ne correspond pas à `DRAIN_SIGNATURE_SECRET`
- Regénérez le secret et mettez à jour les deux endroits

### "No data received yet from Vercel Drain"

C'est **normal** si :
- Le Drain vient d'être créé (pas d'historique)
- Aucune visite récente sur le site
- Le site n'a pas Vercel Web Analytics activé

**Solution** : Visitez le site quelques fois, attendez 1-2 minutes, et rafraîchissez le dashboard.

### Utilisateurs en ligne toujours à 0

- Vérifier que la fonction RPC `online_sessions()` existe :
  ```sql
  SELECT routine_name FROM information_schema.routines 
  WHERE routine_name = 'online_sessions';
  ```
- Vérifier qu'il y a des events récents (< 5 minutes) :
  ```sql
  SELECT COUNT(*) FROM vercel_analytics_events 
  WHERE ts >= NOW() - INTERVAL '5 minutes';
  ```

## 📊 Architecture

```
Visiteur sur le site
        ↓
Vercel Web Analytics (script injecté)
        ↓
Vercel Drain (POST /api/vercel/drain)
        ↓
    ┌───────────────────────────────┐
    │  Signature vérifiée (HMAC)    │
    └───────────────────────────────┘
        ↓
    ┌───────────────────────────────┐
    │  Insert dans 2 tables :       │
    │  1. vercel_analytics_events   │ → Temps réel (5 min)
    │  2. vercel_analytics          │ → Agrégation journalière
    └───────────────────────────────┘
        ↓
Dashboard (polling 10s)
        ↓
GET /api/vercel/analytics?projectId=xxx
        ↓
    ┌───────────────────────────────┐
    │  SELECT vercel_analytics      │ → Total, Moyenne, Pic
    │  RPC online_sessions()        │ → Utilisateurs en ligne
    └───────────────────────────────┘
        ↓
Affichage des cartes
```

## 🔐 Sécurité

- ✅ Signature HMAC SHA1 vérifiée sur tous les events
- ✅ Constant-time comparison pour éviter timing attacks
- ✅ `SUPABASE_SERVICE_ROLE_KEY` jamais exposée côté client
- ✅ Validation stricte du payload (array, champs requis)
- ✅ Rate limiting recommandé (via middleware Vercel ou Supabase RLS)

## 📈 Performance

### Optimisations en place :
- Index sur `(project_id, ts DESC)` pour les queries temporelles
- Index sur `(project_id, session_id, ts DESC)` pour online_sessions()
- Upsert avec `ON CONFLICT` pour éviter les duplications
- `ignoreDuplicates: true` sur les inserts bruts

### Recommandations futures :
- **Partitionnement** : Si > 1M events/mois, partitionner `vercel_analytics_events` par mois
- **TTL/Archivage** : Supprimer les events > 90 jours (via cron job)
- **CDN Cache** : Mettre en cache `/api/vercel/analytics` avec `stale-while-revalidate`

## 📝 Notes importantes

### Limitations

1. **Pas d'historique avant la création du Drain** :
   - Vercel ne fournit pas d'API publique pour récupérer l'historique Web Analytics
   - Seules les données collectées APRÈS la création du Drain sont disponibles

2. **Délai de réception** :
   - Les events sont envoyés par batch par Vercel (généralement < 1 minute)
   - Le polling du dashboard est de 10 secondes
   - Donc "temps réel" = ~1-2 minutes de latence max

3. **Doublons possibles** :
   - Si Vercel ré-envoie un batch, l'index unique évite les doublons exacts
   - Mais des variations mineures (timestamp légèrement différent) peuvent créer des doublons

### Évolutions possibles

- [ ] Ajouter des filtres par date/plage dans le dashboard
- [ ] Ajouter des graphiques avec Chart.js ou Recharts
- [ ] Stocker les custom events (actuellement ignorés)
- [ ] Ajouter des alertes (ex: trafic anormal)
- [ ] Export CSV des statistiques

## 🆘 Support

En cas de problème :
1. Vérifier les logs Vercel (Function Logs)
2. Vérifier les logs Supabase (Table Editor > Logs)
3. Consulter la documentation officielle : https://vercel.com/docs/observability/web-analytics

---

**Dernière mise à jour** : 16 janvier 2026
