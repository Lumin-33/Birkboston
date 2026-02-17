-- Script d'initialisation pour les méthodes de paiement des templates
-- À exécuter dans Supabase SQL Editor

-- ============================================
-- 1. Créer les tables manquantes (si nécessaire)
-- ============================================

-- Table: Configuration des templates par boutique
CREATE TABLE IF NOT EXISTS public.template_configs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  template_slug text NOT NULL,
  shop_id uuid NOT NULL,
  shop_slug text NOT NULL,
  payment_methods text[] DEFAULT '{}'::text[],
  colors jsonb DEFAULT '{}'::jsonb,
  fonts jsonb DEFAULT '{}'::jsonb,
  layout_options jsonb DEFAULT '{}'::jsonb,
  updated_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT template_configs_pkey PRIMARY KEY (id),
  CONSTRAINT template_configs_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES public.shops(id) ON DELETE CASCADE,
  CONSTRAINT template_configs_unique UNIQUE(shop_id, template_slug)
);

-- Table: Méthodes de paiement disponibles par template
CREATE TABLE IF NOT EXISTS public.template_payment_methods (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  template_slug text NOT NULL,
  payment_method_id text NOT NULL,
  name text NOT NULL,
  description text,
  icon_url text,
  config jsonb DEFAULT '{}'::jsonb,
  is_default boolean DEFAULT false,
  position integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT template_payment_methods_pkey PRIMARY KEY (id),
  CONSTRAINT template_payment_methods_unique UNIQUE(template_slug, payment_method_id)
);

-- Table: Méthodes de paiement activées pour chaque boutique
CREATE TABLE IF NOT EXISTS public.shop_payment_methods (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL,
  template_payment_method_id uuid NOT NULL,
  is_enabled boolean DEFAULT true,
  config jsonb DEFAULT '{}'::jsonb,
  order_position integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT shop_payment_methods_pkey PRIMARY KEY (id),
  CONSTRAINT shop_payment_methods_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES public.shops(id) ON DELETE CASCADE,
  CONSTRAINT shop_payment_methods_tpm_id_fkey FOREIGN KEY (template_payment_method_id) REFERENCES public.template_payment_methods(id) ON DELETE CASCADE,
  CONSTRAINT shop_payment_methods_unique UNIQUE(shop_id, template_payment_method_id)
);

-- Table: Historique des déploiements
CREATE TABLE IF NOT EXISTS public.shop_deployments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL,
  template_slug text NOT NULL,
  vercel_project_id text,
  vercel_deployment_id text,
  github_commit_sha text,
  status text DEFAULT 'pending'::text CHECK (status = ANY (ARRAY['pending'::text, 'building'::text, 'ready'::text, 'failed'::text])),
  deployment_url text,
  error_message text,
  started_at timestamp with time zone,
  completed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT shop_deployments_pkey PRIMARY KEY (id),
  CONSTRAINT shop_deployments_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES public.shops(id) ON DELETE CASCADE
);

-- Table: Logs de changements de configuration
CREATE TABLE IF NOT EXISTS public.template_config_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL,
  template_slug text NOT NULL,
  changed_by uuid NOT NULL,
  change_type text NOT NULL,
  old_value jsonb,
  new_value jsonb,
  deployment_status text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT template_config_logs_pkey PRIMARY KEY (id),
  CONSTRAINT template_config_logs_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES public.shops(id) ON DELETE CASCADE,
  CONSTRAINT template_config_logs_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES auth.users(id)
);

-- ============================================
-- 2. Créer les index pour performance
-- ============================================

CREATE INDEX IF NOT EXISTS idx_template_configs_shop_id ON public.template_configs(shop_id);
CREATE INDEX IF NOT EXISTS idx_template_configs_template_slug ON public.template_configs(template_slug);
CREATE INDEX IF NOT EXISTS idx_shop_payment_methods_shop_id ON public.shop_payment_methods(shop_id);
CREATE INDEX IF NOT EXISTS idx_template_payment_methods_template ON public.template_payment_methods(template_slug);
CREATE INDEX IF NOT EXISTS idx_shop_deployments_shop_id ON public.shop_deployments(shop_id);
CREATE INDEX IF NOT EXISTS idx_shop_deployments_status ON public.shop_deployments(status);
CREATE INDEX IF NOT EXISTS idx_template_config_logs_shop_id ON public.template_config_logs(shop_id);

-- ============================================
-- 3. Seed: Méthodes de paiement pour BirkBoston
-- ============================================

-- Supprimer les anciennes données (seulement si vous voulez reset)
-- DELETE FROM public.template_payment_methods WHERE template_slug IN ('birkboston', 'freshmode', 'default');

-- Ajouter les méthodes de paiement pour BirkBoston
INSERT INTO public.template_payment_methods (template_slug, payment_method_id, name, description, position, is_default)
VALUES
  ('birkboston', 'stripe', 'Stripe', 'Paiement par carte bancaire sécurisé', 1, true),
  ('birkboston', 'mollie', 'Mollie', 'Paiement multicanal (CB, PayPal, etc.)', 2, false),
  ('birkboston', 'paypal', 'PayPal', 'Payer avec votre compte PayPal', 3, false),
  ('birkboston', 'klarna', 'Klarna', 'Paiement en 3 fois sans frais', 4, false),
  ('birkboston', 'apple-pay', 'Apple Pay', 'Paiement rapide via Apple Pay', 5, false),
  ('birkboston', 'google-pay', 'Google Pay', 'Paiement rapide via Google Pay', 6, false)
ON CONFLICT (template_slug, payment_method_id) DO NOTHING;

-- Ajouter aussi pour le template "solena" (alias de birkboston)
INSERT INTO public.template_payment_methods (template_slug, payment_method_id, name, description, position, is_default)
VALUES
  ('freshmode', 'stripe', 'Stripe', 'Paiement par carte bancaire sécurisé', 1, true),
  ('freshmode', 'mollie', 'Mollie', 'Paiement multicanal (CB, PayPal, etc.)', 2, false),
  ('freshmode', 'paypal', 'PayPal', 'Payer avec votre compte PayPal', 3, false),
  ('freshmode', 'klarna', 'Klarna', 'Paiement en 3 fois sans frais', 4, false),
  ('freshmode', 'apple-pay', 'Apple Pay', 'Paiement rapide via Apple Pay', 5, false),
  ('freshmode', 'google-pay', 'Google Pay', 'Paiement rapide via Google Pay', 6, false)
ON CONFLICT (template_slug, payment_method_id) DO NOTHING;

-- Ajouter aussi pour le template "default"
INSERT INTO public.template_payment_methods (template_slug, payment_method_id, name, description, position, is_default)
VALUES
  ('default', 'stripe', 'Stripe', 'Paiement par carte bancaire sécurisé', 1, true),
  ('default', 'mollie', 'Mollie', 'Paiement multicanal (CB, PayPal, etc.)', 2, false),
  ('default', 'paypal', 'PayPal', 'Payer avec votre compte PayPal', 3, false)
ON CONFLICT (template_slug, payment_method_id) DO NOTHING;

-- ============================================
-- 4. Vérification
-- ============================================

-- Vérifier les méthodes créées
SELECT template_slug, payment_method_id, name, position, is_default
FROM public.template_payment_methods
ORDER BY template_slug, position;

-- Résultat attendu:
-- birkboston | stripe     | Stripe     | 1 | true
-- birkboston | mollie     | Mollie     | 2 | false
-- birkboston | paypal     | PayPal     | 3 | false
-- etc.
