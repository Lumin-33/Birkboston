-- =========================================================
-- 1) Table d'événements bruts (pour le "realtime")
-- =========================================================
create table if not exists public.vercel_analytics_events (
  id bigserial primary key,
  project_id text not null,
  owner_id text null,
  event_type text not null,         -- 'pageview' | 'event'
  path text null,
  session_id text null,
  device_id text null,
  country text null,
  city text null,
  ts timestamptz not null
);

comment on table public.vercel_analytics_events is
  'Raw Vercel Web Analytics events received via Drains (pageview/events). Used for realtime dashboards.';

-- Index principaux (performance)
create index if not exists vercel_analytics_events_project_ts_idx
  on public.vercel_analytics_events (project_id, ts desc);

create index if not exists vercel_analytics_events_project_session_ts_idx
  on public.vercel_analytics_events (project_id, session_id, ts desc);

-- (Optionnel) index sur path pour top pages
create index if not exists vercel_analytics_events_project_path_ts_idx
  on public.vercel_analytics_events (project_id, path, ts desc);

-- (Optionnel) si tu veux limiter les doublons "évidents"
-- ⚠️ À activer seulement si tu es OK avec une contrainte unique.
-- Sinon, laisse commenté.
-- create unique index if not exists vercel_analytics_events_dedupe_idx
--   on public.vercel_analytics_events (project_id, session_id, ts, path)
--   where session_id is not null and path is not null;


-- =========================================================
-- 2) Fonction RPC : sessions "en ligne" (fenêtre glissante)
--    online = sessions distinctes sur les N dernières minutes
--    Fallback: utilise device_id si session_id est NULL
-- =========================================================
create or replace function public.online_sessions(p_project_id text, p_minutes int default 5)
returns int
language sql
stable
as $$
  select count(distinct coalesce(e.session_id, e.device_id))::int
  from public.vercel_analytics_events e
  where e.project_id = p_project_id
    and coalesce(e.session_id, e.device_id) is not null
    and e.ts >= now() - make_interval(mins => p_minutes);
$$;

comment on function public.online_sessions(text,int) is
  'Returns count of distinct sessions for a project within the last N minutes (online users estimate).';


-- =========================================================
-- 3) (Optionnel) Fonction RPC : visites par minute (graphe live)
--    Retourne une série minute -> pageviews
-- =========================================================
create or replace function public.visits_per_minute(
  p_project_id text,
  p_minutes int default 60
)
returns table(bucket timestamptz, pageviews bigint)
language sql
stable
as $$
  select
    date_trunc('minute', e.ts) as bucket,
    count(*) as pageviews
  from public.vercel_analytics_events e
  where e.project_id = p_project_id
    and e.event_type = 'pageview'
    and e.ts >= now() - make_interval(mins => p_minutes)
  group by 1
  order by 1 asc;
$$;

comment on function public.visits_per_minute(text,int) is
  'Returns pageviews per minute for the last N minutes for a given project.';


-- =========================================================
-- 4) Sécurité (optionnel mais recommandé)
--    Si tu utilises uniquement la SERVICE_ROLE_KEY côté serveur (API routes),
--    tu peux laisser tel quel.
--    Si tu veux autoriser lecture via client (non recommandé), il faut RLS + policies.
-- =========================================================
-- alter table public.vercel_analytics_events enable row level security;

-- Exemple de policy de lecture (à adapter) :
-- create policy "read own project analytics"
-- on public.vercel_analytics_events
-- for select
-- using (true);

-- ⚠️ Ne mets pas de policy permissive en prod sans contrôle d'accès par projet.
