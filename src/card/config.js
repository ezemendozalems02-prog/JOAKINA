/**
 * Digital Card (NFC / QR) — configuración compartida por la tarjeta pública (/joaquina) y el panel.
 * Lo que se guarda en restaurant_settings.digital_card es público: nunca incluye la contraseña del Wi-Fi.
 */

export const CARD_PATH = '/joaquina'

export const ACTION_IDS = ['review', 'wifi', 'whatsapp', 'instagram', 'menu', 'reservas']

export const ICONS = {
  star: 'Estrella', wifi: 'Wi-Fi', whatsapp: 'WhatsApp', instagram: 'Instagram', menu: 'Carta',
  utensils: 'Cubiertos', calendar: 'Calendario', map: 'Ubicación', phone: 'Teléfono', gift: 'Regalo', heart: 'Corazón', globe: 'Web',
}

const DEFAULT_ACTIONS = [
  { id: 'review', enabled: true, icon: 'star', title: 'Dejar una reseña', text: 'Tu opinión nos ayuda a seguir creciendo', url: '' },
  { id: 'wifi', enabled: true, icon: 'wifi', title: 'Conectarse al Wi-Fi', text: 'Conectate a nuestra red y disfrutá tu experiencia' },
  { id: 'whatsapp', enabled: true, icon: 'whatsapp', title: 'WhatsApp', text: '¿Tenés alguna consulta? Hablemos', phone: '', message: 'Hola Joakina Sushi! Tengo una consulta.' },
  { id: 'instagram', enabled: true, icon: 'instagram', title: 'Instagram', text: 'Seguinos y descubrí nuestras novedades', url: '' },
  { id: 'menu', enabled: true, icon: 'menu', title: 'Ver carta', text: 'Descubrí nuestra propuesta gastronómica', url: '/menu' },
  { id: 'reservas', enabled: true, icon: 'calendar', title: 'Hacer una reserva', text: 'Reservá tu próxima experiencia', url: '/contacto' },
]

export const DEFAULT_CARD = {
  logo: '',
  heroImage: '/img/hero-900.webp',
  title: 'Una experiencia única',
  subtitle: 'Descubrí Joakina Sushi Art',
  description: 'Viví, compartí y disfrutá nuestra experiencia gastronómica.',
  wifiReady: false, // lo marca el panel cuando hay una red cargada (la tarjeta no ve la contraseña)
  actions: DEFAULT_ACTIONS,
}

export const DEFAULT_WIFI = { ssid: '', password: '', security: 'WPA', hidden: false, visible: true, qrImage: '' }

/** Completa una configuración guardada con los valores por defecto (y respeta el orden guardado). */
export function normalizeCard(saved) {
  const card = { ...DEFAULT_CARD, ...(saved && typeof saved === 'object' ? saved : {}) }
  const stored = Array.isArray(saved?.actions) ? saved.actions.filter((a) => ACTION_IDS.includes(a?.id)) : []
  const seen = new Set()
  const actions = []
  for (const a of stored) {
    if (seen.has(a.id)) continue
    seen.add(a.id)
    actions.push({ ...DEFAULT_ACTIONS.find((d) => d.id === a.id), ...a })
  }
  for (const d of DEFAULT_ACTIONS) if (!seen.has(d.id)) actions.push({ ...d })
  return { ...card, actions }
}

const digits = (v) => String(v ?? '').replace(/\D/g, '')

/** Usuario o URL de Instagram → URL del perfil. */
export function instagramHref(value) {
  const v = String(value ?? '').trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  return `https://instagram.com/${v.replace(/^@/, '').replace(/^(www\.)?instagram\.com\//i, '').replace(/\/+$/, '')}`
}

/**
 * Enlace de una acción. Devuelve '' si falta un dato: esa acción no se muestra (sin botones vacíos).
 * `info`: datos del local (whatsapp, instagram) como respaldo.
 */
export function actionHref(action, info = {}) {
  switch (action.id) {
    case 'review':
      return String(action.url ?? '').trim() || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Joakina Sushi, Ricardo Balbín 2670, El Palomar')}`
    case 'whatsapp': {
      const phone = digits(action.phone) || digits(info.whatsapp)
      if (!phone) return ''
      const msg = String(action.message ?? '').trim()
      return `https://wa.me/${phone}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`
    }
    case 'instagram':
      return instagramHref(action.url) || instagramHref(info.instagram)
    case 'menu':
    case 'reservas':
      return String(action.url ?? '').trim()
    default:
      return ''
  }
}

/** Acciones que se muestran en la tarjeta, en orden. */
export function visibleActions(card, info) {
  return card.actions
    .filter((a) => a.enabled !== false)
    .map((a) => ({ ...a, href: a.id === 'wifi' ? '' : actionHref(a, info) }))
    .filter((a) => (a.id === 'wifi' ? card.wifiReady : !!a.href))
}

/** Texto del QR de Wi-Fi (formato estándar que leen las cámaras de iPhone y Android). */
export function wifiQrText({ ssid, password, security = 'WPA', hidden = false }) {
  const esc = (v) => String(v ?? '').replace(/([\\;,:"])/g, '\\$1')
  const type = security === 'nopass' ? 'nopass' : security
  const pass = security === 'nopass' ? '' : `P:${esc(password)};`
  return `WIFI:T:${type};S:${esc(ssid)};${pass}${hidden ? 'H:true;' : ''};`
}

export const isExternal = (href) => /^(https?:)?\/\//i.test(href) || /^(mailto|tel):/i.test(href)
