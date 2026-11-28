/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { DEFAULT_DATA, CATALOG_VERSION } from '../data/siteData'
import { hasDb } from '../lib/supabase'
import * as db from '../lib/db'

export { DEFAULT_DATA }

const SiteContext = createContext(null)
// Modo local: los cambios del panel quedan en este navegador.
const KEY = 'joakina_data'
// Modo Supabase: última carta descargada, para pintar al instante en la próxima visita.
const CACHE = 'joakina_db_cache'

function readJson(key) {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : null } catch { return null }
}
function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* almacenamiento no disponible */ }
}

function deepMerge(base, over) {
  const r = { ...base }
  for (const k of Object.keys(over)) {
    if (over[k] !== null && typeof over[k] === 'object' && !Array.isArray(over[k])) {
      r[k] = deepMerge(base[k] || {}, over[k])
    } else {
      r[k] = over[k]
    }
  }
  return r
}

/** Datos locales guardados. Una carta de una versión anterior se descarta (cambió la estructura). */
function loadLocal() {
  const saved = readJson(KEY)
  if (!saved) return DEFAULT_DATA
  if (saved.catalogVersion !== CATALOG_VERSION) {
    delete saved.menu
    // Promos del formato anterior { label, price } → { title, promoPrice }.
    saved.promos = (saved.promos ?? []).map((p) => (p.title !== undefined ? p : { id: p.id, title: p.label ?? '', description: '', productId: '', promoPrice: p.price ?? '', image: '', startsOn: '', endsOn: '', visible: p.visible !== false }))
    saved.catalogVersion = CATALOG_VERSION
  }
  return deepMerge(DEFAULT_DATA, saved)
}

const DAY = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const ORDER = [1, 2, 3, 4, 5, 6, 0]

/** Agrupa los días con el mismo horario: "Martes a Domingo · 09:00 — 00:00", "Lunes · Cerrado". */
export function hoursText(businessHours = []) {
  const byDay = Object.fromEntries(businessHours.map((h) => [h.weekday, h]))
  const label = (h) => (!h || h.closed ? 'Cerrado' : `${h.opens} — ${h.closes}`)
  const groups = []
  for (const d of ORDER) {
    const time = label(byDay[d])
    const last = groups[groups.length - 1]
    if (last && last.time === time) last.days.push(d)
    else groups.push({ time, days: [d] })
  }
  return groups
    .sort((a, b) => (a.time === 'Cerrado') - (b.time === 'Cerrado'))
    .map((g) => ({
      day: g.days.length === 1 ? DAY[g.days[0]] : g.days.length === 2 ? `${DAY[g.days[0]]} y ${DAY[g.days[1]]}` : `${DAY[g.days[0]]} a ${DAY[g.days[g.days.length - 1]]}`,
      time: g.time,
    }))
}

export function SiteProvider({ children }) {
  const [raw, setRaw] = useState(() => (hasDb ? deepMerge(DEFAULT_DATA, readJson(CACHE) ?? {}) : loadLocal()))
  const [status, setStatus] = useState(hasDb ? 'loading' : 'local') // loading | ready | error | local
  const [toastVisible, setToastVisible] = useState(false)
  const toastTimer = useRef(null)

  const reload = useCallback(async () => {
    if (!hasDb) return
    try {
      const fresh = await db.loadSite()
      const next = { ...DEFAULT_DATA, ...fresh, info: { ...DEFAULT_DATA.info, ...fresh.info }, images: { ...DEFAULT_DATA.images, ...fresh.images } }
      setRaw(next)
      writeJson(CACHE, fresh)
      setStatus('ready')
    } catch {
      setStatus((s) => (s === 'ready' ? s : 'error'))
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(reload, 0)
    return () => clearTimeout(timer)
  }, [reload])

  // El horario visible sale siempre del horario por día.
  const data = useMemo(() => ({ ...raw, info: { ...raw.info, hours: hoursText(raw.businessHours) } }), [raw])

  const flash = useCallback(() => {
    setToastVisible(true)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastVisible(false), 2400)
  }, [])

  /**
   * Guarda una parte del sitio. En modo Supabase escribe en la base y vuelve a leer;
   * si falla, lanza el error para que el panel lo muestre. En modo local guarda en el navegador.
   */
  const save = useCallback(async (part, value, writer) => {
    if (hasDb) {
      await writer(raw[part], value)
      await reload()
    } else {
      const next = { ...raw, [part]: value }
      try { localStorage.setItem(KEY, JSON.stringify(next)) } catch {
        throw new Error('No hay más espacio en este navegador. Con Supabase conectado las fotos se guardan en la nube.')
      }
      setRaw(next)
    }
    flash()
  }, [raw, reload, flash])

  const actions = useMemo(() => ({
    updateInfo:     (info)    => save('info', info, (_, v) => db.saveInfo(v)),
    updateHours:    (hours)   => save('businessHours', hours, (_, v) => db.saveHours(v)),
    updateImages:   (images)  => save('images', images, (_, v) => db.saveImages(v)),
    updateMenu:     (menu)    => save('menu', menu, db.saveMenu),
    updateGallery:  (gallery) => save('gallery', gallery, (_, v) => db.saveGallery(v)),
    updatePromos:   (promos)  => save('promos', promos, db.savePromos),
    updateBanners:  (banners) => save('banners', banners, db.saveBanners),
    updateService:  (service) => save('service', service, (_, v) => db.saveService(v)),
    updateDigitalCard: (card) => save('digitalCard', card, (_, v) => db.saveDigitalCard(v)),
    // Sólo modo local: con Supabase el Wi-Fi se guarda aparte, en una tabla protegida.
    updateLocalCardWifi: (wifi) => save('digitalCardWifi', wifi, async () => {}),
    resetAll: () => {
      if (hasDb) return
      try { localStorage.removeItem(KEY) } catch { /* almacenamiento no disponible */ }
      setRaw(DEFAULT_DATA)
    },
  }), [save])

  return (
    <SiteContext.Provider value={{ data, ...actions, reload, status, dbMode: hasDb, toastVisible }}>
      {children}
    </SiteContext.Provider>
  )
}

export function useSite() {
  return useContext(SiteContext)
}
