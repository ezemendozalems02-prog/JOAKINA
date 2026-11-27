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
