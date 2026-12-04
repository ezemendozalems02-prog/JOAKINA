/**
 * Genera supabase/sql/05_seed.sql (carta completa + configuración inicial) desde
 * src/data/catalog.js y src/data/siteData.js, y arma supabase/joakina_completo.sql
 * con los 5 scripts en orden. Uso: npm run seed:sql
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { CATALOG } from '../src/data/catalog.js'
import { DEFAULT_DATA } from '../src/data/siteData.js'
import { TABLES, CUSTOM_TABLE } from '../src/lib/reservations.js'

const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`)
const arr = (list) => (list?.length ? `array[${list.map(q).join(', ')}]::text[]` : `'{}'::text[]`)
const json = (v) => `${q(JSON.stringify(v))}::jsonb`
const out = []
const push = (...lines) => out.push(...lines)

push('-- ════════════════════════════════════════════════════════════════════',
  '-- JOAKINA SUSHI ART · 05 · CARGA INICIAL (generado por scripts/build-sql.mjs)',
  '-- Carta completa, variantes, adicionales y configuración. "on conflict do nothing":',
  '-- si se vuelve a ejecutar no duplica nada ni pisa los cambios hechos desde el panel.',
  '-- ════════════════════════════════════════════════════════════════════', '')

push('-- Categorías')
push('insert into public.categories (slug, name, intro, sort) values')
push(CATALOG.map((c, i) => `  (${q(c.slug)}, ${q(c.name)}, ${q(c.intro ?? '')}, ${i + 1})`).join(',\n') + '\non conflict (slug) do nothing;', '')

let products = 0
let options = 0
for (const c of CATALOG) {
  push(`-- ${c.name} (${c.products.length})`)
  push('insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)')
  push(`select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort`)
  push('from (values')
  push(c.products.map((p, i) => `  (${q(p.slug)}, ${q(p.name)}, ${q(p.description ?? '')}, ${p.price}, ${q(p.units ?? '')}, ${q(p.image ?? null)}, ${arr(p.choices)}, ${!!p.featured}, ${p.menu !== false}, ${p.delivery ?? c.delivery !== false}, ${i + 1})`).join(',\n'))
  push(') as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)')
  push(`join public.categories c on c.slug = ${q(c.slug)}`)
  push('on conflict (slug) do nothing;', '')
  products += c.products.length
  options += c.products.reduce((n, p) => n + (p.variants?.length || 1), 0)
}

const variants = CATALOG.flatMap((c) => c.products.flatMap((p) => (p.variants ?? []).map((v, i) => ({ ...v, product: p.slug, sort: i + 1 }))))
push('-- Variantes (Wok, Yakimeshi, Yakisoba)')
push('insert into public.product_variants (slug, product_id, name, price, sort)')
push('select v.slug, p.id, v.name, v.price, v.sort from (values')
push(variants.map((v) => `  (${q(v.slug)}, ${q(v.product)}, ${q(v.name)}, ${v.price}, ${v.sort})`).join(',\n'))
push(') as v (slug, product_slug, name, price, sort)')
push('join public.products p on p.slug = v.product_slug')
push('on conflict (slug) do nothing;', '')

const addons = CATALOG.flatMap((c) => (c.addons ?? []).map((a, i) => ({ cat: c.slug, addon: a, sort: i + 1 })))
push('-- Adicionales disponibles por categoría')
push('insert into public.product_addons (category_id, addon_product_id, sort)')
push('select c.id, p.id, v.sort from (values')
push(addons.map((a) => `  (${q(a.cat)}, ${q(a.addon)}, ${a.sort})`).join(',\n'))
push(') as v (cat_slug, addon_slug, sort)')
push('join public.categories c on c.slug = v.cat_slug')
push('join public.products p on p.slug = v.addon_slug')
push('on conflict (product_id, category_id, addon_product_id) do nothing;', '')

const info = DEFAULT_DATA.info
push('-- Datos del local (confirmar dirección, teléfono, WhatsApp y horarios desde el panel)')
push('insert into public.restaurant_settings (id, name, tagline, address, phone, whatsapp, instagram, facebook, maps_url, payments, payment_note, reservation_times, images, gallery)')
push(`values (1, ${q(info.name)}, ${q(info.tagline)}, ${q(info.address)}, ${q(info.phone)}, ${q(info.whatsapp)}, ${q(info.instagram)}, ${q(info.facebook)}, ${q(info.mapsUrl)}, ${q(info.payments)}, ${q(info.paymentNote)}, ${q(info.reservationTimes)}, ${json(DEFAULT_DATA.images)}, ${json(DEFAULT_DATA.gallery)})`)
push('on conflict (id) do nothing;', '')

push('insert into public.business_hours (weekday, closed, opens_at, closes_at) values')
push(DEFAULT_DATA.businessHours.map((h) => `  (${h.weekday}, ${h.closed}, ${h.closed ? 'null' : q(h.opens)}, ${h.closed ? 'null' : q(h.closes)})`).join(',\n'))
push('on conflict (weekday) do nothing;', '')

push('insert into public.delivery_settings (id) values (1) on conflict (id) do nothing;', '')

push('-- Mesas del salón (la mesa a medida une la 9 y la 10)')
push('insert into public.dining_tables (id, label, seats, members, sort) values')
push([...TABLES, CUSTOM_TABLE].map((t, i) => `  (${q(t.id)}, ${q(t.label)}, ${t.seats}, ${arr(t.members)}, ${i + 1})`).join(',\n'))
push('on conflict (id) do nothing;', '')

writeFileSync('supabase/sql/05_seed.sql', out.join('\n'))
const files = ['01_schema', '02_functions', '03_security', '04_storage', '05_seed', '07_digital_card']
const full = files.map((f) => readFileSync(`supabase/sql/${f}.sql`, 'utf8')).join('\n\n')
writeFileSync('supabase/joakina_completo.sql', full)
console.log(`OK · ${CATALOG.length} categorías · ${products} productos · ${options} opciones de venta · ${variants.length} variantes · ${addons.length} vínculos de adicionales`)
