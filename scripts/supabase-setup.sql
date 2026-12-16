-- Victory Sports Hub — Supabase Database Setup
-- Run this entire script in your Supabase project's SQL Editor.
-- Dashboard → SQL Editor → New Query → paste → Run

-- ─── 1. Products / Pieces ────────────────────────────────────────────────────
create table if not exists pieces (
  slug          text primary key,
  title         text not null,
  category      text not null default 'jersey',
  era           text,
  condition     text,
  size          text,
  pit_to_pit    text,
  length        text,
  waist         text,
  inseam        text,
  price_ugx     numeric not null default 0,
  sold          boolean not null default false,
  description   text,
  photos        jsonb not null default '[]'::jsonb,
  show_on_rack  boolean not null default true,
  hidden        boolean not null default false,
  sort          integer not null default 100,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ─── 2. Categories ───────────────────────────────────────────────────────────
create table if not exists categories (
  id         text primary key,
  label      text not null,
  is_default boolean not null default false,
  sort       integer not null default 50
);

-- Seed default categories (safe to run multiple times)
insert into categories (id, label, is_default, sort) values
  ('all',      'All',              true,  0),
  ('jersey',   'Jerseys',          true, 10),
  ('retro',    'Retro Kits',       true, 20),
  ('gear',     'Match Gear',       true, 30),
  ('footwear', 'Boots & Footwear', true, 40),
  ('pants',    'Shorts & Pants',   true, 50)
on conflict (id) do nothing;

-- ─── 3. Gallery ──────────────────────────────────────────────────────────────
create table if not exists gallery (
  id         text primary key,
  title      text not null,
  caption    text,
  src        text not null,
  area       text default 'Showroom',
  created_at timestamptz not null default now()
);

-- ─── 4. Orders ───────────────────────────────────────────────────────────────
create table if not exists orders (
  id                text primary key,
  status            text not null default 'pending',
  customer_name     text not null,
  customer_phone    text not null,
  customer_email    text,
  fulfillment       text not null default 'delivery',
  total_ugx         numeric not null default 0,
  currency          text not null default 'ugx',
  items             jsonb not null default '[]'::jsonb,
  delivery_street   text,
  delivery_city     text,
  delivery_landmark text,
  delivery_notes    text,
  maps_url          text,
  lat               numeric,
  lng               numeric,
  promo_code        text,
  payment_method    text,
  payment_reference text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ─── 5. Analytics ────────────────────────────────────────────────────────────
create table if not exists analytics (
  date        date primary key,
  views       integer not null default 0,
  bag_adds    integer not null default 0,
  checkouts   integer not null default 0,
  orders      integer not null default 0,
  updated_at  timestamptz not null default now()
);

-- ─── 6. Promo Codes ──────────────────────────────────────────────────────────
create table if not exists promo_codes (
  code              text primary key,
  type              text not null default 'percentage',
  value             numeric not null,
  min_order_ugx     numeric,
  max_uses_total    integer,
  max_uses_per_user integer not null default 1,
  expires_at        timestamptz,
  active            boolean not null default true,
  uses_count        integer not null default 0,
  description       text,
  created_at        timestamptz not null default now()
);

-- Seed welcome code (10% off, 1 per customer)
insert into promo_codes
  (code, type, value, max_uses_per_user, active, description)
values
  ('WELCOME10', 'percentage', 10, 1, true, 'Welcome discount for new customers')
on conflict (code) do nothing;

-- ─── 7. Row Level Security ───────────────────────────────────────────────────
alter table pieces      enable row level security;
alter table categories  enable row level security;
alter table gallery     enable row level security;
alter table orders      enable row level security;
alter table analytics   enable row level security;
alter table promo_codes enable row level security;

-- Drop old policies first so this script is safe to re-run
do $$ begin
  drop policy if exists "Public read pieces"        on pieces;
  drop policy if exists "Public read categories"    on categories;
  drop policy if exists "Public read gallery"       on gallery;
  drop policy if exists "Public read promo_codes"   on promo_codes;
  drop policy if exists "Anon insert orders"        on orders;
  drop policy if exists "Anon update orders"        on orders;
  drop policy if exists "Anon select orders"        on orders;
  drop policy if exists "Anon upsert pieces"        on pieces;
  drop policy if exists "Anon upsert categories"    on categories;
  drop policy if exists "Anon upsert gallery"       on gallery;
  drop policy if exists "Anon upsert analytics"     on analytics;
  drop policy if exists "Anon manage promo_codes"   on promo_codes;
end $$;

-- Public read (storefront)
create policy "Public read pieces"
  on pieces for select using (true);

create policy "Public read categories"
  on categories for select using (true);

create policy "Public read gallery"
  on gallery for select using (true);

create policy "Public read promo_codes"
  on promo_codes for select using (true);

-- Full anon access (admin is password-gated in the browser)
create policy "Anon select orders"
  on orders for select using (true);

create policy "Anon insert orders"
  on orders for insert with check (true);

create policy "Anon update orders"
  on orders for update using (true) with check (true);

create policy "Anon upsert pieces"
  on pieces for all using (true) with check (true);

create policy "Anon upsert categories"
  on categories for all using (true) with check (true);

create policy "Anon upsert gallery"
  on gallery for all using (true) with check (true);

create policy "Anon upsert analytics"
  on analytics for all using (true) with check (true);

create policy "Anon manage promo_codes"
  on promo_codes for all using (true) with check (true);

-- ─── 8. Realtime for orders ──────────────────────────────────────────────────
alter publication supabase_realtime add table orders;

-- ─── 9. Storage Buckets ──────────────────────────────────────────────────────
-- Creates the two public buckets used for product + gallery image uploads.
-- Safe to run multiple times (insert ... on conflict do nothing).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('pieces',  'pieces',  true, 10485760, array['image/jpeg','image/png','image/webp','image/gif']),
  ('gallery', 'gallery', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

-- Allow anyone to read files in both buckets (public CDN access)
do $$ begin
  drop policy if exists "Public read pieces storage"  on storage.objects;
  drop policy if exists "Public read gallery storage" on storage.objects;
  drop policy if exists "Anon upload pieces"          on storage.objects;
  drop policy if exists "Anon upload gallery"         on storage.objects;
  drop policy if exists "Anon delete pieces"          on storage.objects;
  drop policy if exists "Anon delete gallery"         on storage.objects;
end $$;

create policy "Public read pieces storage"
  on storage.objects for select
  using (bucket_id = 'pieces');

create policy "Public read gallery storage"
  on storage.objects for select
  using (bucket_id = 'gallery');

create policy "Anon upload pieces"
  on storage.objects for insert
  with check (bucket_id = 'pieces');

create policy "Anon upload gallery"
  on storage.objects for insert
  with check (bucket_id = 'gallery');

create policy "Anon delete pieces"
  on storage.objects for delete
  using (bucket_id = 'pieces');

create policy "Anon delete gallery"
  on storage.objects for delete
  using (bucket_id = 'gallery');
