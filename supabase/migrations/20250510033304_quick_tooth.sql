/*
  # Ajout des tables pour les fournisseurs

  1. Nouvelles Tables
    - `suppliers` : Informations des fournisseurs
      - `id` (uuid, primary key)
      - `name` (text)
      - `email` (text, unique)
      - `phone` (text)
      - `address` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `supplier_orders` : Liaison entre commandes et fournisseurs
      - `id` (uuid, primary key)
      - `order_id` (uuid, foreign key)
      - `supplier_id` (uuid, foreign key)
      - `status` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Add policies for suppliers to access their own data
*/

-- Table des fournisseurs
CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  phone text,
  address text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table de liaison commandes-fournisseurs
CREATE TABLE IF NOT EXISTS supplier_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  supplier_id uuid NOT NULL REFERENCES suppliers(id),
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_status CHECK (status IN ('pending', 'accepted', 'processing', 'shipped', 'delivered', 'cancelled'))
);

-- Activation RLS
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_orders ENABLE ROW LEVEL SECURITY;

-- Policies pour les fournisseurs
CREATE POLICY "Suppliers can read own data" ON suppliers
  FOR SELECT TO authenticated
  USING (auth.uid() IN (
    SELECT id FROM suppliers WHERE email = auth.jwt()->>'email'
  ));

CREATE POLICY "Suppliers can read own orders" ON supplier_orders
  FOR SELECT TO authenticated
  USING (supplier_id IN (
    SELECT id FROM suppliers WHERE email = auth.jwt()->>'email'
  ));

CREATE POLICY "Suppliers can update own orders" ON supplier_orders
  FOR UPDATE TO authenticated
  USING (supplier_id IN (
    SELECT id FROM suppliers WHERE email = auth.jwt()->>'email'
  ))
  WITH CHECK (supplier_id IN (
    SELECT id FROM suppliers WHERE email = auth.jwt()->>'email'
  ));

-- Indexes
CREATE INDEX supplier_orders_supplier_id_idx ON supplier_orders(supplier_id);
CREATE INDEX supplier_orders_order_id_idx ON supplier_orders(order_id);
CREATE INDEX supplier_orders_status_idx ON supplier_orders(status);