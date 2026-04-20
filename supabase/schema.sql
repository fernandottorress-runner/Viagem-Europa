-- Esquema do Supabase para o Roteiro PWA.
-- Rode este SQL inteiro no Supabase → SQL Editor → New Query → Run.
-- É idempotente: pode rodar quantas vezes quiser sem quebrar.

create extension if not exists "pgcrypto";

create table if not exists trips (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Minha Viagem',
  start_date date,
  end_date date,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists destinations (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references trips(id) on delete cascade,
  name text not null default '',
  subtitle text,
  order_ int not null default 0,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists days (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid not null references destinations(id) on delete cascade,
  date date not null,
  title text,
  morning text not null default '',
  afternoon text not null default '',
  evening text not null default '',
  hotel_name text,
  hotel_url text,
  hotel_cost_brl numeric,
  tickets text,
  tips text,
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists packing_categories (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references trips(id) on delete cascade,
  name text not null default '',
  order_ int not null default 0,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists packing_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references packing_categories(id) on delete cascade,
  name text not null default '',
  packed boolean not null default false,
  order_ int not null default 0,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_destinations_trip on destinations(trip_id);
create index if not exists idx_days_destination on days(destination_id);
create index if not exists idx_packing_categories_trip on packing_categories(trip_id);
create index if not exists idx_packing_items_category on packing_items(category_id);

-- Row Level Security: liberado para anon key.
-- A "segurança" é o UUID da viagem ser impossível de adivinhar — mesmo modelo de "link do Google Docs".
alter table trips enable row level security;
alter table destinations enable row level security;
alter table days enable row level security;
alter table packing_categories enable row level security;
alter table packing_items enable row level security;

-- Políticas: drop + create para ser idempotente.
drop policy if exists "public_all" on trips;
drop policy if exists "public_all" on destinations;
drop policy if exists "public_all" on days;
drop policy if exists "public_all" on packing_categories;
drop policy if exists "public_all" on packing_items;

create policy "public_all" on trips               for all using (true) with check (true);
create policy "public_all" on destinations        for all using (true) with check (true);
create policy "public_all" on days                for all using (true) with check (true);
create policy "public_all" on packing_categories  for all using (true) with check (true);
create policy "public_all" on packing_items       for all using (true) with check (true);

-- Ativar realtime (envolvido em DO block pra não falhar se já estiver na publicação).
do $$
begin
  begin execute 'alter publication supabase_realtime add table trips'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table destinations'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table days'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table packing_categories'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table packing_items'; exception when duplicate_object then null; end;
end $$;
