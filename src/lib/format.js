export const formatPrice = (value) => `$${Number(value || 0).toLocaleString('es-AR')}`

export const whatsappUrl = (number, text) =>
  `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export const instagramUrl = (handle) => `https://instagram.com/${handle}`
/** Teléfono fijo argentino («11 7395-3800») → enlace para llamar. */
export const telHref = (phone) => { const d = String(phone ?? '').replace(/\D/g, ''); return d ? `tel:+${d.startsWith('54') ? d : `54${d.replace(/^0/, '')}`}` : '' }

export const splitList = (value) =>
  (Array.isArray(value) ? value : String(value || '').split(','))
    .map((entry) => entry.trim())
    .filter(Boolean)

/** Las fotos de /img/ tienen versiones de 480px (y 900px las anchas) para celulares. */
const WIDE = ['/img/hero.webp', '/img/reservas.webp']
export const imageSrcSet = (src) => {
  // Fotos de productos en Storage: se suben en dos tamaños (…-1200.webp y …-480.webp).
  if (src?.includes('/storage/v1/object/public/media/') && src.endsWith('-1200.webp')) {
    return `${src.replace(/-1200\.webp$/, '-480.webp')} 480w, ${src} 1200w`
  }
  if (!src?.startsWith('/img/')) return undefined
  const small = `${src.replace('.webp', '-480.webp')} 480w`
  if (WIDE.includes(src)) return `${small}, ${src.replace('.webp', '-900.webp')} 900w, ${src} 2000w`
  return `${small}, ${src} 1200w`
}
