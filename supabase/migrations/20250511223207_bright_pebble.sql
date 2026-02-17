/*
  # Ajout des tables pour la gestion des médias et statistiques

  1. Nouvelles Tables
    - `media_assets`
      - `id` (uuid, primary key)
      - `shop_id` (uuid, foreign key)
      - `name` (text)
      - `url` (text)
      - `type` (text)
      - `size` (integer)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `shop_stats`
      - `id` (uuid, primary key)
      - `shop_id` (uuid, foreign key)
      - `views` (integer)
      - `product_clicks` (integer)
      - `orders` (integer)
      - `date` (date)

  2. Security
    - Enable RLS on both tables
    - Add policies for shop owners
*/

-- Table des assets média
CREATE TABLE IF NOT EXISTS media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES shops(id),
  name text NOT NULL,
  url text NOT NULL,
  type text NOT NULL,
  size integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table des statistiques boutique
CREATE TABLE IF NOT EXISTS shop_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES shops(id),
  views integer DEFAULT 0,
  product_clicks integer DEFAULT 0,
  orders integer DEFAULT 0,
  date date NOT NULL DEFAULT CURRENT_DATE,
  UNIQUE(shop_id, date)
);

-- Activation RLS
ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_stats ENABLE ROW LEVEL SECURITY;

-- Policies pour les assets média
CREATE POLICY "Shop owners can manage their media" ON media_assets
  FOR ALL TO authenticated
  USING (shop_id IN (
    SELECT id FROM shops WHERE supplier_id IN (
      SELECT id FROM suppliers WHERE email = auth.jwt()->>'email'
    )
  ))
  WITH CHECK (shop_id IN (
    SELECT id FROM shops WHERE supplier_id IN (
      SELECT id FROM suppliers WHERE email = auth.jwt()->>'email'
    )
  ));

-- Policies pour les statistiques
CREATE POLICY "Shop owners can view their stats" ON shop_stats
  FOR SELECT TO authenticated
  USING (shop_id IN (
    SELECT id FROM shops WHERE supplier_id IN (
      SELECT id FROM suppliers WHERE email = auth.jwt()->>'email'
    )
  ));

-- Indexes
CREATE INDEX media_assets_shop_id_idx ON media_assets(shop_id);
CREATE INDEX shop_stats_shop_id_date_idx ON shop_stats(shop_id, date);