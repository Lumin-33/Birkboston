-- ============================================================
-- SCRIPT D'EXÉCUTION DIRECTE DANS SUPABASE (SQL Editor)
-- ============================================================
-- Si les migrations ne s'appliquent pas automatiquement,
-- exécute ce script directement dans:
-- Supabase Dashboard → SQL Editor → Nouvelle requête

-- Vérifier si la colonne existe déjà
DO $$
BEGIN
  -- Ajouter la colonne vercel_project_id si elle n'existe pas
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'shops' AND column_name = 'vercel_project_id'
  ) THEN
    ALTER TABLE shops ADD COLUMN vercel_project_id text DEFAULT NULL;
    RAISE NOTICE 'Colonne vercel_project_id ajoutée à la table shops';
  ELSE
    RAISE NOTICE 'Colonne vercel_project_id existe déjà dans la table shops';
  END IF;
END $$;

-- Créer l'index si nécessaire
CREATE INDEX IF NOT EXISTS shops_vercel_project_id_idx 
ON shops(vercel_project_id);

-- Ajouter des commentaires pour documentation
COMMENT ON COLUMN shops.vercel_project_id IS 
'ID du projet Vercel mappé à cette boutique pour le suivi des Web Analytics';

-- Vérifier le résultat
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'shops' 
ORDER BY ordinal_position;
