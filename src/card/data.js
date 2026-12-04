/**
 * Datos de la Digital Card con el menor tráfico posible:
 * - Sin el cliente completo de Supabase: dos llamadas REST puntuales (config y, si se abre, el Wi-Fi).
 * - Config en caché local: se muestra al instante y se refresca como mucho cada 10 minutos.
 * - Analíticas agrupadas: un solo envío por visita (al salir de la página o tras unos segundos).
 */
import { DEFAULT_WIFI, normalizeCard } from './config'

const URL_ = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const hasDb = !!(URL_ && KEY)
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }

const CACHE = 'joakina_card_cache'
const MAX_AGE = 10 * 60 * 1000

const read = (k, store = localStorage) => { try { return JSON.parse(store.getItem(k)) } catch { return null } }
const write = (k, v, store = localStorage) => { try { store.setItem(k, JSON.stringify(v)) } catch { /* sin almacenamiento */ } }

const shape = (row) => ({ card: normalizeCard(row?.digital_card), info: { whatsapp: row?.whatsapp ?? '', instagram: row?.instagram ?? '', name: row?.name ?? '' } })

/** Sin Supabase: usa los datos que el panel guardó en este navegador. */
function localData() {
  const d = read('joakina_data') ?? {}
  return shape({ digital_card: d.digitalCard, whatsapp: d.info?.whatsapp ?? '5491155281143', instagram: d.info?.instagram ?? 'joakinasushi' })
}

/** Lo que se puede mostrar ya (caché o valores por defecto) y si hace falta refrescar. */
export function initialData() {
  if (!hasDb) return { data: localData(), stale: false }
  const cached = read(CACHE)
  if (cached?.row) return { data: shape(cached.row), stale: Date.now() - (cached.at ?? 0) > MAX_AGE }
  return { data: null, stale: true }
}

let pending = null
/** Una sola consulta aunque se pida varias veces a la vez. */
export function fetchData() {
  pending ??= load().finally(() => { pending = null })
  return pending
}

async function load() {
  const res = await fetch(`${URL_}/rest/v1/restaurant_settings?id=eq.1&select=digital_card,whatsapp,instagram,name`, { headers })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const [row] = await res.json()
  write(CACHE, { at: Date.now(), row })
  return shape(row)
}

/** Datos del Wi-Fi: se piden sólo cuando el visitante abre el Wi-Fi (no se guardan en caché). */
export async function fetchWifi() {
  if (!hasDb) return { ...DEFAULT_WIFI, ...(read('joakina_data')?.digitalCardWifi ?? {}) }
  const res = await fetch(`${URL_}/rest/v1/rpc/digital_card_wifi`, { method: 'POST', headers, body: '{}' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const [row] = await res.json()
  if (!row) return null
  const { qr_image, ...rest } = row
  return { ...rest, qrImage: qr_image ?? '' }
}

// ── Analíticas ──────────────────────────────────────────────────────
const SOURCES = ['qr', 'nfc']
let source = 'directo'
let queue = {}
let timer = null
let enabled = true

export function initTracking({ preview }) {
  enabled = hasDb && !preview
  const src = new URLSearchParams(window.location.search).get('src')
  source = SOURCES.includes(src) ? src : 'directo'
  if (!enabled) return
  // Una visita por día y por pestaña (recargar no suma).
  const today = new Date().toDateString()
  if (read('joakina_card_visit', sessionStorage) !== today) { write('joakina_card_visit', today, sessionStorage); track('visit') }
  const onHide = () => { if (document.visibilityState === 'hidden') flush() }
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('pagehide', flush)
}

/** Suma un evento (sin datos personales ni del Wi-Fi). Se envía en lote. */
export function track(event) {
  if (!enabled) return
  queue[event] = (queue[event] ?? 0) + 1
  clearTimeout(timer)
  timer = setTimeout(flush, 8000)
}

export function flush() {
  clearTimeout(timer)
  if (!enabled || !Object.keys(queue).length) return
  const body = JSON.stringify({ p: { source, events: queue } })
  queue = {}
  // keepalive: el envío sigue aunque el visitante ya esté saliendo hacia WhatsApp, la carta, etc.
  fetch(`${URL_}/rest/v1/rpc/track_digital_card`, { method: 'POST', headers, body, keepalive: true }).catch(() => {})
}
