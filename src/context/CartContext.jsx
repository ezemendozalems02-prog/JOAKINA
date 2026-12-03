/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useSite } from './SiteContext'
import { activeVariants, addonOptions, allProducts, basePrice } from '../lib/pricing'

const KEY = 'joakina_cart'
const CartContext = createContext(null)

function loadCart() {
  try { return (JSON.parse(localStorage.getItem(KEY)) || []).filter((l) => l && l.id && l.qty > 0) } catch { return [] }
}

const lineKey = ({ id, variantId = '', choice = '', addons = [] }) =>
  [id, variantId, choice, addons.map((a) => `${a.id}|${a.choice ?? ''}`).sort().join(',')].join('::')

export function CartProvider({ children }) {
  const { data } = useSite()
  const [lines, setLines] = useState(loadCart)
  const [open, setOpen] = useState(false)
  const [chosenMode, setMode] = useState('retiro')
  const [lastAdded, setLastAdded] = useState(null)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(lines)) } catch { /* almacenamiento no disponible */ }
  }, [lines])

  // Modalidades que el local tiene activadas en el panel. Si la elegida se desactiva, pasa a la otra.
  const service = data.service
  const allowed = ['retiro', 'delivery'].filter((key) => service[key]?.enabled)
  const mode = allowed.includes(chosenMode) ? chosenMode : (allowed[0] ?? chosenMode)

  // Precio, nombre, opciones y foto salen siempre de la carta vigente, no del carrito guardado.
  // Una línea cuyo producto, variante o adicional ya no existe se descarta.
  const items = useMemo(() => {
    const products = allProducts(data.menu)
    return lines.flatMap((line) => {
      const product = products.find((p) => (p.id === line.id || p.slug === line.id) && p.visible !== false && p.available !== false && p.showDelivery !== false)
      if (!product) return []
      const variants = activeVariants(product)
      const variant = variants.find((v) => v.id === line.variantId || v.slug === line.variantId) ?? (variants.length ? null : undefined)
      if (variant === null) return []
      const choices = product.choices ?? []
      const choice = choices.length ? (choices.includes(line.choice) ? line.choice : null) : ''
      if (choice === null) return []
      const category = data.menu[product.categoryKey]
      const options = addonOptions(product, category, products)
      const addons = (line.addons ?? []).map((a) => options.find((o) => (o.id === a.id || products.find((p) => p.slug === a.id)?.id === o.id) && o.choice === (a.choice ?? '')))
      if (addons.some((a) => !a)) return []
      const base = basePrice(product, variant?.id, data.promos)
      if (base <= 0) return [] // sin precio cargado: no se puede pedir
      const unit = base + addons.reduce((sum, a) => sum + a.price, 0)
      const option = [variant?.name, choice, ...addons.map((a) => `+ ${a.name}`)].filter(Boolean).join(' · ')
      return [{
        key: line.key, qty: line.qty, productId: product.id, variantId: variant?.id ?? null, choice: choice || null,
        addons: addons.map((a) => ({ id: a.id, choice: a.choice || null, name: a.name, price: a.price })),
        name: product.name, units: product.units, image: product.image, option, price: unit,
      }]
    })
  }, [lines, data.menu, data.promos])

  /** Agrega una unidad. `opts`: { variantId, choice, addons: [{ id, choice }] }. */
  const add = useCallback((product, opts = {}) => {
    const line = { id: product.id, variantId: opts.variantId ?? '', choice: opts.choice ?? '', addons: opts.addons ?? [] }
    const key = lineKey(line)
    setLines((prev) => (prev.some((l) => l.key === key)
      ? prev.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l))
      : [...prev, { ...line, key, qty: 1 }]))
    setLastAdded({ name: product.name, option: opts.label ?? '', at: Date.now() })
  }, [])

  const setQty = useCallback((key, delta) => {
    setLines((prev) => prev
      .map((l) => (l.key === key ? { ...l, qty: Math.min(50, l.qty + delta) } : l))
      .filter((l) => l.qty > 0))
  }, [])

  const remove = useCallback((key) => setLines((prev) => prev.filter((l) => l.key !== key)), [])
  const clear = useCallback(() => setLines([]), [])

  useEffect(() => {
    if (!lastAdded) return undefined
    const timer = setTimeout(() => setLastAdded(null), 2200)
    return () => clearTimeout(timer)
  }, [lastAdded])

  const count = items.reduce((sum, i) => sum + i.qty, 0)
  const subtotal = items.reduce((sum, i) => sum + i.qty * i.price, 0)

  const value = { items, count, subtotal, add, setQty, remove, clear, open, setOpen, mode, setMode, allowed, service, lastAdded }
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => useContext(CartContext)
