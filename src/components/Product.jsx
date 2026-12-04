import { useMemo, useState } from 'react'
import { Check, ChevronDown, Plus } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import Photo from './Photo'
import { useCart } from '../context/CartContext'
import { useSite } from '../context/SiteContext'
import { formatPrice, whatsappUrl } from '../lib/format'
import { activeVariants, addonOptions, allProducts, basePrice, promoPriceFor, toInt } from '../lib/pricing'

/** Estado de compra de un producto: variante, elección y adicionales elegidos, y su precio. */
function useAddToCart(product) {
  const { add } = useCart()
  const { data } = useSite()
  const variants = activeVariants(product)
  // Arranca en la primera opción con precio (ej. la dupla, si las 6 unidades todavía no tienen precio).
  const [variantId, setVariantId] = useState((variants.find((v) => toInt(v.price) > 0) ?? variants[0])?.id ?? '')
  const [choice, setChoice] = useState(product.choices?.[0] ?? '')
  const [picked, setPicked] = useState([])
  const [added, setAdded] = useState(false)

  const addons = useMemo(() => {
    const products = allProducts(data.menu)
    const self = products.find((p) => p.id === product.id)
    return self ? addonOptions(self, data.menu[self.categoryKey], products) : []
  }, [data.menu, product.id])

  const currentVariant = variants.find((v) => v.id === variantId) ?? variants[0]
  const promo = promoPriceFor(product.id, data.promos)
  const regular = toInt(currentVariant ? currentVariant.price : product.price)
  const chosenAddons = addons.filter((a) => picked.includes(a.key))
  const price = basePrice(product, currentVariant?.id, data.promos) + chosenAddons.reduce((s, a) => s + a.price, 0)
  const soldOut = product.available === false
  // Sin precio cargado: se muestra «Consultar precio» y no se puede agregar al pedido.
  const noPrice = basePrice(product, currentVariant?.id, data.promos) <= 0
  // Plato sólo de la carta del local: se ve, pero no se pide online.
  const localOnly = product.showDelivery === false
  const consultUrl = whatsappUrl(data.info.whatsapp, `Hola Joakina Sushi! Quería consultar el precio de ${product.name}.`)

  const togglePick = (key) => setPicked((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]))
  const submit = () => {
    if (soldOut || noPrice || localOnly) return
    const label = [currentVariant?.name, choice, ...chosenAddons.map((a) => `+ ${a.name}`)].filter(Boolean).join(' · ')
    add(product, { variantId: currentVariant?.id ?? '', choice, addons: chosenAddons.map((a) => ({ id: a.id, choice: a.choice })), label })
    setAdded(true)
    setPicked([])
    setTimeout(() => setAdded(false), 1100)
  }
  return { variants, variantId: currentVariant?.id, setVariantId, choice, setChoice, addons, picked, togglePick, price, regular, promo, soldOut, noPrice, localOnly, consultUrl, added, submit }
}

function Chips({ label, options, value, onChange }) {
  if (!options.length) return null
  return (
    <div className="options" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
          className={value === o.value ? 'is-on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Options({ product, state, viewOnly = false }) {
  const prices = new Set(state.variants.map((v) => toInt(v.price)))
  const variantOpts = state.variants.map((v) => ({ value: v.id, label: prices.size > 1 ? `${v.name} · ${toInt(v.price) > 0 ? formatPrice(v.price) : 'Consultar'}` : v.name }))
  const choiceOpts = (product.choices ?? []).map((c) => ({ value: c, label: c }))
  return (
    <>
      <Chips label={`Opción de ${product.name}`} options={variantOpts} value={state.variantId} onChange={state.setVariantId} />
      <Chips label={`Elegí para ${product.name}`} options={choiceOpts} value={state.choice} onChange={state.setChoice} />
      {!viewOnly && <Addons product={product} state={state} />}
    </>
  )
}

function Addons({ product, state }) {
  const [open, setOpen] = useState(false)
  if (!state.addons.length || state.soldOut || state.noPrice || state.localOnly) return null
  const count = state.picked.length
  return (
    <div className={`addons ${open ? 'is-open' : ''}`}>
      <button type="button" className="addons__toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>Adicionales{count ? ` · ${count}` : ''}</span><ChevronDown size={14} strokeWidth={1.5} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
            {state.addons.map((a) => (
              <li key={a.key}>
                <label>
                  <input type="checkbox" checked={state.picked.includes(a.key)} onChange={() => state.togglePick(a.key)} aria-label={`Sumar ${a.name} a ${product.name}`} />
                  <span>{a.name}</span><b>+{formatPrice(a.price)}</b>
                </label>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

function Price({ state, lg }) {
  if (state.noPrice) return <span className="price price--ask">Consultar precio</span>
  return (
    <span className={`price ${lg ? 'price--lg' : ''}`}>
      {state.promo !== null && state.promo < state.regular && <s className="price__old">{formatPrice(state.regular)}</s>}
      {formatPrice(state.price)}
    </span>
  )
}

function AddButton({ state, name }) {
  if (state.noPrice) return <a className="add add--ask" href={state.consultUrl} target="_blank" rel="noopener noreferrer" aria-label={`Consultar precio de ${name} por WhatsApp`}>Consultar</a>
  if (state.localOnly) return <span className="add is-soldout" aria-label={`${name}: disponible sólo en el local`}>Sólo en el local</span>
  if (state.soldOut) return <span className="add is-soldout" aria-label={`${name}: sin stock por hoy`}>Sin stock hoy</span>
  return (
    <button className={`add ${state.added ? 'is-added' : ''}`} onClick={state.submit} aria-label={`Agregar ${name} al pedido`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={state.added ? 'ok' : 'add'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
          {state.added ? <Check size={15} strokeWidth={1.6} /> : <Plus size={15} strokeWidth={1.6} />}
          {state.added ? 'Agregado' : 'Agregar'}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}

/** Tarjeta vertical: destacados de la home. */
export function ProductCard({ product, category }) {
  const state = useAddToCart(product)
  return (
    <article className="pcard">
      <div className="pcard__media">
        <Photo src={product.image} alt={product.name} label={product.name} sizes="(max-width: 700px) 78vw, 30vw" />
        <span className="tag">{state.promo !== null ? 'Promo' : category}</span>
      </div>
      <div className="pcard__body">
        <h3>{product.name}</h3>
        {product.units && <p className="units">{product.units}</p>}
        <p className="desc">{product.description}</p>
        <Options product={product} state={state} />
        <div className="pcard__foot">
          <Price state={state} />
          <AddButton state={state} name={product.name} />
        </div>
      </div>
    </article>
  )
}

/** Fila horizontal: carta y pedido online, pensada para recorrer con el pulgar. */
/** `viewOnly`: Carta Salón, sólo para ver (sin agregar al pedido ni adicionales). */
export function ProductRow({ product, category, viewOnly = false }) {
  const state = useAddToCart(product)
  return (
    <article className={`prow ${state.soldOut ? 'is-soldout' : ''} ${product.image ? '' : 'prow--text'}`}>
      {/* Sin foto (bebidas, vinos, adicionales): fila de texto, sin recuadro vacío. */}
      {product.image && <Photo className="prow__media" src={product.image} alt={product.name} label={product.name} sizes="(max-width: 700px) 112px, 180px" />}
      <div className="prow__body">
        <div className="prow__head">
          <h3>{product.name}</h3>
          <Price state={state} />
        </div>
        {(product.units || category) && <p className="units">{[category, product.units].filter(Boolean).join(' · ')}</p>}
        {product.description && <p className="desc">{product.description}</p>}
        <Options product={product} state={state} viewOnly={viewOnly} />
        {!viewOnly && <AddButton state={state} name={product.name} />}
      </div>
    </article>
  )
}

/** Pieza grande: combinados, con la bandeja como protagonista. */
export function ComboFeature({ product, index, viewOnly = false }) {
  const state = useAddToCart(product)
  return (
    <article className={`combo ${index % 2 ? 'combo--flip' : ''}`}>
      <div className="combo__media">
        <Photo src={product.image} alt={`Combinado ${product.name}, ${product.units}`} label={product.name} sizes="(max-width: 800px) 100vw, 58vw" />
      </div>
      <div className="combo__body">
        <span className="combo__num">{String(index + 1).padStart(2, '0')}</span>
        <h3>{product.name}</h3>
        <p className="units">{product.units}</p>
        <p className="desc">{product.description}</p>
        <Options product={product} state={state} viewOnly={viewOnly} />
        <div className="combo__foot">
          <Price state={state} lg />
          {!viewOnly && <AddButton state={state} name={`combinado ${product.name} ${product.units}`.trim()} />}
        </div>
      </div>
    </article>
  )
}
