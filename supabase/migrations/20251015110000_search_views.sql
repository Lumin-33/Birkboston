-- Helper to extract minimum price in euros from a categories JSONB array
CREATE OR REPLACE FUNCTION public.extract_min_price_euros(categories jsonb)
RETURNS numeric LANGUAGE sql IMMUTABLE AS $$
  WITH items AS (
    SELECT
      CASE
        WHEN (val->>'price') ~ '^[0-9]+(\.[0-9]+)?$' THEN (val->>'price')::numeric
        WHEN (val->>'min_price') ~ '^[0-9]+(\.[0-9]+)?$' THEN (val->>'min_price')::numeric
        WHEN (val->>'fromPrice') ~ '^[0-9]+(\.[0-9]+)?$' THEN (val->>'fromPrice')::numeric
        WHEN (val->>'from_price') ~ '^[0-9]+(\.[0-9]+)?$' THEN (val->>'from_price')::numeric
        WHEN (val->>'amount') ~ '^[0-9]+(\.[0-9]+)?$' THEN (val->>'amount')::numeric
        ELSE NULL
      END AS n
    FROM jsonb_array_elements(coalesce(categories, '[]'::jsonb)) AS val
  )
  SELECT MIN(CASE WHEN n >= 1000 THEN n/100 ELSE n END) FROM items WHERE n IS NOT NULL;
$$;

-- Aggregate sessions per event: first/last date, months list, min price across sessions/categories
CREATE OR REPLACE VIEW public.event_sessions_agg AS
SELECT
  es.event_id,
  MIN(es.starts_at) AS first_session_at,
  MAX(es.starts_at) AS last_session_at,
  array_agg(DISTINCT to_char(es.starts_at, 'YYYY-MM')) AS months,
  MIN(public.extract_min_price_euros(es.categories)) AS min_price_from_categories
FROM public.event_sessions es
WHERE es.is_active = true
GROUP BY es.event_id;

-- Search index view combining events and aggregated sessions
CREATE OR REPLACE VIEW public.event_search_index AS
SELECT
  e.id,
  e.shop_id,
  e.slug,
  e.title,
  e.artist,
  e.venue,
  e.city,
  e.is_active,
  e.created_at,
  e.image_url,
  e.images,
  e.date_range,
  COALESCE(e.from_price, s.min_price_from_categories) AS from_price_euros,
  s.first_session_at,
  s.last_session_at,
  s.months
FROM public.events e
LEFT JOIN public.event_sessions_agg s ON s.event_id = e.id
WHERE e.is_active = true;

-- Month index view for facet counts (one row per event/month)
CREATE OR REPLACE VIEW public.event_months_index AS
SELECT
  e.id AS event_id,
  e.shop_id,
  e.slug,
  e.title,
  e.artist,
  e.venue,
  e.city,
  e.is_active,
  m AS month
FROM public.event_search_index e
LEFT JOIN LATERAL unnest(COALESCE(e.months, ARRAY[]::text[])) AS m ON TRUE;
