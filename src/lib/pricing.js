/**
 * Reglas de precio compartidas por la carta, el carrito y el panel.
 * El servidor (create_order) aplica exactamente las mismas: precio de la variante
 * (o del producto), reemplazado por el precio promocional vigente, más los adicionales.
 */
import { toISO } from './reservations'

export const toInt = (v) => {
  const n = Number(String(v ?? '').replace(/[^\d]/g, ''))
  return Number.isFinite(n) ? n : 0
}

export function isPromoLive(promo, today = toISO(new Date())) {
  if (promo.visible === false) return false
  if (promo.startsOn && promo.startsOn > today) return false
  if (promo.endsOn && promo.endsOn < today) return false
  return true
}

/** Precio promocional vigente para un producto, o null. */
export function promoPriceFor(productId, promos = []) {
  const prices = promos
    .filter((p) => p.productId === productId && String(p.promoPrice ?? '').trim() !== '' && isPromoLive(p))
    .map((p) => toInt(p.promoPrice))
  return prices.length ? Math.min(...prices) : null
}

export const activeVariants = (product) => (product.variants ?? []).filter((v) => v.active !== false)

/** Precio base de una unidad (sin adicionales). */
export function basePrice(product, variantId, promos) {
  const promo = promoPriceFor(product.id, promos)
  if (promo !== null) return promo
  const variant = activeVariants(product).find((v) => v.id === variantId)
  return toInt(variant ? variant.price : product.price)
}

/** Lista de adicionales que se pueden sumar a un producto: [{ key, id, choice, name, price }]. */
export function addonOptions(product, category, products) {
  const ids = product.addons?.length ? product.addons : (category?.addons ?? [])
  return ids.flatMap((id) => {
    const addon = products.find((p) => p.id === id || p.slug === id)
    if (!addon || addon.visible === false || addon.available === false || addon.showDelivery === false) return []
    const price = toInt(addon.price)
    if (addon.choices?.length) {
      return addon.choices.map((choice) => ({ key: `${addon.id}|${choice}`, id: addon.id, choice, name: `${addon.name} ${choice}`, price }))
    }
    return [{ key: `${addon.id}|`, id: addon.id, choice: '', name: addon.name, price }]
  })
}

/** Todos los productos de la carta con su categoría. */
export const allProducts = (menu) => Object.entries(menu).flatMap(([key, c]) => c.items.map((p) => ({ ...p, categoryKey: key })))
