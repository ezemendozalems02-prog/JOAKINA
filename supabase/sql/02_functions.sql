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
