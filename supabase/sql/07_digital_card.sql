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
