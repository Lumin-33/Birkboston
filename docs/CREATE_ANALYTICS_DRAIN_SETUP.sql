-- Create analytics_stats table (if not exists)
-- Run this in Supabase SQL editor

CREATE TABLE IF NOT EXISTS public.analytics_stats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id VARCHAR(255) NOT NULL,
  date DATE NOT NULL,
  pageviews INTEGER DEFAULT 0,
  owner_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(project_id, date)
);

-- Create or replace upsert function
CREATE OR REPLACE FUNCTION upsert_analytics_stats(p_stats JSONB[])
RETURNS TABLE(success BOOLEAN, message TEXT) AS $$
DECLARE
  stat JSONB;
BEGIN
  FOREACH stat IN ARRAY p_stats
  LOOP
    INSERT INTO public.analytics_stats (project_id, date, pageviews, owner_id, created_at, updated_at)
    VALUES (
      stat->>'project_id',
      (stat->>'date')::DATE,
      (stat->>'pageviews')::INTEGER,
      stat->>'owner_id',
      NOW(),
      NOW()
    )
    ON CONFLICT (project_id, date) DO UPDATE
    SET 
      pageviews = analytics_stats.pageviews + EXCLUDED.pageviews,
      updated_at = NOW();
  END LOOP;
  
  RETURN QUERY SELECT TRUE::BOOLEAN, 'Analytics stats upserted'::TEXT;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT EXECUTE ON FUNCTION upsert_analytics_stats(JSONB[]) TO authenticated, anon;
