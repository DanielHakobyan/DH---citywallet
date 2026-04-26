create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text not null,
  created_at timestamp with time zone default now(),
  preferences jsonb default '{"categories":["coffee"],"city":"Stuttgart"}'::jsonb,
  persona text check (persona in ('student','commuter','tourist','local','business')) default 'local',
  location_consent boolean default false
);

create table if not exists public.merchants (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  business_name text not null,
  category text not null,
  city text not null,
  address text not null,
  lat double precision not null,
  lng double precision not null,
  rule text not null,
  active boolean default true
);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid references public.merchants(id) on delete cascade,
  user_id uuid references public.users(id) on delete cascade,
  generated_at timestamp with time zone default now(),
  headline text not null,
  body text not null,
  discount_percent integer not null check (discount_percent between 1 and 100),
  context_used jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','accepted','declined','redeemed')),
  token uuid default gen_random_uuid(),
  expires_at timestamp with time zone default (now() + interval '15 minutes')
);

alter table public.users enable row level security;
alter table public.merchants enable row level security;
alter table public.offers enable row level security;

create policy "allow read merchants" on public.merchants for select using (true);
create policy "allow insert users" on public.users for insert with check (true);
create policy "allow read offers" on public.offers for select using (true);
create policy "allow insert offers" on public.offers for insert with check (true);
create policy "allow update offers" on public.offers for update using (true) with check (true);
