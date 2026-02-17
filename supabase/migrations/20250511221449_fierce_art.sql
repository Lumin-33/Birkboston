/*
  # Création de la table des boutiques

  1. Nouvelle Table
    - shops: Informations des boutiques
      - id (uuid, primary key)
      - name (text)
      - slug (text, unique)
      - supplier_id (uuid, foreign key)
      - template (text)
      - settings (jsonb)
      - created_at (timestamptz)
      - updated_at (timestamptz)

  2. Security
    - Enable RLS
    - Add policies for suppliers
*/

CREATE TABLE IF NOT EXISTS shops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  supplier_id uuid NOT NULL REFERENCES suppliers(id),
  template text DEFAULT 'default',
  settings jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE shops ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Suppliers can read own shops" ON shops
  FOR SELECT TO authenticated
  USING (supplier_id IN (
    SELECT id FROM suppliers WHERE email = auth.jwt()->>'email'
  ));

CREATE POLICY "Suppliers can update own shops" ON shops
  FOR UPDATE TO authenticated
  USING (supplier_id IN (
    SELECT id FROM suppliers WHERE email = auth.jwt()->>'email'
  ))
  WITH CHECK (supplier_id IN (
    SELECT id FROM suppliers WHERE email = auth.jwt()->>'email'
  ));

-- Indexes
CREATE INDEX shops_supplier_id_idx ON shops(supplier_id);
CREATE INDEX shops_slug_idx ON shops(slug);