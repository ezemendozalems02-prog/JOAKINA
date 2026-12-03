/**
 * Capa de datos de Supabase. Traduce las tablas al formato que ya usa la web
 * (data.menu, data.info, data.service…) y guarda los cambios del panel.
 * Sólo se usa cuando hay VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY (ver src/lib/supabase.js).
 */
import { supabase } from './supabase'
import { toInt } from './pricing'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isUuid = (v) => UUID.test(String(v ?? ''))
const nullIfEmpty = (v) => (String(v ?? '').trim() === '' ? null : v)
const intOrNull = (v) => (String(v ?? '').trim() === '' ? null : toInt(v))
const str = (v) => (v === null || v === undefined ? '' : String(v))
const hhmm = (t) => (t ? String(t).slice(0, 5) : '')
const slugify = (s) => `${String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'producto'}-${Math.random().toString(36).slice(2, 7)}`

/** Error con mensaje para mostrar. Los mensajes de las funciones del servidor ya vienen en castellano. */
export class DbError extends Error {}
const must = ({ data, error }) => {
  if (error) {
    const msg = error.code === 'P0001' ? error.message
      : /row-level security|permission denied/i.test(error.message) ? 'No tenés permiso para hacer esto. Volvé a iniciar sesión.'
        : /fetch|network/i.test(error.message) ? 'Sin conexión con el servidor. Probá de nuevo.'
          : error.message
    throw new DbError(msg)
  }
  return data
}

// ── Lectura de todo el sitio ────────────────────────────────────────
export async function loadSite() {
  const [cats, prods, addons, promos, banners, settings, hours, delivery] = await Promise.all([
    supabase.from('categories').select('*').order('sort'),
    supabase.from('products').select('*, product_variants(*)').order('sort'),
    supabase.from('product_addons').select('*').order('sort'),
    supabase.from('promotions').select('*').order('sort'),
    supabase.from('banners').select('*').order('sort'),
    supabase.from('restaurant_settings').select('*').eq('id', 1).maybeSingle(),
    supabase.from('business_hours').select('*'),
    supabase.from('delivery_settings').select('*').eq('id', 1).maybeSingle(),
  ]).then((all) => all.map(must))

  const menu = {}
  for (const c of cats) {
    menu[c.slug] = {
      id: c.id, label: c.name, intro: c.intro, active: c.active,
      addons: addons.filter((a) => a.category_id === c.id).map((a) => a.addon_product_id),
      items: prods.filter((p) => p.category_id === c.id).map((p) => ({
        id: p.id, slug: p.slug, name: p.name, description: p.description, price: String(p.price), units: p.units,
        image: p.image_url ?? '', badge: p.badge, visible: p.active, available: p.available, featured: p.featured,
        showMenu: p.in_menu !== false, showDelivery: p.in_delivery !== false,
        choices: p.choices ?? [],
        addons: addons.filter((a) => a.product_id === p.id).map((a) => a.addon_product_id),
        variants: (p.product_variants ?? []).sort((a, b) => a.sort - b.sort)
          .map((v) => ({ id: v.id, slug: v.slug, name: v.name, price: String(v.price), active: v.active })),
      })),
    }
  }

  const s = settings ?? {}
  const d = delivery ?? {}
  return {
    menu,
    info: {
      name: s.name, tagline: s.tagline, address: s.address, phone: s.phone, whatsapp: s.whatsapp,
      instagram: s.instagram, facebook: s.facebook, mapsUrl: s.maps_url, payments: s.payments,
      paymentNote: s.payment_note, reservationTimes: s.reservation_times, reservationAutoConfirm: s.reservation_auto_confirm,
      clubVisible: s.club_visible === true,
    },
    images: s.images ?? {},
    digitalCard: s.digital_card ?? {},
    gallery: Array.isArray(s.gallery) ? s.gallery : [],
    businessHours: hours.map((h) => ({ weekday: h.weekday, closed: h.closed, opens: hhmm(h.opens_at), closes: hhmm(h.closes_at) })),
    service: {
      retiro: { enabled: d.pickup_enabled ?? true, minutes: str(d.pickup_minutes), note: str(d.pickup_note) },
      delivery: {
        enabled: d.delivery_enabled ?? true, minutes: str(d.delivery_minutes), note: str(d.delivery_note),
        fee: str(d.delivery_fee), freeFrom: str(d.free_from), minOrder: str(d.min_order),
      },
    },
    promos: promos.map((p) => ({
      id: p.id, title: p.title, description: p.description, productId: p.product_id ?? '', promoPrice: str(p.promo_price),
      image: p.image_url ?? '', startsOn: p.starts_on ?? '', endsOn: p.ends_on ?? '', visible: p.active,
    })),
    banners: banners.map((b) => ({
      id: b.id, title: b.title, subtitle: b.subtitle, image: b.image_url ?? '', link: b.link_url, linkLabel: b.link_label,
      startsOn: b.starts_on ?? '', endsOn: b.ends_on ?? '', visible: b.active,
    })),
  }
}

// ── Guardado desde el panel ─────────────────────────────────────────
const productRow = (item, categoryId, sort) => {
  const price = toInt(item.price)
  if (!String(item.name ?? '').trim()) throw new DbError('Hay un producto sin nombre.')
  if (String(item.price ?? '').trim() === '' || !Number.isFinite(price)) throw new DbError(`Revisá el precio de ${item.name}.`)
  return {
    category_id: categoryId, name: item.name.trim(), description: str(item.description).trim(), price,
    units: str(item.units).trim(), image_url: nullIfEmpty(item.image), badge: str(item.badge),
    choices: (item.choices ?? []).map((c) => c.trim()).filter(Boolean),
    active: item.visible !== false, available: item.available !== false, featured: !!item.featured, sort,
    in_menu: item.showMenu !== false, in_delivery: item.showDelivery !== false,
  }
}
const variantRow = (v, productId, sort) => {
  if (!String(v.name ?? '').trim()) throw new DbError('Hay una variante sin nombre.')
  return { product_id: productId, name: v.name.trim(), price: toInt(v.price), active: v.active !== false, sort }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** Guarda sólo lo que cambió en la carta: productos, variantes, adicionales por categoría y textos de categoría. */
export async function saveMenu(prev, next) {
  const prevItems = Object.entries(prev).flatMap(([key, c]) => c.items.map((item, i) => ({ item, row: productRow(item, c.id, i + 1), key })))
  const nextIds = new Set()

  for (const [key, cat] of Object.entries(next)) {
    const before = prev[key]
    if (before && (before.label !== cat.label || before.intro !== cat.intro)) {
      must(await supabase.from('categories').update({ name: cat.label, intro: cat.intro ?? '' }).eq('id', cat.id))
    }
    // Adicionales de la categoría.
    const oldAddons = before?.addons ?? []
    const newAddons = cat.addons ?? []
    const removedAddons = oldAddons.filter((id) => !newAddons.includes(id))
    if (removedAddons.length) must(await supabase.from('product_addons').delete().eq('category_id', cat.id).in('addon_product_id', removedAddons))
    const addedAddons = newAddons.filter((id) => !oldAddons.includes(id) && isUuid(id))
    if (addedAddons.length) {
      must(await supabase.from('product_addons').insert(addedAddons.map((id) => ({ category_id: cat.id, addon_product_id: id, sort: newAddons.indexOf(id) + 1 }))))
    }

    for (const [i, item] of cat.items.entries()) {
      const row = productRow(item, cat.id, i + 1)
      let productId = item.id
      const old = prevItems.find((p) => p.item.id === item.id)
      if (!isUuid(item.id) || !old) {
        const created = must(await supabase.from('products').insert({ ...row, slug: slugify(item.name) }).select('id').single())
        productId = created.id
      } else if (!same(old.row, row)) {
        must(await supabase.from('products').update(row).eq('id', productId))
        if (row.image_url && row.image_url !== old.row.image_url) {
          await supabase.from('product_images').insert({ product_id: productId, url: row.image_url, alt: row.name })
        }
      }
      nextIds.add(productId)

      // Variantes.
      const oldVariants = old?.item.variants ?? []
      const newVariants = item.variants ?? []
      const keep = new Set(newVariants.filter((v) => isUuid(v.id)).map((v) => v.id))
      const dropped = oldVariants.filter((v) => !keep.has(v.id)).map((v) => v.id)
      if (dropped.length) must(await supabase.from('product_variants').delete().in('id', dropped))
      for (const [j, v] of newVariants.entries()) {
        const vrow = variantRow(v, productId, j + 1)
        const ov = oldVariants.find((x) => x.id === v.id)
        if (!isUuid(v.id) || !ov) must(await supabase.from('product_variants').insert(vrow))
        else if (!same(variantRow(ov, productId, oldVariants.indexOf(ov) + 1), vrow)) must(await supabase.from('product_variants').update(vrow).eq('id', v.id))
      }
    }
  }

  const removed = prevItems.filter((p) => isUuid(p.item.id) && !nextIds.has(p.item.id)).map((p) => p.item.id)
  if (removed.length) must(await supabase.from('products').delete().in('id', removed))
}

/** Sincroniza una lista simple (promociones, banners) por id. */
async function saveList(table, prev, next, toRow) {
  const keep = new Set(next.filter((x) => isUuid(x.id)).map((x) => x.id))
  const dropped = prev.filter((x) => isUuid(x.id) && !keep.has(x.id)).map((x) => x.id)
  if (dropped.length) must(await supabase.from(table).delete().in('id', dropped))
  for (const [i, x] of next.entries()) {
    const row = toRow(x, i + 1)
    const old = prev.find((p) => p.id === x.id)
    if (!isUuid(x.id) || !old) must(await supabase.from(table).insert(row))
    else if (!same(toRow(old, prev.indexOf(old) + 1), row)) must(await supabase.from(table).update(row).eq('id', x.id))
  }
}

export const savePromos = (prev, next) => saveList('promotions', prev, next, (p, sort) => {
  if (!String(p.title ?? '').trim()) throw new DbError('Hay una promoción sin título.')
  return {
    title: p.title.trim(), description: str(p.description).trim(), product_id: isUuid(p.productId) ? p.productId : null,
    promo_price: intOrNull(p.promoPrice), image_url: nullIfEmpty(p.image), starts_on: nullIfEmpty(p.startsOn),
    ends_on: nullIfEmpty(p.endsOn), active: p.visible !== false, sort,
  }
})

export const saveBanners = (prev, next) => saveList('banners', prev, next, (b, sort) => {
  if (!String(b.title ?? '').trim()) throw new DbError('Hay un banner sin título.')
  return {
    title: b.title.trim(), subtitle: str(b.subtitle).trim(), image_url: nullIfEmpty(b.image), link_url: str(b.link).trim(),
    link_label: str(b.linkLabel).trim(), starts_on: nullIfEmpty(b.startsOn), ends_on: nullIfEmpty(b.endsOn),
    active: b.visible !== false, sort,
  }
})

export async function saveInfo(info) {
  must(await supabase.from('restaurant_settings').update({
    name: str(info.name), tagline: str(info.tagline), address: str(info.address), phone: str(info.phone),
    whatsapp: str(info.whatsapp).replace(/\D/g, ''), instagram: str(info.instagram), facebook: str(info.facebook),
    maps_url: str(info.mapsUrl), payments: str(info.payments), payment_note: str(info.paymentNote),
    reservation_times: str(info.reservationTimes), reservation_auto_confirm: info.reservationAutoConfirm !== false,
    club_visible: info.clubVisible === true,
  }).eq('id', 1))
}

export async function saveHours(hours) {
  must(await supabase.from('business_hours').upsert(hours.map((h) => ({
    weekday: h.weekday, closed: !!h.closed, opens_at: h.closed ? null : h.opens || null, closes_at: h.closed ? null : h.closes || null,
  }))))
}

export const saveImages = async (images) => must(await supabase.from('restaurant_settings').update({ images }).eq('id', 1))
export const saveGallery = async (gallery) => must(await supabase.from('restaurant_settings').update({ gallery }).eq('id', 1))

export async function saveService(service) {
  const r = service.retiro
  const d = service.delivery
  must(await supabase.from('delivery_settings').update({
    pickup_enabled: !!r.enabled, pickup_minutes: str(r.minutes), pickup_note: str(r.note),
    delivery_enabled: !!d.enabled, delivery_minutes: str(d.minutes), delivery_note: str(d.note),
    delivery_fee: intOrNull(d.fee), free_from: intOrNull(d.freeFrom), min_order: intOrNull(d.minOrder),
  }).eq('id', 1))
}

// ── Imágenes (Supabase Storage) ─────────────────────────────────────
/** Achica la foto (máx. 1600 px, WebP) antes de subirla: carga rápido en celulares. */
async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.84))
    return blob && blob.size < file.size ? new File([blob], 'foto.webp', { type: 'image/webp' }) : file
  } catch { return file }
}

/** Copia WebP de la foto con el lado mayor limitado a `max`. null si el navegador no puede procesarla. */
async function toWebp(bitmap, max) {
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.84))
  return blob?.type === 'image/webp' ? blob : null
}

const put = async (path, body, contentType) => must(await supabase.storage.from('media').upload(path, body, { contentType, cacheControl: '31536000' }))
const publicUrl = (path) => supabase.storage.from('media').getPublicUrl(path).data.publicUrl

export async function uploadImage(file, folder = 'general') {
  if (!file?.type?.startsWith('image/')) throw new DbError('Elegí un archivo de imagen.')
  const name = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  // Fotos de la carta: dos tamaños, para que en el celular se descargue la chica.
  if (folder === 'productos' && /^image\/(jpeg|png|webp)$/.test(file.type)) {
    const bitmap = await createImageBitmap(file).catch(() => null)
    const large = bitmap && await toWebp(bitmap, 1200)
    const small = large && await toWebp(bitmap, 480)
    if (large && small) {
      await put(`${name}-480.webp`, small, 'image/webp')
      await put(`${name}-1200.webp`, large, 'image/webp')
      return publicUrl(`${name}-1200.webp`)
    }
  }
  const ready = await shrink(file)
  if (ready.size > 5 * 1024 * 1024) throw new DbError('La imagen pesa más de 5 MB.')
  const ext = ready.type === 'image/webp' ? 'webp' : (ready.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `${name}.${ext}`
  await put(path, ready, ready.type)
  return publicUrl(path)
}

/** Asigna la foto principal de un producto (y la deja en su historial de imágenes). */
export async function setProductImage(productId, url, alt = '') {
  if (!isUuid(productId)) throw new DbError('Producto inválido.')
  const rows = must(await supabase.from('products').update({ image_url: url }).eq('id', productId).select('id'))
  if (!rows.length) throw new DbError('No se encontró el producto o no tenés permiso.')
  await supabase.from('product_images').insert({ product_id: productId, url, alt })
}

// ── Digital Card (NFC / QR) ─────────────────────────────────────────
export const saveDigitalCard = async (card) => must(await supabase.from('restaurant_settings').update({ digital_card: card }).eq('id', 1))

/** Wi-Fi completo (sólo administradores: la tabla está protegida por RLS). */
export async function loadCardWifi() {
  const row = must(await supabase.from('digital_card_wifi').select('ssid, password, security, hidden, visible, qr_image').eq('id', 1).maybeSingle())
  if (!row) return { ssid: '', password: '', security: 'WPA', hidden: false, visible: true, qrImage: '' }
  const { qr_image, ...rest } = row
  return { ...rest, qrImage: qr_image ?? '' }
}
export async function saveCardWifi(w) {
  must(await supabase.from('digital_card_wifi').upsert({
    id: 1, ssid: str(w.ssid).trim(), password: w.security === 'nopass' ? '' : str(w.password),
    security: w.security, hidden: !!w.hidden, visible: w.visible !== false, qr_image: str(w.qrImage).trim(),
  }))
}
/** Contadores diarios desde `from` (YYYY-MM-DD). */
export async function loadCardStats(from) {
  return must(await supabase.from('digital_card_stats').select('day, event, source, count').gte('day', from))
}

// ── Pedidos ─────────────────────────────────────────────────────────
export async function createOrder(payload) {
  return must(await supabase.rpc('create_order', { p: payload }))
}

const optionText = (opts = []) => [...opts]
  .sort((a, b) => ['variant', 'choice', 'addon'].indexOf(a.kind) - ['variant', 'choice', 'addon'].indexOf(b.kind))
  .map((o) => (o.kind === 'addon' ? `+ ${o.name}` : o.name)).join(' · ')

const mapOrder = (o) => ({
  id: o.id, code: o.code, createdAt: o.created_at, status: o.status, mode: o.mode,
  items: (o.order_items ?? []).sort((a, b) => a.sort - b.sort).map((i) => ({
    name: i.product_name, units: i.units, option: optionText(i.order_item_options), qty: i.quantity, price: i.unit_price,
  })),
  subtotal: o.subtotal, fee: o.delivery_fee, total: o.total, toCoordinate: o.fee_to_coordinate,
  customer: { name: o.customer_name, phone: o.customer_phone, address: o.customer_address },
  payment: o.payment, notes: o.notes, memberId: o.member_id,
})

export async function listOrders() {
  const rows = must(await supabase.from('orders').select('*, order_items(*, order_item_options(*))').order('created_at', { ascending: false }).limit(300))
  return rows.map(mapOrder)
}
export const setOrderStatus = async (id, status) => must(await supabase.from('orders').update({ status }).eq('id', id))
export const deleteOrder = async (id) => must(await supabase.from('orders').delete().eq('id', id))

/** Avisa al panel cuando entra o cambia un pedido o una reserva. Devuelve la función para cortar la escucha. */
export function subscribe(table, onChange) {
  const channel = supabase.channel(`jk-${table}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table }, () => onChange())
    .subscribe()
  return () => { supabase.removeChannel(channel) }
}

// ── Reservas ────────────────────────────────────────────────────────
/** Ocupación (sin datos personales) en el formato del motor de reservas. */
export async function reservationBusy(from, to) {
  const rows = must(await supabase.rpc('reservation_busy', { p_from: from, p_to: to }))
  return rows.map((r) => ({ id: `${r.reserved_date}-${r.reserved_time}-${r.table_id}`, date: r.reserved_date, time: r.reserved_time, tableId: r.table_id, status: 'confirmada' }))
}

export async function createReservation({ date, time, tableId, party, name, phone, notes }) {
  return must(await supabase.rpc('create_reservation', { p: { date, time, table_id: tableId, party, name, phone, notes } }))
}
export const cancelReservation = async (id, token) => must(await supabase.rpc('cancel_reservation', { p_id: id, p_token: token }))

const mapReservation = (r) => ({
  id: r.id, code: r.code, date: r.reserved_date, time: hhmm(r.reserved_time), tableId: r.table_id, party: r.party,
  name: r.customer_name, phone: r.customer_phone, notes: r.notes, status: r.status, source: r.source, createdAt: r.created_at,
})
export async function listReservations() {
  const rows = must(await supabase.from('reservations').select('*').order('reserved_date').order('reserved_time').limit(1000))
  return rows.map(mapReservation)
}
const reservationRow = (r) => ({
  reserved_date: r.date, reserved_time: r.time, table_id: r.tableId, party: toInt(r.party),
  customer_name: str(r.name).trim(), customer_phone: str(r.phone).trim(), notes: str(r.notes).trim(),
})
export const updateReservation = async (id, fields) => must(await supabase.from('reservations').update(fields.status && Object.keys(fields).length === 1 ? fields : { ...reservationRow(fields), status: fields.status }).eq('id', id))
export const adminCreateReservation = async (r) => must(await supabase.from('reservations').insert({ ...reservationRow(r), status: r.status || 'confirmada', source: 'admin' }))
export const deleteReservation = async (id) => must(await supabase.from('reservations').delete().eq('id', id))

// ── Sesión del panel ────────────────────────────────────────────────
export const getSession = async () => (await supabase.auth.getSession()).data.session
export const onAuthChange = (fn) => supabase.auth.onAuthStateChange((event, session) => fn(event, session)).data.subscription
export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new DbError(/invalid/i.test(error.message) ? 'Email o contraseña incorrectos.' : /confirm/i.test(error.message) ? 'Confirmá tu email antes de ingresar.' : error.message)
}
export const signOut = () => supabase.auth.signOut()
export const checkAdmin = async () => !!must(await supabase.rpc('is_admin'))
export async function sendPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/admin` })
  if (error) throw new DbError(error.message)
}
export async function updatePassword(password) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new DbError(error.message)
}
