-- Events + Sessions (TicketsMaster)
-- =================================

-- Extensions utiles (si pas déjà installées)
create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

-- TABLE: events
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,

  -- affichage
  artist text not null,
  slug text not null,
  city text not null,
  venue text not null,

  -- méta
  category text,                 -- ex: "CONCERT - POP"
  date_range text,               -- ex: "Du 10 sept 2025 au 15 déc 2025"
  from_price integer not null,   -- en CENTIMES (aligné avec ton code)
  scarcity integer,              -- ex: 15 (pour "Plus que 15")
  is_on_sale_soon boolean not null default false,
  flags jsonb not null default '{}'::jsonb,  -- {eTicket, collector, resale, seatmap, ...}

  -- media
  image text,                    -- cover
  images jsonb not null default '[]'::jsonb, -- galerie

  -- états & audit
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Uniqueness business: un slug par boutique
create unique index if not exists events_shop_slug_uidx
  on public.events (shop_id, slug);

-- Index usuels
create index if not exists events_shop_idx     on public.events (shop_id);
create index if not exists events_city_idx     on public.events (city);
create index if not exists events_category_idx on public.events (category);
create index if not exists events_active_idx   on public.events (is_active);

-- TABLE: event_sessions
-- Permet d’afficher un sélecteur de séance et des catégories/prix par séance
create table if not exists public.event_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,

  starts_at timestamptz,       -- date réelle (si connue)
  starts_at_label text not null, -- ex: "Sam 12 Oct · 20:00" (affichage direct)
  seatmap_url text,              -- optionnel (image/URL)

  -- catégories/prix au format:
  -- [{ "id": "cat-a", "name": "CARRE OR", "price": 9500 }, ...]
  categories jsonb not null default '[]'::jsonb,

  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists event_sessions_event_idx on public.event_sessions (event_id);
create index if not exists event_sessions_active_idx on public.event_sessions (is_active);

-- TRIGGER updated_at (events)
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
before update on public.events
for each row execute function public.set_updated_at();

drop trigger if exists trg_event_sessions_updated_at on public.event_sessions;
create trigger trg_event_sessions_updated_at
before update on public.event_sessions
for each row execute function public.set_updated_at();

-- RLS (facultatif) : active uniquement si tu utilises le client non-service côté edge/browser.
-- Tes routes API utilisent le service client → elles bypassent RLS, tu peux laisser actif sans bloquer.
alter table public.events enable row level security;
alter table public.event_sessions enable row level security;

-- Lecture publique (si tu souhaites afficher les events côté site sans service key)
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'events' and policyname = 'events_select_active'
  ) then
    create policy events_select_active
      on public.events
      for select
      using (is_active = true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'event_sessions' and policyname = 'event_sessions_select_active'
  ) then
    create policy event_sessions_select_active
      on public.event_sessions
      for select
      using (is_active = true);
  end if;
end$$;

-- (Optionnel) Politique d’insert/update réservée aux rôles authentifiés spécifiques
-- Laisse tes routes server (service role) faire l’insert; pas besoin d’ouvrir en public.
