-- ════════════════════════════════════════════════════════════════════
-- JOAKINA SUSHI ART · 01 · ESQUEMA
-- Seguro para volver a ejecutar: sólo crea lo que falta, nunca borra datos.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto with schema extensions;

-- Fecha y hora de Buenos Aires (el servidor trabaja en UTC).
create or replace function public.now_ar() returns timestamp
language sql stable set search_path = '' as $$ select (now() at time zone 'America/Argentina/Buenos_Aires') $$;

create or replace function public.today_ar() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'America/Argentina/Buenos_Aires')::date $$;

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;

-- Código corto legible para pedidos (P-XXXXX) y reservas (JK-XXXXX).
create or replace function public.short_code(prefix text) returns text
language sql volatile set search_path = '' as $$
  select prefix || '-' || substr(translate(upper(encode(extensions.gen_random_bytes(12), 'base64')), '+/=0O1IL', ''), 1, 5)
$$;

-- ── Administradores ─────────────────────────────────────────────────
-- Un usuario de Supabase Auth es administrador sólo si figura acá.
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text,
  created_at timestamptz not null default now()
);

-- ── Catálogo ────────────────────────────────────────────────────────
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9-]{1,60}$'),
  name       text not null check (char_length(name) between 1 and 80),
  intro      text not null default '' check (char_length(intro) <= 400),
  sort       integer not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  category_id uuid not null references public.categories (id) on delete restrict,
  name        text not null check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 600),
  price       integer not null check (price between 0 and 10000000),   -- pesos, sin símbolo
  units       text not null default '' check (char_length(units) <= 40),
  image_url   text check (image_url is null or char_length(image_url) <= 1000),
  badge       text not null default '' check (char_length(badge) <= 30),
  choices     text[] not null default '{}',                             -- elección sin cambio de precio
  active      boolean not null default true,                            -- visible en la carta
  available   boolean not null default true,                            -- se puede pedir (stock del día)
  featured    boolean not null default false,
  sort        integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- Dónde se muestra cada plato: carta del local, carta de delivery (pedidos online) o ambas.
alter table public.products add column if not exists in_menu     boolean not null default true;
alter table public.products add column if not exists in_delivery boolean not null default true;
create index if not exists products_category_sort_idx on public.products (category_id, sort);
create index if not exists products_featured_idx on public.products (featured) where featured;

create table if not exists public.product_variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  slug       text unique check (slug is null or slug ~ '^[a-z0-9-]{1,80}$'),
  name       text not null check (char_length(name) between 1 and 60),
  price      integer not null check (price between 0 and 10000000),
  active     boolean not null default true,
  sort       integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, name)
);
create index if not exists product_variants_product_idx on public.product_variants (product_id, sort);

-- Adicionales: se vinculan a una categoría entera o a un producto puntual.
create table if not exists public.product_addons (
  id               uuid primary key default gen_random_uuid(),
  product_id       uuid references public.products (id) on delete cascade,
  category_id      uuid references public.categories (id) on delete cascade,
  addon_product_id uuid not null references public.products (id) on delete cascade,
  sort             integer not null default 0,
  created_at       timestamptz not null default now(),
  check (num_nonnulls(product_id, category_id) = 1),
  unique nulls not distinct (product_id, category_id, addon_product_id)
);
create index if not exists product_addons_addon_idx on public.product_addons (addon_product_id);

create table if not exists public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url        text not null check (char_length(url) <= 1000),
  alt        text not null default '',
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images (product_id, sort);

-- ── Promociones y banners ───────────────────────────────────────────
create table if not exists public.promotions (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 400),
  product_id  uuid references public.products (id) on delete set null,  -- si tiene producto, el precio promo se aplica al pedirlo
  promo_price integer check (promo_price is null or promo_price between 0 and 10000000),
  image_url   text,
  starts_on   date,
  ends_on     date,
  active      boolean not null default true,
  sort        integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (starts_on is null or ends_on is null or ends_on >= starts_on)
);
create index if not exists promotions_product_idx on public.promotions (product_id) where product_id is not null;

create table if not exists public.banners (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 120),
  subtitle   text not null default '' check (char_length(subtitle) <= 300),
  image_url  text,
  link_url   text not null default '' check (char_length(link_url) <= 500),
  link_label text not null default '' check (char_length(link_label) <= 40),
  starts_on  date,
  ends_on    date,
  active     boolean not null default true,
  sort       integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_on is null or ends_on is null or ends_on >= starts_on)
);

-- ── Configuración del local ─────────────────────────────────────────
create table if not exists public.restaurant_settings (
  id                       smallint primary key default 1 check (id = 1),
  name                     text not null default 'JOAKINA SUSHI',
  tagline                  text not null default '',
  address                  text not null default '',
  phone                    text not null default '',
  whatsapp                 text not null default '' check (whatsapp ~ '^[0-9]{0,20}$'),
  instagram                text not null default '',
  facebook                 text not null default '',
  maps_url                 text not null default '',
  payments                 text not null default '',
  payment_note             text not null default '',
  reservation_times        text not null default '',
  reservation_auto_confirm boolean not null default true,
  images                   jsonb not null default '{}'::jsonb,
  gallery                  jsonb not null default '[]'::jsonb,
  updated_at               timestamptz not null default now()
);

-- Agregado después: visibilidad pública de Joakina Club (false = la web muestra "Próximamente").
alter table public.restaurant_settings add column if not exists club_visible boolean not null default false;

-- weekday: 0 = domingo … 6 = sábado. Si closes_at <= opens_at, cierra después de medianoche.
create table if not exists public.business_hours (
  weekday    smallint primary key check (weekday between 0 and 6),
  closed     boolean not null default false,
  opens_at   time,
  closes_at  time,
  updated_at timestamptz not null default now(),
  check (closed or (opens_at is not null and closes_at is not null))
);

create table if not exists public.delivery_settings (
  id               smallint primary key default 1 check (id = 1),
  pickup_enabled   boolean not null default true,
  pickup_minutes   text not null default '',
  pickup_note      text not null default '',
  delivery_enabled boolean not null default true,
  delivery_minutes text not null default '',
  delivery_note    text not null default '',
  delivery_fee     integer check (delivery_fee is null or delivery_fee >= 0),  -- null = a coordinar
  free_from        integer check (free_from is null or free_from >= 0),
  min_order        integer check (min_order is null or min_order >= 0),
  updated_at       timestamptz not null default now()
);

-- Mesas del salón. `members`: mesas físicas que une una mesa combinada.
create table if not exists public.dining_tables (
  id      text primary key check (id ~ '^[A-Z0-9]{1,8}$'),
  label   text not null,
  seats   integer not null check (seats between 1 and 40),
  members text[] not null default '{}',
  active  boolean not null default true,
  sort    integer not null default 0
);

-- ── Pedidos ─────────────────────────────────────────────────────────
create table if not exists public.orders (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique default public.short_code('P'),
  status            text not null default 'nuevo' check (status in ('nuevo', 'preparando', 'listo', 'entregado', 'cancelado')),
  mode              text not null check (mode in ('retiro', 'delivery')),
  customer_name     text not null check (char_length(customer_name) between 2 and 80),
  customer_phone    text not null check (char_length(customer_phone) between 6 and 30),
  customer_address  text not null default '' check (char_length(customer_address) <= 200),
  payment           text not null default '' check (char_length(payment) <= 40),
  notes             text not null default '' check (char_length(notes) <= 500),
  member_id         text check (member_id is null or char_length(member_id) <= 60),  -- socio de Joakina Club
  subtotal          integer not null default 0 check (subtotal >= 0),
  delivery_fee      integer not null default 0 check (delivery_fee >= 0),
  total             integer not null default 0 check (total >= 0),
  fee_to_coordinate boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_phone_created_idx on public.orders (customer_phone, created_at desc);

-- Copia de nombre, precio y opciones al momento del pedido: el historial no cambia si cambia la carta.
create table if not exists public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders (id) on delete cascade,
  product_id    uuid references public.products (id) on delete set null,
  product_name  text not null,
  category_name text not null default '',
  units         text not null default '',
  variant_id    uuid references public.product_variants (id) on delete set null,
  variant_name  text,
  unit_price    integer not null default 0 check (unit_price >= 0),
  quantity      integer not null check (quantity between 1 and 50),
  line_total    integer not null default 0 check (line_total >= 0),
  sort          integer not null default 0
);
create index if not exists order_items_order_idx on public.order_items (order_id, sort);
create index if not exists order_items_product_idx on public.order_items (product_id);

create table if not exists public.order_item_options (
  id            uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  kind          text not null check (kind in ('variant', 'choice', 'addon')),
  name          text not null,
  product_id    uuid references public.products (id) on delete set null,  -- producto adicional
  price         integer not null default 0 check (price >= 0)
);
create index if not exists order_item_options_item_idx on public.order_item_options (order_item_id);

-- ── Reservas ────────────────────────────────────────────────────────
create table if not exists public.reservations (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique default public.short_code('JK'),
  reserved_date  date not null,
  reserved_time  time not null,
  table_id       text not null references public.dining_tables (id),
  party          integer not null check (party between 1 and 40),
  customer_name  text not null check (char_length(customer_name) between 2 and 80),
  customer_phone text not null check (char_length(customer_phone) between 6 and 30),
  notes          text not null default '' check (char_length(notes) <= 300),
  status         text not null default 'confirmada' check (status in ('pendiente', 'confirmada', 'cancelada', 'completada')),
  source         text not null default 'web' check (source in ('web', 'admin')),
  cancel_token   uuid not null default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists reservations_date_idx on public.reservations (reserved_date, status);
create index if not exists reservations_phone_idx on public.reservations (customer_phone, reserved_date);

-- ── updated_at automático ───────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['categories', 'products', 'product_variants', 'promotions', 'banners', 'restaurant_settings',
                           'business_hours', 'delivery_settings', 'orders', 'reservations'] loop
    if not exists (select 1 from pg_trigger where tgname = t || '_updated_at') then
      execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_updated_at', t);
    end if;
  end loop;
end $$;
