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


-- ════════════════════════════════════════════════════════════════════
-- JOAKINA SUSHI ART · 02 · FUNCIONES Y TRIGGERS
-- Los pedidos y las reservas de la web entran sólo por estas funciones:
-- el servidor valida todo y calcula los precios desde la base, nunca desde el navegador.
-- ════════════════════════════════════════════════════════════════════

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()))
$$;

create or replace function public.fmt_ars(v integer) returns text
language sql immutable set search_path = '' as $$ select '$' || replace(to_char(v, 'FM999,999,999'), ',', '.') $$;

create or replace function public.digits(v text) returns text
language sql immutable set search_path = '' as $$ select regexp_replace(coalesce(v, ''), '\D', '', 'g') $$;

create or replace function public.is_uuid(v text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(v ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', false)
$$;

-- Precio promocional vigente de un producto (null si no tiene).
create or replace function public.promo_price_for(p_product uuid) returns integer
language sql stable set search_path = '' as $$
  select min(promo_price) from public.promotions
  where product_id = p_product and active and promo_price is not null
    and (starts_on is null or starts_on <= public.today_ar())
    and (ends_on is null or ends_on >= public.today_ar())
$$;

-- ── Pedidos ─────────────────────────────────────────────────────────
-- p = { mode, customer: {name, phone, address}, payment, notes, member_id,
--       items: [{ product_id, variant_id, choice, qty, addons: [{ product_id, choice }] }] }
create or replace function public.create_order(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_mode    text := p ->> 'mode';
  v_name    text := btrim(coalesce(p -> 'customer' ->> 'name', ''));
  v_phone   text := btrim(coalesce(p -> 'customer' ->> 'phone', ''));
  v_address text := btrim(coalesce(p -> 'customer' ->> 'address', ''));
  v_payment text := btrim(coalesce(p ->> 'payment', ''));
  v_notes   text := btrim(coalesce(p ->> 'notes', ''));
  v_member  text := nullif(btrim(coalesce(p ->> 'member_id', '')), '');
  ds        public.delivery_settings;
  rs        public.restaurant_settings;
  it        jsonb;
  ad        jsonb;
  prod      public.products;
  cat       public.categories;
  var       public.product_variants;
  addon     public.products;
  v_order   uuid;
  v_item    uuid;
  v_code    text;
  v_qty     integer;
  v_unit    integer;
  v_promo   integer;
  v_choice  text;
  v_achoice text;
  v_seen    text[];
  v_sort    integer := 0;
  v_sub     integer := 0;
  v_fee     integer := 0;
  v_coord   boolean := false;
begin
  select * into ds from public.delivery_settings where id = 1;
  select * into rs from public.restaurant_settings where id = 1;

  if v_mode is null or v_mode not in ('retiro', 'delivery') then
    raise exception 'Elegí delivery o take away.' using errcode = 'P0001';
  end if;
  if (v_mode = 'retiro' and not coalesce(ds.pickup_enabled, false)) or (v_mode = 'delivery' and not coalesce(ds.delivery_enabled, false)) then
    raise exception 'Esa modalidad de entrega no está disponible en este momento.' using errcode = 'P0001';
  end if;
  if char_length(v_name) not between 2 and 80 then raise exception 'Ingresá tu nombre.' using errcode = 'P0001'; end if;
  if char_length(public.digits(v_phone)) not between 6 and 20 or char_length(v_phone) > 30 then
    raise exception 'Ingresá un teléfono válido.' using errcode = 'P0001';
  end if;
  if v_mode = 'delivery' and char_length(v_address) not between 4 and 200 then
    raise exception 'Ingresá la dirección de entrega.' using errcode = 'P0001';
  end if;
  if v_mode = 'retiro' then v_address := ''; end if;
  if v_payment = '' or char_length(v_payment) > 40
     or (coalesce(rs.payments, '') <> '' and not exists (
       select 1 from unnest(string_to_array(rs.payments, ',')) m where lower(btrim(m)) = lower(v_payment))) then
    raise exception 'Elegí un medio de pago válido.' using errcode = 'P0001';
  end if;
  if char_length(v_notes) > 500 then raise exception 'Las aclaraciones son demasiado largas.' using errcode = 'P0001'; end if;
  if v_member is not null and char_length(v_member) > 60 then v_member := null; end if;
  if jsonb_typeof(p -> 'items') is distinct from 'array' or jsonb_array_length(p -> 'items') not between 1 and 40 then
    raise exception 'El pedido está vacío.' using errcode = 'P0001';
  end if;
  -- Freno básico contra envíos repetidos.
  if (select count(*) from public.orders where customer_phone = v_phone and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Recibimos varios pedidos seguidos desde este teléfono. Esperá unos minutos o escribinos por WhatsApp.' using errcode = 'P0001';
  end if;

  loop
    v_code := public.short_code('P');
    exit when not exists (select 1 from public.orders where code = v_code);
  end loop;

  insert into public.orders (code, mode, customer_name, customer_phone, customer_address, payment, notes, member_id)
  values (v_code, v_mode, v_name, v_phone, v_address, v_payment, v_notes, v_member)
  returning id into v_order;

  for it in select value from jsonb_array_elements(p -> 'items') loop
    v_sort := v_sort + 1;
    if coalesce(it ->> 'qty', '') !~ '^[0-9]{1,2}$' then raise exception 'Cantidad inválida.' using errcode = 'P0001'; end if;
    v_qty := (it ->> 'qty')::integer;
    if v_qty not between 1 and 50 then raise exception 'Cantidad inválida.' using errcode = 'P0001'; end if;

    if not public.is_uuid(it ->> 'product_id') then raise exception 'Producto inválido.' using errcode = 'P0001'; end if;
    select * into prod from public.products where id = (it ->> 'product_id')::uuid;
    if not found then raise exception 'Un producto del pedido ya no existe en la carta.' using errcode = 'P0001'; end if;
    select * into cat from public.categories where id = prod.category_id;
    if not prod.active or not prod.available or not prod.in_delivery or not cat.active then
      raise exception '% no está disponible en este momento.', prod.name using errcode = 'P0001';
    end if;

    -- Variante: obligatoria si el producto tiene variantes activas.
    var := null;
    if exists (select 1 from public.product_variants where product_id = prod.id and active) then
      if not public.is_uuid(it ->> 'variant_id') then raise exception 'Elegí una opción para %.', prod.name using errcode = 'P0001'; end if;
      select * into var from public.product_variants where id = (it ->> 'variant_id')::uuid and product_id = prod.id and active;
      if not found then raise exception 'La opción elegida de % ya no está disponible.', prod.name using errcode = 'P0001'; end if;
      v_unit := var.price;
    else
      v_unit := prod.price;
    end if;
    v_promo := public.promo_price_for(prod.id);
    if v_promo is not null then v_unit := v_promo; end if;
    -- Precio 0 = todavía sin precio cargado ("Consultar precio"): no se puede pedir online.
    if v_unit <= 0 then
      raise exception '% todavía no tiene precio cargado. Consultanos por WhatsApp.', prod.name using errcode = 'P0001';
    end if;

    -- Elección sin cambio de precio.
    v_choice := nullif(btrim(coalesce(it ->> 'choice', '')), '');
    if cardinality(prod.choices) > 0 then
      if v_choice is null or not (v_choice = any (prod.choices)) then
        raise exception 'Elegí una opción para %.', prod.name using errcode = 'P0001';
      end if;
    else
      v_choice := null;
    end if;

    insert into public.order_items (order_id, product_id, product_name, category_name, units, variant_id, variant_name, quantity, sort)
    values (v_order, prod.id, prod.name, cat.name, prod.units, var.id, var.name, v_qty, v_sort)
    returning id into v_item;
    if var.id is not null then
      insert into public.order_item_options (order_item_id, kind, name, price) values (v_item, 'variant', var.name, var.price);
    end if;
    if v_choice is not null then
      insert into public.order_item_options (order_item_id, kind, name) values (v_item, 'choice', v_choice);
    end if;

    -- Adicionales permitidos para el producto o su categoría.
    v_seen := '{}';
    if jsonb_typeof(it -> 'addons') = 'array' then
      if jsonb_array_length(it -> 'addons') > 12 then raise exception 'Demasiados adicionales.' using errcode = 'P0001'; end if;
      for ad in select value from jsonb_array_elements(it -> 'addons') loop
        if not public.is_uuid(ad ->> 'product_id') then raise exception 'Adicional inválido.' using errcode = 'P0001'; end if;
        select * into addon from public.products where id = (ad ->> 'product_id')::uuid and active and available and in_delivery;
        if not found or not exists (
          select 1 from public.product_addons pa
          where pa.addon_product_id = addon.id and (pa.product_id = prod.id or pa.category_id = prod.category_id)) then
          raise exception 'Un adicional elegido no está disponible para %.', prod.name using errcode = 'P0001';
        end if;
        v_achoice := nullif(btrim(coalesce(ad ->> 'choice', '')), '');
        if cardinality(addon.choices) > 0 then
          if v_achoice is null or not (v_achoice = any (addon.choices)) then
            raise exception 'Elegí una opción para el adicional %.', addon.name using errcode = 'P0001';
          end if;
        else
          v_achoice := null;
        end if;
        if (addon.id::text || '|' || coalesce(v_achoice, '')) = any (v_seen) then continue; end if;
        v_seen := v_seen || (addon.id::text || '|' || coalesce(v_achoice, ''));
        insert into public.order_item_options (order_item_id, kind, name, product_id, price)
        values (v_item, 'addon', addon.name || coalesce(' ' || v_achoice, ''), addon.id, addon.price);
        v_unit := v_unit + addon.price;
      end loop;
    end if;

    update public.order_items set unit_price = v_unit, line_total = v_unit * v_qty where id = v_item;
    v_sub := v_sub + v_unit * v_qty;
  end loop;

  if v_mode = 'delivery' then
    if coalesce(ds.min_order, 0) > 0 and v_sub < ds.min_order then
      raise exception 'El pedido mínimo para delivery es %.', public.fmt_ars(ds.min_order) using errcode = 'P0001';
    end if;
    if coalesce(ds.free_from, 0) > 0 and v_sub >= ds.free_from then
      v_fee := 0;
    elsif ds.delivery_fee is null then
      v_coord := true;
    else
      v_fee := ds.delivery_fee;
    end if;
  end if;

  update public.orders set subtotal = v_sub, delivery_fee = v_fee, total = v_sub + v_fee, fee_to_coordinate = v_coord
  where id = v_order;

  return jsonb_build_object(
    'id', v_order, 'code', v_code, 'subtotal', v_sub, 'fee', v_fee, 'total', v_sub + v_fee, 'to_coordinate', v_coord,
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', oi.product_name, 'units', oi.units, 'qty', oi.quantity, 'price', oi.unit_price,
        'option', (select string_agg(case when o.kind = 'addon' then '+ ' || o.name else o.name end, ' · ' order by o.kind <> 'variant', o.kind <> 'choice', o.name)
                   from public.order_item_options o where o.order_item_id = oi.id)
      ) order by oi.sort), '[]'::jsonb)
      from public.order_items oi where oi.order_id = v_order));
end $$;

-- ── Reservas ────────────────────────────────────────────────────────
create or replace function public.table_members(p_table text) returns text[]
language sql stable set search_path = '' as $$
  select case when cardinality(members) > 0 then members else array[id] end from public.dining_tables where id = p_table
$$;

-- Evita superposiciones (misma mesa, o mesas unidas, a menos de 2 horas) y reservas duplicadas.
-- Corre también cuando el administrador crea o modifica una reserva.
create or replace function public.check_reservation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  tbl public.dining_tables;
begin
  if new.status not in ('pendiente', 'confirmada') then return new; end if;
  if tg_op = 'UPDATE' and old.status in ('pendiente', 'confirmada')
     and new.reserved_date = old.reserved_date and new.reserved_time = old.reserved_time
     and new.table_id = old.table_id and new.party <= old.party and new.customer_phone = old.customer_phone then
    return new;  -- sólo cambian datos que no afectan la disponibilidad
  end if;

  -- Serializa las reservas del mismo día para que dos personas no tomen la misma mesa a la vez.
  perform pg_advisory_xact_lock(hashtext('joakina-res-' || new.reserved_date::text));

  select * into tbl from public.dining_tables where id = new.table_id;
  if not found or not tbl.active then raise exception 'La mesa elegida no existe.' using errcode = 'P0001'; end if;
  if new.party > tbl.seats then
    raise exception '% es para hasta % personas.', tbl.label, tbl.seats using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.reservations r
    where r.id <> new.id and r.reserved_date = new.reserved_date and r.status in ('pendiente', 'confirmada')
      and abs(extract(epoch from (r.reserved_time - new.reserved_time))) < 120 * 60
      and public.table_members(r.table_id) && public.table_members(new.table_id)) then
    raise exception 'Esa mesa ya está reservada en ese horario. Elegí otro horario o mesa.' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.reservations r
    where r.id <> new.id and r.reserved_date = new.reserved_date and r.status in ('pendiente', 'confirmada')
      and public.digits(r.customer_phone) = public.digits(new.customer_phone)
      and abs(extract(epoch from (r.reserved_time - new.reserved_time))) < 120 * 60) then
    raise exception 'Ya hay una reserva con este teléfono para ese día y horario (código %).',
      (select code from public.reservations r where r.id <> new.id and r.reserved_date = new.reserved_date
         and r.status in ('pendiente', 'confirmada') and public.digits(r.customer_phone) = public.digits(new.customer_phone)
         and abs(extract(epoch from (r.reserved_time - new.reserved_time))) < 120 * 60 limit 1)
      using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists reservations_check on public.reservations;
create trigger reservations_check before insert or update on public.reservations
for each row execute function public.check_reservation();

-- Ocupación para el calendario público: sin nombres ni teléfonos.
create or replace function public.reservation_busy(p_from date, p_to date)
returns table (reserved_date date, reserved_time text, table_id text)
language sql stable security definer set search_path = '' as $$
  select r.reserved_date, to_char(r.reserved_time, 'HH24:MI'), r.table_id
  from public.reservations r
  where r.status in ('pendiente', 'confirmada')
    and r.reserved_date between greatest(p_from, public.today_ar()) and least(p_to, public.today_ar() + 62)
$$;

-- p = { date: 'YYYY-MM-DD', time: 'HH:MM', table_id, party, name, phone, notes }
create or replace function public.create_reservation(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  rs      public.restaurant_settings;
  v_date  date;
  v_time  time;
  v_table text := btrim(coalesce(p ->> 'table_id', ''));
  v_party integer;
  v_name  text := btrim(coalesce(p ->> 'name', ''));
  v_phone text := btrim(coalesce(p ->> 'phone', ''));
  v_notes text := btrim(coalesce(p ->> 'notes', ''));
  bh      public.business_hours;
  v_row   public.reservations;
begin
  select * into rs from public.restaurant_settings where id = 1;
  if coalesce(p ->> 'date', '') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(p ->> 'time', '') !~ '^\d{2}:\d{2}$' then
    raise exception 'Elegí un día y un horario.' using errcode = 'P0001';
  end if;
  v_date := (p ->> 'date')::date;
  v_time := (p ->> 'time')::time;
  if coalesce(rs.reservation_times, '') <> '' and not exists (
    select 1 from unnest(string_to_array(rs.reservation_times, ',')) t where btrim(t) = p ->> 'time') then
    raise exception 'Ese horario no se puede reservar.' using errcode = 'P0001';
  end if;
  if v_date < public.today_ar() or (v_date = public.today_ar() and v_time <= public.now_ar()::time) then
    raise exception 'Ese horario ya pasó.' using errcode = 'P0001';
  end if;
  if v_date > public.today_ar() + 60 then raise exception 'Se puede reservar hasta 60 días antes.' using errcode = 'P0001'; end if;
  select * into bh from public.business_hours where weekday = extract(dow from v_date);
  if found and bh.closed then raise exception 'Ese día el local está cerrado.' using errcode = 'P0001'; end if;
  if coalesce(p ->> 'party', '') !~ '^[0-9]{1,2}$' then raise exception 'Indicá cuántas personas son.' using errcode = 'P0001'; end if;
  v_party := (p ->> 'party')::integer;
  if v_party < 1 then raise exception 'Indicá cuántas personas son.' using errcode = 'P0001'; end if;
  if char_length(v_name) not between 2 and 80 then raise exception 'Ingresá tu nombre.' using errcode = 'P0001'; end if;
  if char_length(public.digits(v_phone)) not between 6 and 20 or char_length(v_phone) > 30 then
    raise exception 'Ingresá un teléfono válido.' using errcode = 'P0001';
  end if;
  if char_length(v_notes) > 300 then raise exception 'La aclaración es demasiado larga.' using errcode = 'P0001'; end if;
  if (select count(*) from public.reservations where public.digits(customer_phone) = public.digits(v_phone)
        and reserved_date >= public.today_ar() and status in ('pendiente', 'confirmada')) >= 3 then
    raise exception 'Este teléfono ya tiene 3 reservas activas. Escribinos por WhatsApp para otra.' using errcode = 'P0001';
  end if;

  insert into public.reservations (reserved_date, reserved_time, table_id, party, customer_name, customer_phone, notes, status, source)
  values (v_date, v_time, v_table, v_party, v_name, v_phone, v_notes,
          case when rs.reservation_auto_confirm then 'confirmada' else 'pendiente' end, 'web')
  returning * into v_row;

  return jsonb_build_object('id', v_row.id, 'code', v_row.code, 'status', v_row.status, 'cancel_token', v_row.cancel_token);
end $$;

-- El cliente puede cancelar su propia reserva con el token que recibió al crearla.
create or replace function public.cancel_reservation(p_id uuid, p_token uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.reservations set status = 'cancelada'
  where id = p_id and cancel_token = p_token and status in ('pendiente', 'confirmada') and reserved_date >= public.today_ar();
  return found;
end $$;


-- ════════════════════════════════════════════════════════════════════
-- JOAKINA SUSHI ART · 03 · SEGURIDAD (RLS, permisos y realtime)
-- - El público lee sólo la carta activa, promos vigentes, banners y datos del local.
-- - Pedidos y reservas: el público no puede leerlos ni escribirlos directamente;
--   los crea únicamente con create_order / create_reservation (validadas en el servidor).
-- - Toda escritura administrativa exige un usuario de Supabase Auth presente en admin_users.
-- ════════════════════════════════════════════════════════════════════

do $$
declare t text;
begin
  foreach t in array array['admin_users', 'categories', 'products', 'product_variants', 'product_addons', 'product_images',
                           'promotions', 'banners', 'restaurant_settings', 'business_hours', 'delivery_settings',
                           'dining_tables', 'orders', 'order_items', 'order_item_options', 'reservations'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Políticas: se recrean siempre para que el script sea re-ejecutable.
do $$
declare
  t text;
  pol record;
begin
  for pol in select policyname, tablename from pg_policies where schemaname = 'public' and policyname like 'jk_%' loop
    execute format('drop policy %I on public.%I', pol.policyname, pol.tablename);
  end loop;

  -- Lectura pública + administración completa para el panel.
  foreach t in array array['categories', 'products', 'product_variants', 'product_addons', 'product_images',
                           'promotions', 'banners', 'restaurant_settings', 'business_hours', 'delivery_settings', 'dining_tables'] loop
    execute format('create policy jk_admin_all on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;
  -- Sólo administración (datos personales).
  foreach t in array array['orders', 'order_items', 'order_item_options', 'reservations'] loop
    execute format('create policy jk_admin_all on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;
end $$;

create policy jk_public_read on public.categories       for select to anon, authenticated using (active);
create policy jk_public_read on public.products         for select to anon, authenticated using (active);
create policy jk_public_read on public.product_variants for select to anon, authenticated using (active);
create policy jk_public_read on public.product_addons   for select to anon, authenticated using (true);
create policy jk_public_read on public.product_images   for select to anon, authenticated using (true);
create policy jk_public_read on public.promotions       for select to anon, authenticated
  using (active and (starts_on is null or starts_on <= public.today_ar()) and (ends_on is null or ends_on >= public.today_ar()));
create policy jk_public_read on public.banners          for select to anon, authenticated
  using (active and (starts_on is null or starts_on <= public.today_ar()) and (ends_on is null or ends_on >= public.today_ar()));
create policy jk_public_read on public.restaurant_settings for select to anon, authenticated using (true);
create policy jk_public_read on public.business_hours      for select to anon, authenticated using (true);
create policy jk_public_read on public.delivery_settings   for select to anon, authenticated using (true);
create policy jk_public_read on public.dining_tables       for select to anon, authenticated using (active);
-- Cada usuario puede comprobar si él mismo es administrador.
create policy jk_self_read on public.admin_users for select to authenticated using (user_id = (select auth.uid()));

-- Permisos de tabla (RLS decide qué filas). Nadie del público inserta pedidos o reservas directo.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.product_variants, public.product_addons, public.product_images,
  public.promotions, public.banners, public.restaurant_settings, public.business_hours, public.delivery_settings,
  public.dining_tables to anon, authenticated;
grant select, insert, update, delete on public.categories, public.products, public.product_variants, public.product_addons,
  public.product_images, public.promotions, public.banners, public.restaurant_settings, public.business_hours,
  public.delivery_settings, public.dining_tables, public.orders, public.order_items, public.order_item_options,
  public.reservations to authenticated;
grant select on public.admin_users to authenticated;
revoke all on public.orders, public.order_items, public.order_item_options, public.reservations, public.admin_users from anon;
revoke insert, update, delete on public.admin_users from authenticated;

-- Funciones: las internas no se exponen; las públicas, sí.
revoke execute on function public.create_order(jsonb), public.create_reservation(jsonb), public.cancel_reservation(uuid, uuid),
  public.reservation_busy(date, date), public.is_admin(), public.check_reservation() from public, anon, authenticated;
grant execute on function public.create_order(jsonb), public.create_reservation(jsonb), public.cancel_reservation(uuid, uuid),
  public.reservation_busy(date, date), public.is_admin() to anon, authenticated;

-- Realtime: el panel recibe pedidos y reservas nuevas al instante (respeta RLS: sólo administradores).
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['orders', 'reservations'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;


-- ════════════════════════════════════════════════════════════════════
-- JOAKINA SUSHI ART · 04 · STORAGE (fotos de productos, promos, banners y galería)
-- Bucket público de sólo lectura; subir, reemplazar y borrar exige ser administrador.
-- ════════════════════════════════════════════════════════════════════

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists jk_media_read   on storage.objects;
drop policy if exists jk_media_insert on storage.objects;
drop policy if exists jk_media_update on storage.objects;
drop policy if exists jk_media_delete on storage.objects;

create policy jk_media_read   on storage.objects for select to anon, authenticated using (bucket_id = 'media');
create policy jk_media_insert on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
create policy jk_media_update on storage.objects for update to authenticated using (bucket_id = 'media' and (select public.is_admin())) with check (bucket_id = 'media' and (select public.is_admin()));
create policy jk_media_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));


-- ════════════════════════════════════════════════════════════════════
-- JOAKINA SUSHI ART · 05 · CARGA INICIAL (generado por scripts/build-sql.mjs)
-- Carta completa, variantes, adicionales y configuración. "on conflict do nothing":
-- si se vuelve a ejecutar no duplica nada ni pisa los cambios hechos desde el panel.
-- ════════════════════════════════════════════════════════════════════

-- Categorías
insert into public.categories (slug, name, intro, sort) values
  ('entradas', 'Entradas', '', 1),
  ('sushi', 'Sushi clásico', '', 2),
  ('rolls', 'Rolls especiales', '', 3),
  ('calientes', 'Rolls calientes', '', 4),
  ('niguiris', 'Niguiris', '', 5),
  ('geishas', 'Geishas', '', 6),
  ('combinados', 'Combinados', 'Son a elección del sushi man, con opciones de nuestros rolls especiales y rebozados.', 7),
  ('principales', 'Platos principales', '', 8),
  ('pasteleria', 'Pastelería', 'Para compartir.', 9),
  ('cafe', 'Café e infusiones', '', 10),
  ('bebidas', 'Bebidas sin alcohol', '', 11),
  ('cervezas', 'Cervezas', 'Latas y porrones.', 12),
  ('vinos-tintos', 'Vinos tintos', 'Malbec.', 13),
  ('vinos-rosados', 'Vinos rosados', '', 14),
  ('vinos-blancos', 'Vinos blancos', '', 15),
  ('espumantes', 'Espumantes', '', 16),
  ('tragos', 'Tragos', '', 17),
  ('adicionales', 'Adicionales', '', 18)
on conflict (slug) do nothing;

-- Entradas (8)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('entrada-yakitori', 'Yakitori', 'Pinchos de pollo rebozados con salsa Tonkatsu.', 21000, '4 unidades', null, '{}'::text[], false, true, true, 1),
  ('entrada-gyoza', 'Gyoza', 'Empanaditas de cerdo al vapor selladas en plancha.', 21000, '6 unidades', null, '{}'::text[], true, true, true, 2),
  ('entrada-harumaki', 'Harumaki', 'Arrolladitos de carne o vegetales.', 18000, '4 unidades', null, array['Carne', 'Vegetales']::text[], false, true, true, 3),
  ('entrada-tempura', 'Tempura', 'Salmón y langostinos.', 26000, '10 unidades', null, '{}'::text[], false, true, true, 4),
  ('entrada-ebi-furai', 'Ebi Furai', 'Langostinos apanados en su salsa.', 26000, '5 unidades', null, '{}'::text[], true, true, true, 5),
  ('entrada-satsu', 'Satsu', 'Láminas de batatas fritas con salmón fresco acevichado.', 26000, '4 unidades', null, '{}'::text[], false, true, true, 6),
  ('entrada-bakudan-ebi', 'Bakudan Ebi', 'Langostinos apanados, Philadelphia, envuelto en salmón fresco, teriyaki y sésamo tostado.', 28000, '5 unidades', null, '{}'::text[], false, true, true, 7),
  ('entrada-rabas', 'Rabas', 'Aproximadamente 25 minutos de preparación.', 26000, '', null, '{}'::text[], false, true, true, 8)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'entradas'
on conflict (slug) do nothing;

-- Sushi clásico (7)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('sushi-sake-maki', 'Sake Maki', 'Salmón rosado.', 26000, '', null, '{}'::text[], false, true, true, 1),
  ('sushi-phila-maki', 'Phila Maki', 'Salmón rosado y queso Philadelphia.', 28000, '', null, '{}'::text[], false, true, true, 2),
  ('sushi-maki-vegetariano', 'Maki Vegetariano', 'Variedad de vegetales del día.', 22000, '', null, '{}'::text[], false, true, true, 3),
  ('sushi-california', 'California', 'Palta, pepino y kanikama.', 27000, '', null, '{}'::text[], false, true, true, 4),
  ('sushi-new-york', 'New York', 'Salmón rosado y palta.', 34000, '', null, '{}'::text[], true, true, true, 5),
  ('sushi-philadelphia', 'Philadelphia', 'Salmón rosado y queso Philadelphia.', 34000, '', null, '{}'::text[], false, true, true, 6),
  ('sushi-philapalta', 'Philapalta', 'Salmón rosado, queso y palta.', 34000, '', null, '{}'::text[], false, true, true, 7)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'sushi'
on conflict (slug) do nothing;

-- Rolls especiales (28)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('roll-toga', 'Toga', 'Salmón, langostinos y queso Philadelphia, envuelto en palta y jalapeños.', 34000, '', null, '{}'::text[], false, true, true, 1),
  ('roll-supremo', 'Supremo', 'Langostinos apanados y queso Philadelphia, envuelto en palta, mostaza y miel, batata frita.', 37000, '', null, '{}'::text[], true, true, true, 2),
  ('roll-kyandi', 'Kyandi', 'Langostinos apanados, queso Philadelphia y palta, envuelto en salmón, miel, maracuyá y almendras.', 34000, '', null, '{}'::text[], false, true, true, 3),
  ('roll-kamore', 'Kamore', 'Salmón fresco, queso Philadelphia y salmón en tempura, guacamole y sésamo.', 34000, '', null, '{}'::text[], false, true, true, 4),
  ('roll-tuna', 'Tuna', 'Lomo de atún al natural, mayonesa y palta.', 30000, '', null, '{}'::text[], false, true, true, 5),
  ('roll-shokuji', 'Shokuji', 'Salmón rosado, Philadelphia, ciboulette, palta y croqueta de camarón.', 34000, '', null, '{}'::text[], false, true, true, 6),
  ('roll-tokubetsu', 'Tokubetsu', 'Langostino apanado, palta y Philadelphia, envuelto en salmón flambeado, guacamole y salsa de jengibre.', 34000, '', null, '{}'::text[], false, true, true, 7),
  ('roll-umi', 'Umi', 'Sin arroz, tamago, Philadelphia, langostino apanado y palta, envuelto en salmón, almendras y maracuyá.', 37000, '', null, '{}'::text[], false, true, true, 8),
  ('roll-hiyu', 'Hiyu', 'Salmón ahumado, Philadelphia, envuelto en mango con tamarindo, maracuyá, mango y sriracha.', 34000, '', null, '{}'::text[], false, true, true, 9),
  ('roll-heiwa', 'Heiwa', 'Arroz, salmón ahumado y Philadelphia, envuelto en salmón fresco y huevas.', 37000, '', null, '{}'::text[], false, true, true, 10),
  ('roll-amai', 'Amai', 'Langostinos apanados, Philadelphia y palta, envuelto en salmón fresco con teriyaki.', 34000, '', null, '{}'::text[], false, true, true, 11),
  ('roll-fire-roll', 'Fire Roll', 'Langostinos apanados, queso y palta, envuelto en salmón fresco con azúcar flambeada.', 34000, '', null, '{}'::text[], false, true, true, 12),
  ('roll-hani', 'Hani', 'Salmón en tempura y Philadelphia, envuelto en palta, reducción de miel y maracuyá.', 34000, '', null, '{}'::text[], false, true, true, 13),
  ('roll-supaishi', 'Supaishi', 'Salmón en tempura, Philadelphia, cebolla de verdeo y tamago, salmón acevichado y langostino a la plancha.', 37000, '', null, '{}'::text[], false, true, true, 14),
  ('roll-hachimitsu', 'Hachimitsu', 'Langostinos apanados, Philadelphia, envuelto en palta, mostaza y miel, batata frita.', 31000, '', null, '{}'::text[], false, true, true, 15),
  ('roll-ebi-furai', 'Ebi Furai', 'Langostinos apanados, palta o queso Philadelphia.', 28000, '', null, array['Palta', 'Queso Philadelphia']::text[], false, true, true, 16),
  ('roll-avocado', 'Avocado', 'Salmón fresco, queso Philadelphia, envuelto en palta.', 34000, '', null, '{}'::text[], false, true, true, 17),
  ('roll-joakina', 'Joakina Roll', 'Langostinos apanados, salmón fresco, salmón en tempura y Philadelphia, envuelto en palta con miel y maracuyá.', 37000, '', null, '{}'::text[], true, true, true, 18),
  ('roll-oishi', 'Oishi', 'Langostinos apanados y queso Philadelphia, envuelto en salmón ahumado.', 31000, '', null, '{}'::text[], false, true, true, 19),
  ('roll-tamago', 'Tamago', 'Salmón fresco y Philadelphia, envuelto en tamago (omelette japonés).', 34000, '', null, '{}'::text[], false, true, true, 20),
  ('roll-tamago-bis', 'Tamago Bis', 'Salmón, langostino cocido, Philadelphia y ciboulette, envuelto en tamago con maracuyá y miel.', 37000, '', null, '{}'::text[], false, true, true, 21),
  ('roll-y-san', 'Y San', 'Langostinos apanados, Philadelphia, envuelto en salmón fresco, coronado con guacamole.', 34000, '', null, '{}'::text[], false, true, true, 22),
  ('roll-avocado-dulce', 'Avocado Dulce', 'Langostinos apanados y Philadelphia, envuelto en palta con salsa teriyaki.', 31000, '', null, '{}'::text[], false, true, true, 23),
  ('roll-tamasake', 'Tamasake', 'Salmón, Philadelphia y palta, envuelto en tamago, maracuyá, miel y batata frita. Sin arroz.', 35000, '', null, '{}'::text[], false, true, true, 24),
  ('roll-nokunsei', 'Nokunsei', 'Salmón ahumado y queso Philadelphia.', 31000, '', null, '{}'::text[], false, true, true, 25),
  ('roll-teyki', 'Teyki', 'Salmón en tempura, langostino cocido y palta, envuelto en salmón, batata frita y miel.', 34000, '', null, '{}'::text[], false, true, true, 26),
  ('roll-smok', 'Smok', 'Salmón ahumado, Philadelphia y palta, envuelto en palta, salsa picante y togarashi.', 34000, '', null, '{}'::text[], false, true, true, 27),
  ('roll-joku', 'Joku', 'Arroz, salmón fresco, langostino apanado, palta y Philadelphia, envuelto en pan, coronado con cebiche y jalapeño.', 37000, '', null, '{}'::text[], false, true, true, 28)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'rolls'
on conflict (slug) do nothing;

-- Rolls calientes (8)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('caliente-hiro', 'Hiro', 'Roll sin arroz con salmón, langostinos cocidos, queso y palta, en tempura, coronado con salsa de langostinos y cilantro.', 34000, '', null, '{}'::text[], false, true, true, 1),
  ('caliente-hiro-bis', 'Hiro Bis', 'Roll en tempura sin arroz, langostinos apanados y queso Philadelphia en salmón fresco y palta, coronado con ceviche de salmón.', 37000, '', null, '{}'::text[], false, true, true, 2),
  ('caliente-phila-caramel', 'Phila Caramel', 'Salmón y queso, apanado y frito, coronado con cebolla caramelizada.', 34000, '', null, '{}'::text[], false, true, true, 3),
  ('caliente-hotto-sebiche', 'Hotto Sebiche', 'Langostinos cocidos y queso Philadelphia, apanado y coronado con ceviche de salmón.', 34000, '', null, '{}'::text[], false, true, true, 4),
  ('caliente-chie', 'Chie', 'Salmón fresco y queso Philadelphia, frito en tempura y panko, coronado con guacamole. Sin pepino.', 34000, '', null, '{}'::text[], false, true, true, 5),
  ('caliente-eiko', 'Eiko', 'Salmón y queso Philadelphia, apanado, con salsa de langostinos y reducción de mostaza y miel.', 34000, '', null, '{}'::text[], false, true, true, 6),
  ('caliente-mayone', 'Mayone', 'Roll en tempura de langostinos apanados, arroz, pepinos en conserva, salmón acevichado y palta, acompañado de mayonesa picante.', 37000, '', null, '{}'::text[], false, true, true, 7),
  ('caliente-ebi-furai-fried', 'Ebi Furai Fried', 'Langostinos crocantes y queso Philadelphia, apanado, con salsa de mostaza y miel.', 31000, '', null, '{}'::text[], false, true, true, 8)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'calientes'
on conflict (slug) do nothing;

-- Niguiris (4)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('niguiri-sake', 'Sake Niguiri', 'De salmón rosado premium.', 30000, '', null, '{}'::text[], false, true, true, 1),
  ('niguiri-shake-sashimi', 'Shake Sashimi', 'De salmón rosado premium.', 48000, '', null, '{}'::text[], false, true, true, 2),
  ('niguiri-smoki', 'Smoki Niguiri', 'De salmón ahumado.', 30000, '', null, '{}'::text[], false, true, true, 3),
  ('niguiri-enjo', 'Niguiri Enjo', 'De salmón ahumado, flambeado con aceite de trufas y togarashi.', 30000, '', null, '{}'::text[], false, true, true, 4)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'niguiris'
on conflict (slug) do nothing;

-- Geishas (5)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('geisha-tradicionales', 'Geishas Tradicionales', 'Láminas de salmón, queso Philadelphia y palta.', 31000, '', null, '{}'::text[], false, true, true, 1),
  ('geisha-joakina', 'Geisha Joakina', 'Láminas de salmón, queso Philadelphia y palta, coronadas con batatas fritas y maracuyá.', 34000, '', null, '{}'::text[], false, true, true, 2),
  ('geisha-hot', 'Geisha Hot', 'Láminas de salmón ahumado con palta, queso Philadelphia y langostinos apanados en su interior.', 37000, '', null, '{}'::text[], false, true, true, 3),
  ('geisha-ebi', 'Ebi Geisha', 'Láminas de salmón fresco, queso Philadelphia y palta, coronadas con langostinos a la plancha, sésamo y teriyaki.', 39000, '', null, '{}'::text[], false, true, true, 4),
  ('geisha-tiradito-de-salmon', 'Tiradito de Salmón', '', 34000, '', null, '{}'::text[], false, true, true, 5)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'geishas'
on conflict (slug) do nothing;

-- Combinados (9)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('combinado-omakase-24', 'Omakase', '16 especiales y 8 rebozadas.', 73500, '24 unidades', null, '{}'::text[], false, true, true, 1),
  ('combinado-omakase-premium-26', 'Omakase Premium', '8 especiales, 8 rebozadas y 10 Ebi Furai.', 79000, '26 unidades', null, '{}'::text[], false, true, true, 2),
  ('combinado-tradicional-salmon-20', 'Tradicional de Salmón', 'New York, Philadelphia, Sake Maki, Phila Maki y Niguiris.', 68000, '20 unidades', null, '{}'::text[], false, true, false, 3),
  ('combinado-vegetariano-20', 'Vegetariano', '8 makis, 8 uramakis y 4 rebozadas.', 49500, '20 unidades', null, '{}'::text[], false, true, true, 4),
  ('combinado-joakina-30', 'Joakina', '16 especiales, 10 uramakis y 4 rebozadas.', 79500, '30 unidades', null, '{}'::text[], false, true, false, 5),
  ('combinado-hot-20', 'Hot', '20 unidades rebozadas.', 56500, '20 unidades', null, '{}'::text[], false, true, true, 6),
  ('combinado-tradicional-salmon-delivery', 'Tradicional de Salmón', 'New York, Philadelphia, Sake Maki, Phila Maki y Niguiris. Sin sashimi.', 68000, '20 unidades', null, '{}'::text[], false, false, true, 7),
  ('combinado-especial-20-delivery', 'Especial', '12 especiales y 8 rebozados (a elección del chef).', 61500, '20 unidades', null, '{}'::text[], false, false, true, 8),
  ('combinado-especial-12-delivery', 'Especial', '8 especiales y 4 rebozados (a elección del chef).', 40000, '12 unidades', null, '{}'::text[], false, false, true, 9)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'combinados'
on conflict (slug) do nothing;

-- Platos principales (5)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('principal-teriyaki', 'Salmón Teriyaki', 'Salmón a la plancha con salsa teriyaki y gohan (arroz blanco).', 38000, '', null, '{}'::text[], true, true, true, 1),
  ('principal-wok', 'Wok', 'Salteado de verduras al wok.', 28000, '', null, '{}'::text[], false, true, true, 2),
  ('principal-yakimeshi', 'Yakimeshi', 'Arroz salteado con huevo y vegetales grillados.', 28000, '', null, '{}'::text[], false, true, true, 3),
  ('principal-yakisoba', 'Yakisoba', 'Fideos soba, salteados con huevo y vegetales grillados.', 28000, '', null, '{}'::text[], false, true, true, 4),
  ('principal-trucha-al-ajillo', 'Trucha al Ajillo', '', 0, '', null, '{}'::text[], false, true, true, 5)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'principales'
on conflict (slug) do nothing;

-- Pastelería (4)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('postre-cheesecake', 'Cheesecake', 'Base crocante de cookies de vainilla, perfumada con licor de naranja, relleno de base de crema terminada con salsa de frutos rojos.', 17000, '', null, '{}'::text[], false, true, true, 1),
  ('postre-tiramisu', 'Tiramisú', 'Base de vainillas humedecidas con almíbar de café y coñac, relleno de crema a base de queso mascarpone terminada con polvo de cacao amargo.', 17000, '', null, '{}'::text[], false, true, true, 2),
  ('postre-trilogia-chocolate', 'Trilogía Chocolate', 'Triple mousse de chocolate: semi amargo, leche y blanco.', 17000, '', null, '{}'::text[], false, true, true, 3),
  ('postre-key-lime-pie', 'Key Lime Pie', 'Tarta de lima con base crocante y copos de crema chantilly.', 17000, '', null, '{}'::text[], false, true, true, 4)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'pasteleria'
on conflict (slug) do nothing;

-- Café e infusiones (3)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('cafe-capsula', 'Café cápsula', '', 5300, '', null, '{}'::text[], false, true, false, 1),
  ('infusion-verde', 'Té verde', 'Infusión.', 5300, '', null, '{}'::text[], false, true, false, 2),
  ('infusion-digestiva', 'Té digestivo', 'Infusión.', 5300, '', null, '{}'::text[], false, true, false, 3)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'cafe'
on conflict (slug) do nothing;

-- Bebidas sin alcohol (3)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('bebida-gaseosa-agua', 'Gaseosa o agua mineral', '', 4600, '', null, array['Gaseosa', 'Agua con gas', 'Agua sin gas']::text[], false, true, true, 1),
  ('bebida-limonada', 'Limonada', '', 6600, '500 ml', null, '{}'::text[], false, true, true, 2),
  ('bebida-limonada-mango', 'Limonada de mango con hibiscus', '', 6600, '500 ml', null, '{}'::text[], false, true, true, 3)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'bebidas'
on conflict (slug) do nothing;

-- Cervezas (5)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('cerveza-heineken', 'Heineken', '', 6600, '', null, '{}'::text[], false, true, true, 1),
  ('cerveza-miller', 'Miller', '', 6600, '', null, '{}'::text[], false, true, true, 2),
  ('cerveza-warsteiner', 'Warsteiner', '', 6600, '', null, '{}'::text[], false, true, true, 3),
  ('cerveza-corona', 'Corona', '', 6600, '', null, '{}'::text[], false, true, true, 4),
  ('cerveza-corona-710', 'Corona', '', 11000, '710 ml', null, '{}'::text[], false, true, true, 5)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'cervezas'
on conflict (slug) do nothing;

-- Vinos tintos (8)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('tinto-luigi-bosca', 'Luigi Bosca', 'Malbec · Bodega Luigi Bosca', 35000, '', null, '{}'::text[], false, true, true, 1),
  ('tinto-nicasia-blend', 'Nicasia Blend', 'Malbec · Bodega Catena Zapata', 32000, '', null, '{}'::text[], false, true, true, 2),
  ('tinto-rutini', 'Rutini', 'Malbec · Bodega Rutini Wines', 38000, '', null, '{}'::text[], false, true, true, 3),
  ('tinto-escorihuela-gascon', 'Escorihuela Gascón', 'Malbec · Bodega Escorihuela Gascón', 29000, '', null, '{}'::text[], false, true, true, 4),
  ('tinto-portillo', 'Portillo', 'Malbec · Bodega Salentein', 15000, '', null, '{}'::text[], false, true, true, 5),
  ('tinto-trumpeter', 'Trumpeter', 'Malbec · Bodega Rutini Wines', 28000, '', null, '{}'::text[], false, true, true, 6),
  ('tinto-cordero-piel-de-lobo', 'Cordero con Piel de Lobo', 'Malbec · Bodega Puerta del Abra', 16000, '', null, '{}'::text[], false, true, true, 7),
  ('tinto-los-arboles', 'Los Árboles', 'Malbec · Bodega Navarro Correas', 21000, '', null, '{}'::text[], false, true, true, 8)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'vinos-tintos'
on conflict (slug) do nothing;

-- Vinos rosados (2)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('rosado-la-cellia', 'La Cellia', 'Bodega La Cellia', 21000, '', null, '{}'::text[], false, true, true, 1),
  ('rosado-emilia', 'Emilia', 'Bodega Nieto Senetiner', 16000, '', null, '{}'::text[], false, true, true, 2)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'vinos-rosados'
on conflict (slug) do nothing;

-- Vinos blancos (11)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('blanco-portillo-chardonnay', 'Portillo Chardonnay', 'Chardonnay · Bodega Salentein', 19000, '', null, '{}'::text[], false, true, true, 1),
  ('blanco-santa-julia-chardonnay', 'Santa Julia Chardonnay', 'Chardonnay · Bodega Santa Julia', 15000, '', null, '{}'::text[], false, true, true, 2),
  ('blanco-emilia-chardonnay', 'Emilia Chardonnay', 'Chardonnay · Bodega Nieto Senetiner', 19000, '', null, '{}'::text[], false, true, true, 3),
  ('blanco-catena-dv-chardonnay', 'Catena DV Chardonnay', 'Chardonnay · Bodega Catena Zapata', 30000, '', null, '{}'::text[], false, true, true, 4),
  ('blanco-luigi-bosca-chardonnay', 'Luigi Bosca Chardonnay', 'Chardonnay · Bodega Luigi Bosca', 26000, '', null, '{}'::text[], false, true, true, 5),
  ('blanco-la-linda-chardonnay', 'La Linda Chardonnay', 'Chardonnay · Bodega Luigi Bosca', 24000, '', null, '{}'::text[], false, true, true, 6),
  ('blanco-emilia-sauvignon', 'Emilia Sauvignon Blanc', 'Sauvignon Blanc · Bodega Nieto Senetiner', 19000, '', null, '{}'::text[], false, true, true, 7),
  ('blanco-santa-julia-sauvignon', 'Santa Julia Sauvignon Blanc', 'Sauvignon Blanc · Bodega Santa Julia', 15000, '', null, '{}'::text[], false, true, true, 8),
  ('blanco-santa-julia-torrontes', 'Santa Julia Torrontés', 'Torrontés · Bodega Santa Julia', 15000, '', null, '{}'::text[], false, true, true, 9),
  ('blanco-santa-julia-chenin', 'Santa Julia Chenin', 'Dulce · Bodega Santa Julia', 21000, '', null, '{}'::text[], false, true, true, 10),
  ('blanco-santa-julia-tardio', 'Santa Julia Tardío', 'Dulce · Bodega Santa Julia', 14000, '500 ml', null, '{}'::text[], false, true, true, 11)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'vinos-blancos'
on conflict (slug) do nothing;

-- Espumantes (4)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('espumante-nieto-brut-nature', 'Nieto Brut Nature', 'Bodega Nieto Senetiner', 29000, '', null, '{}'::text[], false, true, true, 1),
  ('espumante-chandon-extra-brut', 'Chandon Extra Brut', 'Bodega Chandon', 37000, '', null, '{}'::text[], false, true, true, 2),
  ('espumante-baron-b', 'Baron B', 'Bodega Chandon', 56000, '', null, '{}'::text[], false, true, true, 3),
  ('espumante-salentein-blanc-de-blancs', 'Salentein Blanc de Blancs Brut Nature', 'Bodega Salentein', 29000, '', null, '{}'::text[], false, true, true, 4)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'espumantes'
on conflict (slug) do nothing;

-- Tragos (11)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('trago-caipirinha', 'Caipirinha', '', 13000, '', null, '{}'::text[], false, true, false, 1),
  ('trago-caipiroska', 'Caipiroska', '', 13000, '', null, '{}'::text[], false, true, false, 2),
  ('trago-caipisake', 'Caipisake', '', 13000, '', null, '{}'::text[], false, true, false, 3),
  ('trago-sake', 'Sake', '', 13000, '70 ml', null, '{}'::text[], false, true, false, 4),
  ('trago-fernet', 'Fernet', '', 13000, '', null, '{}'::text[], false, true, false, 5),
  ('trago-campari', 'Campari', '', 13000, '', null, '{}'::text[], false, true, false, 6),
  ('trago-aperol-spritz', 'Aperol Spritz', '', 17000, '', null, '{}'::text[], false, true, false, 7),
  ('trago-gin-tonic', 'Gin Tonic', '', 13000, '', null, '{}'::text[], false, true, false, 8),
  ('trago-gin-beefeater', 'Gin Beefeater', '', 17000, '', null, '{}'::text[], false, true, false, 9),
  ('trago-pepe-tonic', 'Pepe Tonic', '', 13000, '', null, '{}'::text[], false, true, false, 10),
  ('trago-daiquiri', 'Daiquiri', '', 13000, '', null, '{}'::text[], false, true, false, 11)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'tragos'
on conflict (slug) do nothing;

-- Adicionales (4)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('adicional-shari', 'Shari', 'Arroz blanco avinagrado.', 7500, '', null, '{}'::text[], false, true, true, 1),
  ('adicional-salsa', 'Salsa', 'Teriyaki, agridulce o mostaza y miel.', 4500, '', null, array['Teriyaki', 'Agridulce', 'Mostaza y miel']::text[], false, true, true, 2),
  ('adicional-wasabi', 'Wasabi', '', 3500, '', null, '{}'::text[], false, true, true, 3),
  ('adicional-jengibre', 'Jengibre', '', 3500, '', null, '{}'::text[], false, true, true, 4)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'adicionales'
on conflict (slug) do nothing;

-- Variantes (Wok, Yakimeshi, Yakisoba)
insert into public.product_variants (slug, product_id, name, price, sort)
select v.slug, p.id, v.name, v.price, v.sort from (values
  ('wok-pollo', 'principal-wok', 'Pollo', 28000, 1),
  ('wok-lomo', 'principal-wok', 'Lomo', 28000, 2),
  ('wok-salmon', 'principal-wok', 'Salmón', 28000, 3),
  ('wok-langostinos', 'principal-wok', 'Langostinos', 28000, 4),
  ('yakimeshi-pollo', 'principal-yakimeshi', 'Pollo', 28000, 1),
  ('yakimeshi-lomo', 'principal-yakimeshi', 'Lomo', 28000, 2),
  ('yakimeshi-salmon', 'principal-yakimeshi', 'Salmón', 28000, 3),
  ('yakimeshi-langostinos', 'principal-yakimeshi', 'Langostinos', 28000, 4),
  ('yakisoba-pollo', 'principal-yakisoba', 'Pollo', 28000, 1),
  ('yakisoba-lomo', 'principal-yakisoba', 'Lomo', 28000, 2),
  ('yakisoba-salmon', 'principal-yakisoba', 'Salmón', 28000, 3),
  ('yakisoba-langostinos', 'principal-yakisoba', 'Langostinos', 28000, 4),
  ('trago-caipirinha-clasica', 'trago-caipirinha', 'Clásica', 13000, 1),
  ('trago-caipirinha-maracuya', 'trago-caipirinha', 'Con maracuyá', 17000, 2),
  ('trago-caipiroska-clasica', 'trago-caipiroska', 'Clásica', 13000, 1),
  ('trago-caipiroska-maracuya', 'trago-caipiroska', 'Con maracuyá', 17000, 2),
  ('trago-caipisake-clasica', 'trago-caipisake', 'Clásica', 13000, 1),
  ('trago-caipisake-maracuya', 'trago-caipisake', 'Con maracuyá', 17000, 2)
) as v (slug, product_slug, name, price, sort)
join public.products p on p.slug = v.product_slug
on conflict (slug) do nothing;

-- Adicionales disponibles por categoría
insert into public.product_addons (category_id, addon_product_id, sort)
select c.id, p.id, v.sort from (values
  ('sushi', 'adicional-shari', 1),
  ('sushi', 'adicional-salsa', 2),
  ('sushi', 'adicional-wasabi', 3),
  ('sushi', 'adicional-jengibre', 4),
  ('rolls', 'adicional-shari', 1),
  ('rolls', 'adicional-salsa', 2),
  ('rolls', 'adicional-wasabi', 3),
  ('rolls', 'adicional-jengibre', 4),
  ('calientes', 'adicional-shari', 1),
  ('calientes', 'adicional-salsa', 2),
  ('calientes', 'adicional-wasabi', 3),
  ('calientes', 'adicional-jengibre', 4),
  ('niguiris', 'adicional-shari', 1),
  ('niguiris', 'adicional-salsa', 2),
  ('niguiris', 'adicional-wasabi', 3),
  ('niguiris', 'adicional-jengibre', 4),
  ('geishas', 'adicional-shari', 1),
  ('geishas', 'adicional-salsa', 2),
  ('geishas', 'adicional-wasabi', 3),
  ('geishas', 'adicional-jengibre', 4),
  ('combinados', 'adicional-shari', 1),
  ('combinados', 'adicional-salsa', 2),
  ('combinados', 'adicional-wasabi', 3),
  ('combinados', 'adicional-jengibre', 4)
) as v (cat_slug, addon_slug, sort)
join public.categories c on c.slug = v.cat_slug
join public.products p on p.slug = v.addon_slug
on conflict (product_id, category_id, addon_product_id) do nothing;

-- Datos del local (confirmar dirección, teléfono, WhatsApp y horarios desde el panel)
insert into public.restaurant_settings (id, name, tagline, address, phone, whatsapp, instagram, facebook, maps_url, payments, payment_note, reservation_times, images, gallery)
values (1, 'JOAKINA SUSHI', 'Sushi Art · Japanese Experience', 'Ricardo Balbín 2670, Ciudad Jardín, El Palomar', '11 7395-3800', '5491155281143', 'joakinasushi', 'joakinasushibar', 'https://www.google.com/maps/search/?api=1&query=Ricardo+Balb%C3%ADn+2670%2C+Ciudad+Jard%C3%ADn%2C+El+Palomar', 'Débito, Transferencia', 'No se acepta tarjeta de crédito.', '19:00, 19:30, 20:00, 20:30, 21:00, 21:30, 22:00, 22:30, 23:00, 23:30', '{"hero":"/img/hero.webp","experience1":"/img/exp-sushi.webp","experience2":"/img/exp-combinados.webp","experience3":"/img/exp-cocina.webp","combinados":"/img/combinados-feature.webp","reservas":"/img/reservas.webp","nosotros":"/img/nosotros.webp"}'::jsonb, '[{"id":"g1","src":"/img/gal-1.webp","title":"Niguiris","cat":"Sushi","visible":false},{"id":"g2","src":"/img/gal-2.webp","title":"Rolls de salmón","cat":"Sushi","visible":false},{"id":"g3","src":"/img/gal-3.webp","title":"Bandeja para compartir","cat":"Combinados","visible":false},{"id":"g4","src":"/img/gal-4.webp","title":"Selección de sushi","cat":"Combinados","visible":false},{"id":"g5","src":"/img/gal-5.webp","title":"Rolls rebozados","cat":"Sushi","visible":false},{"id":"g6","src":"/img/gal-6.webp","title":"Salmón a la plancha","cat":"Cocina","visible":false}]'::jsonb)
on conflict (id) do nothing;

insert into public.business_hours (weekday, closed, opens_at, closes_at) values
  (1, true, null, null),
  (2, false, '19:00', '00:00'),
  (3, false, '19:00', '00:00'),
  (4, false, '19:00', '00:00'),
  (5, false, '19:00', '00:00'),
  (6, false, '19:00', '00:00'),
  (0, false, '19:00', '00:00')
on conflict (weekday) do nothing;

insert into public.delivery_settings (id) values (1) on conflict (id) do nothing;

-- Mesas del salón (las mesas a medida unen mesas para grupos grandes)
insert into public.dining_tables (id, label, seats, members, sort) values
  ('M1', 'Mesa 1', 2, '{}'::text[], 1),
  ('M2', 'Mesa 2', 2, '{}'::text[], 2),
  ('M3', 'Mesa 3', 2, '{}'::text[], 3),
  ('M4', 'Mesa 4', 2, '{}'::text[], 4),
  ('M5', 'Mesa 5', 2, '{}'::text[], 5),
  ('M6', 'Mesa 6', 2, '{}'::text[], 6),
  ('M7', 'Mesa 7', 2, '{}'::text[], 7),
  ('M8', 'Mesa 8', 2, '{}'::text[], 8),
  ('M9', 'Mesa 9', 2, '{}'::text[], 9),
  ('M10', 'Mesa 10', 2, '{}'::text[], 10),
  ('M11', 'Mesa 11', 4, '{}'::text[], 11),
  ('M12', 'Mesa 12', 4, '{}'::text[], 12),
  ('M13', 'Mesa 13', 4, '{}'::text[], 13),
  ('M14', 'Mesa 14', 4, '{}'::text[], 14),
  ('M15', 'Mesa 15', 4, '{}'::text[], 15),
  ('M16', 'Mesa 16', 4, '{}'::text[], 16),
  ('M17', 'Mesa 17', 4, '{}'::text[], 17),
  ('M18', 'Mesa 18', 4, '{}'::text[], 18),
  ('M19', 'Mesa 19', 4, '{}'::text[], 19),
  ('M20', 'Mesa 20', 6, '{}'::text[], 20),
  ('M21', 'Mesa 21', 6, '{}'::text[], 21),
  ('MG', 'Mesa a medida (hasta 12)', 12, array['M20', 'M21']::text[], 22),
  ('MX', 'Mesa a medida (hasta 16)', 16, array['M19', 'M20', 'M21']::text[], 23)
on conflict (id) do nothing;


-- ════════════════════════════════════════════════════════════════════
-- JOAKINA SUSHI ART · 07 · DIGITAL CARD (NFC / QR)  — /joaquina
-- Seguro para volver a ejecutar. No borra datos.
-- - La configuración pública vive en restaurant_settings.digital_card (sin datos sensibles).
-- - La contraseña del Wi-Fi está en una tabla sólo para administradores y se entrega al
--   visitante únicamente con digital_card_wifi(), cuando abre el Wi-Fi.
-- - Las analíticas son contadores por día (sin datos personales) y llegan en lotes.
-- ════════════════════════════════════════════════════════════════════

alter table public.restaurant_settings add column if not exists digital_card jsonb not null default '{}'::jsonb;

create table if not exists public.digital_card_wifi (
  id         smallint primary key default 1 check (id = 1),
  ssid       text not null default '' check (char_length(ssid) <= 32),
  password   text not null default '' check (char_length(password) <= 63),
  security   text not null default 'WPA' check (security in ('WPA', 'WEP', 'nopass')),
  hidden     boolean not null default false,   -- red oculta
  visible    boolean not null default true,    -- mostrar el Wi-Fi en la tarjeta
  updated_at timestamptz not null default now()
);
insert into public.digital_card_wifi (id) values (1) on conflict (id) do nothing;
-- Imagen opcional con el QR del Wi-Fi (por ejemplo, la del router). Va acá y no en la config
-- pública porque el QR contiene la contraseña.
alter table public.digital_card_wifi add column if not exists qr_image text not null default '' check (char_length(qr_image) <= 1000);

create table if not exists public.digital_card_stats (
  day    date not null,
  event  text not null check (event in ('visit', 'review', 'wifi', 'whatsapp', 'instagram', 'menu', 'reservas', 'custom')),
  source text not null default 'directo' check (source in ('directo', 'qr', 'nfc')),
  count  integer not null default 0 check (count >= 0),
  primary key (day, event, source)
);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'digital_card_wifi_updated_at') then
    create trigger digital_card_wifi_updated_at before update on public.digital_card_wifi
    for each row execute function public.set_updated_at();
  end if;
end $$;

-- ── Wi-Fi para el visitante ─────────────────────────────────────────
-- Sólo devuelve datos si el Wi-Fi está activo en la tarjeta y tiene nombre de red.
drop function if exists public.digital_card_wifi();
create function public.digital_card_wifi() returns table (ssid text, password text, security text, hidden boolean, qr_image text)
language sql stable security definer set search_path = '' as $$
  select w.ssid, w.password, w.security, w.hidden, w.qr_image
  from public.digital_card_wifi w, public.restaurant_settings s
  where w.id = 1 and s.id = 1 and w.visible and w.ssid <> ''
    and exists (select 1 from jsonb_array_elements(coalesce(s.digital_card -> 'actions', '[]'::jsonb)) a
                where a ->> 'id' = 'wifi' and coalesce((a ->> 'enabled')::boolean, true))
$$;

-- ── Analíticas en lote ──────────────────────────────────────────────
-- p = { source: 'qr' | 'nfc' | 'directo', events: { visit: 1, menu: 2, ... } }
-- Topes por envío para que nadie infle los números de golpe.
create or replace function public.track_digital_card(p jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_source text := coalesce(nullif(p ->> 'source', ''), 'directo');
  k text;
  v text;
  n integer;
begin
  if v_source not in ('directo', 'qr', 'nfc') then v_source := 'directo'; end if;
  if jsonb_typeof(p -> 'events') is distinct from 'object' then return; end if;
  for k, v in select key, value #>> '{}' from jsonb_each(p -> 'events') loop
    continue when k not in ('visit', 'review', 'wifi', 'whatsapp', 'instagram', 'menu', 'reservas', 'custom');
    continue when coalesce(v, '') !~ '^[0-9]{1,3}$';
    n := least(v::integer, case when k = 'visit' then 1 else 10 end);
    continue when n <= 0;
    insert into public.digital_card_stats (day, event, source, count) values (public.today_ar(), k, v_source, n)
    on conflict (day, event, source) do update set count = public.digital_card_stats.count + excluded.count;
  end loop;
end $$;

-- ── Seguridad ───────────────────────────────────────────────────────
alter table public.digital_card_wifi enable row level security;
alter table public.digital_card_stats enable row level security;
drop policy if exists jk_admin_all on public.digital_card_wifi;
drop policy if exists jk_admin_read on public.digital_card_stats;
create policy jk_admin_all on public.digital_card_wifi for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy jk_admin_read on public.digital_card_stats for select to authenticated using ((select public.is_admin()));

revoke all on public.digital_card_wifi, public.digital_card_stats from anon;
grant select, insert, update on public.digital_card_wifi to authenticated;
grant select on public.digital_card_stats to authenticated;

revoke execute on function public.digital_card_wifi(), public.track_digital_card(jsonb) from public, anon, authenticated;
grant execute on function public.digital_card_wifi(), public.track_digital_card(jsonb) to anon, authenticated;
