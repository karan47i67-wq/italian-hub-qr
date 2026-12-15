-- =====================================================================
-- GOLDEN FOOD — Supabase schema
-- Run this ONCE in Supabase Dashboard -> SQL Editor -> New query -> Run.
-- Safe to re-run (idempotent).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- store_settings : single row (id = 1) holding shop state, PIN, UPI id
-- ---------------------------------------------------------------------
create table if not exists public.store_settings (
  id          integer primary key default 1,
  shop_open   boolean not null default true,
  staff_pin   text    not null default '1234',
  upi_id      text    not null default 'goldenfood@upi',
  updated_at  timestamptz not null default now(),
  constraint store_settings_single_row check (id = 1)
);

insert into public.store_settings (id) values (1)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- menu_items
-- ---------------------------------------------------------------------
create table if not exists public.menu_items (
  id            text primary key,
  name          text    not null,
  price         integer not null default 0,
  category      text    not null,
  is_available  boolean not null default true,
  sort_order    integer not null default 0,
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- orders : token_number auto-increments per day
-- ---------------------------------------------------------------------
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  token_number  integer,
  order_date    date not null default current_date,
  customer_name text not null,
  order_type    text not null default 'EAT_HERE' check (order_type in ('EAT_HERE', 'PACK')),
  payment_mode  text not null default 'COUNTER'  check (payment_mode in ('COUNTER', 'UPI')),
  items         jsonb not null default '[]'::jsonb,
  total         integer not null default 0,
  status        text not null default 'PREPARING' check (status in ('PREPARING', 'READY', 'COMPLETED', 'CANCELLED')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists orders_status_token_idx on public.orders (status, token_number);
create index if not exists orders_date_idx on public.orders (order_date);

-- Daily auto-incrementing token number (resets every day).
create or replace function public.set_daily_token()
returns trigger
language plpgsql
as $$
declare
  next_token integer;
begin
  if new.order_date is null then
    new.order_date := current_date;
  end if;

  if new.token_number is null then
    -- transaction-level lock keeps token numbers unique under concurrency
    perform pg_advisory_xact_lock(hashtext('golden_food_token'));
    select coalesce(max(token_number), 0) + 1
      into next_token
      from public.orders
      where order_date = new.order_date;
    new.token_number := next_token;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_set_token on public.orders;
create trigger orders_set_token
  before insert on public.orders
  for each row execute function public.set_daily_token();

-- keep updated_at fresh
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

drop trigger if exists menu_touch on public.menu_items;
create trigger menu_touch before update on public.menu_items
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security
-- Single-restaurant kiosk model: the anon key is used by both the customer
-- page and the PIN-protected staff panel, so policies are permissive.
-- (The QR + PIN model is a trust boundary, not a hard security boundary.)
-- ---------------------------------------------------------------------
alter table public.store_settings enable row level security;
alter table public.menu_items     enable row level security;
alter table public.orders         enable row level security;

drop policy if exists settings_read  on public.store_settings;
drop policy if exists settings_write on public.store_settings;
create policy settings_read  on public.store_settings for select using (true);
create policy settings_write on public.store_settings for all    using (true) with check (true);

drop policy if exists menu_read  on public.menu_items;
drop policy if exists menu_write on public.menu_items;
create policy menu_read  on public.menu_items for select using (true);
create policy menu_write on public.menu_items for all    using (true) with check (true);

drop policy if exists orders_read   on public.orders;
drop policy if exists orders_insert on public.orders;
drop policy if exists orders_update on public.orders;
create policy orders_read   on public.orders for select using (true);
create policy orders_insert on public.orders for insert with check (true);
create policy orders_update on public.orders for update using (true) with check (true);

-- ---------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------
alter table public.orders replica identity full;

do $$
begin
  begin
    alter publication supabase_realtime add table public.orders;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.store_settings;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.menu_items;
  exception when duplicate_object then null;
  end;
end $$;
