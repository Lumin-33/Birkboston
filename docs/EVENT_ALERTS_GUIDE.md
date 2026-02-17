# Configuration des alertes événements

## 🎯 Fonctionnalités

Le système d'alertes événements permet d'envoyer des emails marketing professionnels à vos leads pour promouvoir des événements (concerts, spectacles, etc.).

### ✨ Caractéristiques principales

- **Template dynamique** avec compte à rebours en temps réel
- **Upload d'images** : bannière et photo de l'artiste
- **Biographie de l'artiste** intégrée dans l'email
- **Envoi ciblé** : sélection de leads ou envoi global
- **Planification automatique** : rappels 24h avant l'événement
- **Design responsive** optimisé mobile et desktop
- **Tracking des envois** avec logging en base de données

---

## 📋 Configuration requise

### 1. Variables d'environnement

**Les alertes événements utilisent la même authentification que `send-email/route.ts`.**

Assurez-vous d'avoir ces variables dans votre `.env.local` :

```bash
# API Brevo (pour l'envoi d'emails) - mêmes variables que send-email
BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxx
ADMIN_SENDER_EMAIL=admin@lumin33.fr
ADMIN_SENDER_NAME=LUMIN33

# Supabase (base de données)
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here

# Authentification (utilisée par send-email et event-alerts)
SEND_EMAIL_SECRET=votre-secret-email-unique
SEND_EMAIL_SECRET=votre-secret-email-unique  # Exposé au client

# Pour les cron jobs (Vercel)
CRON_SECRET=votre-secret-cron-unique

# URL de base de votre site
NEXT_PUBLIC_BASE_URL=https://votresite.com
```

⚠️ **Important** : `SEND_EMAIL_SECRET` est exposé au client, utilisez une valeur robuste.

### 2. Migration de la base de données

Exécutez la migration SQL pour créer les tables nécessaires :

```bash
# Connectez-vous à votre Supabase
psql -h db.xxxxxx.supabase.co -U postgres

# Exécutez le fichier de migration
\i supabase/migrations/create_event_alerts_tables.sql
```

Ou via l'interface Supabase :
1. Allez dans **SQL Editor**
2. Copiez le contenu de `supabase/migrations/create_event_alerts_tables.sql`
3. Exécutez le script

### 3. Configuration Vercel Cron (pour les rappels automatiques)

Si vous utilisez Vercel, ajoutez dans votre configuration :

**vercel.json** (fusionner avec l'existant) :
```json
{
  "crons": [
    {
      "path": "/api/cron/send-scheduled-alerts",
      "schedule": "0 * * * *"
    }
  ]
}
```

Ajoutez la variable `CRON_SECRET` dans les **Environment Variables** de Vercel.

---

## 🚀 Utilisation

### Dans le dashboard Leads

1. **Accédez à la page Leads** : `/dashboard/leads`

2. **Sélection des destinataires** :
   - Cochez les leads individuellement
   - Ou utilisez la checkbox "Tout sélectionner"
   - Ou cliquez sur "Alerte événement (tous)" pour envoyer à tous

3. **Configurez l'alerte** :
   - Cliquez sur le bouton **"Alerte événement"**
   - Remplissez le formulaire :
     - Nom de l'artiste
     - Biographie (description qui apparaîtra dans l'email)
     - Date et heure de l'événement
     - Date et heure de mise en vente des billets
     - Lieu de l'événement
     - URL de réservation
     - Upload de la bannière (recommandé : 1200x400px)
     - Upload de la photo de l'artiste (carré recommandé)

4. **Options avancées** :
   - Cochez "Planifier des rappels automatiques" pour envoyer un email 24h avant l'événement

5. **Envoyez** :
   - Cliquez sur "Envoyer à X lead(s)"
   - L'envoi commence immédiatement

---

## 📧 Aperçu de l'email

L'email généré contient :

- **Bannière** en-tête (image uploadée)
- **Section artiste** avec photo circulaire et nom
- **Biographie** de l'artiste
- **Compte à rebours dynamique** en temps réel (jours, heures, minutes, secondes)
- **Détails de l'événement** :
  - Date et heure
  - Lieu
  - Date de mise en vente des billets
- **Bouton CTA** "Réserver mes billets"
- **Footer** avec liens de désinscription

### Exemple visuel :

```
┌─────────────────────────────────────────┐
│     [BANNIÈRE DE L'ÉVÉNEMENT]          │
├─────────────────────────────────────────┤
│  [Photo]  BRUNO MARS                    │
│           The Romantic Tour             │
│                                         │
│  Artiste pop multi-récompensé...       │
├─────────────────────────────────────────┤
│     ⚡ ALERTE ÉVÉNEMENT ⚡              │
│                                         │
│  🎫 Mise en vente des billets dans :   │
│  ┌────┬────┬────┬────┐                 │
│  │ 05 │ 12 │ 34 │ 56 │                 │
│  │JOURS│HRS│MIN│SEC│                   │
│  └────┴────┴────┴────┘                 │
│                                         │
│  📅 21 juin 2026 • 📍 Stade de France  │
│  🎫 Vente : 15 mai 2026, 10h00         │
│                                         │
│     [🎟️ RÉSERVER MES BILLETS]         │
└─────────────────────────────────────────┘
```

---

## 🔄 Système de rappels automatiques

Lorsque activé, le système :

1. **Enregistre** l'alerte dans `scheduled_event_alerts`
2. **Calcule** la date de rappel (24h avant l'événement)
3. **Exécute** via cron job toutes les heures
4. **Envoie** automatiquement à l'approche de l'événement
5. **Désactive** l'alerte après l'événement

### Monitoring des envois planifiés

Requête SQL pour voir les alertes planifiées :

```sql
SELECT 
  artist_name,
  event_date,
  next_send_at,
  active,
  created_at
FROM scheduled_event_alerts
WHERE active = TRUE
ORDER BY next_send_at ASC;
```

---

## 📊 Tracking et analytics

### Voir les logs d'envoi

```sql
SELECT 
  artist_name,
  email,
  sent_at,
  event_date
FROM event_alerts_log
ORDER BY sent_at DESC
LIMIT 100;
```

### Statistiques par événement

```sql
SELECT 
  artist_name,
  event_date,
  COUNT(*) as emails_sent,
  MIN(sent_at) as first_sent,
  MAX(sent_at) as last_sent
FROM event_alerts_log
GROUP BY artist_name, event_date
ORDER BY event_date DESC;
```

---

## 🎨 Personnalisation du template

Pour modifier l'apparence de l'email, éditez :

**`lib/email-templates/event-alert.tsx`**

### Couleurs principales :

```css
--primary-gradient: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
--cta-color: #13C49B;
--text-primary: #1a1a1a;
```

### Sections modifiables :

- **Styles CSS** : dans la balise `<style>`
- **Structure HTML** : dans le template
- **JavaScript du countdown** : dans la balise `<script>`

---

## 🛠️ Dépannage

**Note** : Le système utilise **Brevo** pour l'envoi d'emails (même configuration que `send-email/route.ts`) et la même authentification via `SEND_EMAIL_SECRET`.

### Les emails ne sont pas envoyés

1. Vérifiez `BREVO_API_KEY` dans `.env.local`
2. Vérifiez `SEND_EMAIL_SECRET` et `SEND_EMAIL_SECRET` (doivent avoir la même valeur)
3. Vérifiez que le domaine est vérifié dans Brevo
4. Vérifiez `ADMIN_SENDER_EMAIL` et `ADMIN_SENDER_NAME`
5. Consultez les logs Vercel pour les erreurs

### Les images ne s'affichent pas

1. Vérifiez que le dossier `public/uploads/events/` existe
2. Vérifiez les permissions d'écriture
3. En production, utilisez un CDN (Cloudinary, S3, etc.)

### Le compte à rebours ne fonctionne pas

1. Le JavaScript peut être bloqué par certains clients email
2. Utilisez une version statique en fallback
3. Testez avec Gmail, Outlook, etc.

### Les rappels automatiques ne fonctionnent pas

1. Vérifiez la configuration du cron dans `vercel.json`
2. Vérifiez `CRON_SECRET` dans les variables Vercel
3. Consultez les logs du cron job dans Vercel

---

## 🔐 Sécurité

- **Authentification** : Tous les endpoints admin vérifient `x-admin-secret`
- **Cron protection** : Le cron job vérifie `CRON_SECRET`
- **Upload sécurisé** : Validation du type de fichier
- **SQL injection** : Utilisation de requêtes paramétrées Supabase

---

## 📝 Améliorations futures

- [ ] Support de plusieurs langues
- [ ] Templates d'événements prédéfinis
- [ ] A/B testing des emails
- [ ] Statistiques de clic et d'ouverture
- [ ] Intégration avec Google Analytics
- [ ] Preview de l'email avant envoi
- [ ] Envoi de tests à un email spécifique
- [ ] Gestion de listes de diffusion

---

## 📞 Support

Pour toute question ou problème :

1. Consultez les logs dans Vercel
2. Vérifiez la console Supabase
3. Examinez les erreurs dans le navigateur
4. Contactez l'équipe de développement

---

**Version** : 1.0.0  
**Dernière mise à jour** : Janvier 2026
