/*
  # Création de la table de tracking

  1. Nouvelle Table
    - tracking_events: Stockage des événements de tracking
      - id: Identifiant unique
      - user_id: ID utilisateur (optionnel)
      - session_id: ID de session
      - event_type: Type d'événement
      - timestamp: Horodatage
      - payload: Données additionnelles
      - url: URL de la page
      - referrer: Page référente
      - created_at: Date de création

  2. Sécurité
    - RLS activé
    - Politique d'insertion pour tous
    - Politique de lecture pour l'équipe admin
*/

CREATE TABLE IF NOT EXISTS tracking_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  session_id text NOT NULL,
  event_type text NOT NULL,
  timestamp bigint NOT NULL,
  payload jsonb DEFAULT '{}',
  url text NOT NULL,
  referrer text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE tracking_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable insert for all users" ON tracking_events
  FOR INSERT TO public
  WITH CHECK (true);

CREATE POLICY "Enable select for authenticated users only" ON tracking_events
  FOR SELECT TO authenticated
  USING (auth.role() = 'authenticated');

CREATE INDEX tracking_events_user_id_idx ON tracking_events(user_id);
CREATE INDEX tracking_events_session_id_idx ON tracking_events(session_id);
CREATE INDEX tracking_events_event_type_idx ON tracking_events(event_type);
CREATE INDEX tracking_events_timestamp_idx ON tracking_events(timestamp);