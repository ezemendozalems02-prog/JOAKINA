import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Save, Search, Trash2 } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { formatPrice, splitList } from '../lib/format'
import { allProducts } from '../lib/pricing'
import { BADGE_OPTS, Btn, C, Card, Divider, ImgInput, Inp, SaveError, SectionHeader, Sel, Toggle, Txt, UploadButton, base, clone, f, tmpId, useSaver } from './adminUi'

const label = { fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.muted }
const small = { ...base, fontSize: 12, padding: '8px 10px' }
const focus = { onFocus: (e) => { e.target.style.borderColor = C.gold }, onBlur: (e) => { e.target.style.borderColor = C.border } }

/**
 * Estado editable sincronizado con los datos guardados: si los datos cambian (por ejemplo,
 * después de guardar y recargar desde la base) y no hay cambios sin guardar, se toman los nuevos.
 */
function useDraft(source) {
  const [base0, setBase] = useState(source)
  const [draft, setDraft] = useState(() => clone(source))
  const [resync, setResync] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(base0)
  if (source !== base0 && (!dirty || resync)) {
    setBase(source)
    setDraft(clone(source))
    setResync(false)
  }
  return { draft, setDraft, dirty, markSaved: () => setResync(true), discard: () => setDraft(clone(base0)) }
}

function SaveBar({ dirty, saving, onSave, onDiscard, text }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
      {dirty && <span style={{ fontFamily: f.sans, fontSize: 12, color: C.gold }}>Cambios sin guardar</span>}
      {dirty && <Btn variant="ghost" onClick={onDiscard} disabled={saving}>Descartar</Btn>}
      <Btn onClick={onSave} disabled={saving}><Save size={14} style={{ verticalAlign: -2, marginRight: 8 }} />{saving ? 'Guardando…' : text}</Btn>
    </div>
  )
}

const move = (list, i, d) => {
  const j = i + d
  if (j < 0 || j >= list.length) return list
  const next = [...list]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

// ── CARTA ──────────────────────────────────────────────────────────
const EMPTY_ITEM = { name: '', description: '', price: '', units: '', image: '', badge: '', choices: [], variants: [], visible: true, available: true, featured: false, showMenu: true, showDelivery: true }

function VariantsEditor({ variants, onChange }) {
  const set = (i, field, value) => onChange(variants.map((v, j) => (j === i ? { ...v, [field]: value } : v)))
  return (
    <div style={{ marginTop: 14 }}>
      <p style={{ ...label, marginBottom: 8 }}>Variantes con precio propio</p>
      {variants.length === 0 && <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, marginBottom: 8 }}>Sin variantes. Agregá una si el cliente tiene que elegir (ej. Pollo, Lomo…).</p>}
      {variants.map((v, i) => (
        <div key={v.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 110px auto auto', gap: 8, marginBottom: 6, alignItems: 'center' }}>
          <input value={v.name} onChange={(e) => set(i, 'name', e.target.value)} placeholder="Nombre (ej. Pollo)" aria-label="Nombre de la variante" style={small} {...focus} />
          <input value={v.price} onChange={(e) => set(i, 'price', e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder="Precio" aria-label={`Precio de ${v.name || 'la variante'}`} style={{ ...small, color: C.gold, textAlign: 'center' }} {...focus} />
          <Toggle on={v.active !== false} onClick={() => set(i, 'active', v.active === false)} labels={['● Activa', '○ Pausada']} />
          <button type="button" onClick={() => onChange(variants.filter((_, j) => j !== i))} aria-label={`Quitar variante ${v.name}`} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: 6 }}><Trash2 size={15} /></button>
        </div>
      ))}
      <Btn small variant="dashed" onClick={() => onChange([...variants, { id: tmpId('v'), name: '', price: variants[0]?.price ?? '', active: true }])}>+ Agregar variante</Btn>
    </div>
  )
}

const CHANNELS = {
  menu: { field: 'showMenu', title: 'Carta Salón', short: 'la Carta Salón', page: '/menu', other: 'Pedido delivery o take away' },
  delivery: { field: 'showDelivery', title: 'Pedido delivery o take away', short: 'delivery', page: '/takeaway', other: 'Carta Salón' },
}

/** Interruptor «aparece en …» de cada plato. */
function ChannelChip({ on, onClick, label }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} title={on ? `Aparece en ${label}. Tocá para quitarlo.` : `No aparece en ${label}. Tocá para sumarlo.`}
      style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '8px 10px', cursor: 'pointer', whiteSpace: 'nowrap', border: `1px solid ${on ? C.gold : C.border}`, background: on ? 'rgba(198,166,107,0.14)' : 'transparent', color: on ? C.gold : C.muted }}>
      {on ? '✓ ' : '+ '}{label}
    </button>
  )
}

function ProductEditor({ item, categories, catKey, onChange, onMove, onDelete, onReorder }) {
  const [open, setOpen] = useState(false)
  const set = (field, value) => onChange({ ...item, [field]: value })
  const visible = item.visible !== false
  return (
    <div data-product={item.name} style={{ background: visible ? C.card : 'rgba(17,17,16,0.5)', border: `1px solid ${visible ? C.border : 'rgba(255,255,255,0.04)'}`, borderLeft: `3px solid ${visible ? C.gold : 'rgba(255,255,255,0.06)'}`, padding: '14px 16px', opacity: visible ? 1 : 0.55 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '48px minmax(0,1fr) 104px', gap: 10, alignItems: 'center' }}>
        <div style={{ width: 48, height: 48, background: '#0d0d0d', border: `1px solid ${C.border}`, overflow: 'hidden', display: 'grid', placeItems: 'center', color: C.gold, fontFamily: f.serif, fontSize: 18 }}>
          {item.image ? <img src={item.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (item.name || '?').charAt(0)}
        </div>
        <input value={item.name} onChange={(e) => set('name', e.target.value)} aria-label="Nombre del producto" style={{ ...base, fontFamily: f.serif, fontSize: 17, padding: '9px 12px' }} {...focus} />
        <input value={item.price} onChange={(e) => set('price', e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" aria-label={`Precio de ${item.name}`} placeholder="Precio" style={{ ...base, fontFamily: f.serif, fontSize: 16, color: C.gold, textAlign: 'center', padding: '9px 8px' }} {...focus} />
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10, alignItems: 'center' }}>
        <Toggle on={visible} onClick={() => set('visible', !visible)} labels={['● Visible', '○ Oculto']} title="Mostrar u ocultar en la carta" />
        <Toggle on={item.available !== false} onClick={() => set('available', item.available === false)} labels={['● Con stock', '○ Sin stock hoy']} title="Si no hay stock se ve en la carta pero no se puede pedir" />
        <span role="group" aria-label={`Dónde aparece ${item.name}`} style={{ display: 'inline-flex', gap: 2, alignItems: 'center' }}>
          <ChannelChip on={item.showMenu !== false} onClick={() => set('showMenu', item.showMenu === false)} label="Salón" />
          <ChannelChip on={item.showDelivery !== false} onClick={() => set('showDelivery', item.showDelivery === false)} label="Delivery" />
        </span>
        <label style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontFamily: f.sans, fontSize: 12, color: C.subtle, cursor: 'pointer', padding: '0 6px' }}>
          <input type="checkbox" checked={!!item.featured} onChange={(e) => set('featured', e.target.checked)} style={{ accentColor: C.gold }} /> Destacado
        </label>
        {item.showMenu === false && item.showDelivery === false && <span style={{ fontFamily: f.sans, fontSize: 11, color: '#facc15' }}>No aparece en ninguna carta</span>}
        {!Number(item.price) && !item.variants?.length && <span style={{ fontFamily: f.sans, fontSize: 11, color: '#facc15' }}>Sin precio: la web muestra «Consultar precio»</span>}
        {item.variants?.length > 0 && <span style={{ fontFamily: f.sans, fontSize: 11, color: C.muted }}>{item.variants.length} variantes</span>}
        <span style={{ flex: 1 }} />
        <button type="button" onClick={() => onReorder(-1)} aria-label="Subir" style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: 6 }}><ArrowUp size={15} /></button>
        <button type="button" onClick={() => onReorder(1)} aria-label="Bajar" style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: 6 }}><ArrowDown size={15} /></button>
        <Btn small variant="ghost" onClick={() => setOpen((o) => !o)}>{open ? 'Cerrar' : 'Editar'} <ChevronDown size={12} style={{ verticalAlign: -2, transform: open ? 'rotate(180deg)' : 'none' }} /></Btn>
      </div>
      {open && (
        <div style={{ marginTop: 14, borderTop: `1px solid ${C.border}`, paddingTop: 14 }}>
          <Txt label="Descripción" value={item.description} onChange={(e) => set('description', e.target.value)} rows={2} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
            <Inp label="Unidades" value={item.units || ''} onChange={(e) => set('units', e.target.value)} placeholder="Ej: 6 unidades" />
            <Sel label="Badge" value={item.badge || ''} onChange={(e) => set('badge', e.target.value)} options={BADGE_OPTS} />
            <Sel label="Categoría" value={catKey} onChange={(e) => onMove(e.target.value)} options={categories.map(([k, c]) => ({ value: k, label: c.label }))} />
          </div>
          <Inp label="Elecciones sin cambio de precio (separadas por coma)" value={(item.choices || []).join(', ')} onChange={(e) => set('choices', splitList(e.target.value))} placeholder="Ej: Carne, Vegetales" hint="El cliente elige una. Dejalo vacío si no hay elección." />
          <p style={{ ...label, marginBottom: 7 }}>Foto</p>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 6 }}>
            <input value={item.image || ''} onChange={(e) => set('image', e.target.value)} placeholder="URL de la foto (vacío = imagen de reemplazo)" aria-label="Foto" style={{ ...small, fontFamily: 'monospace' }} {...focus} />
            <UploadButton folder="productos" onUploaded={(url) => set('image', url)} />
            {item.image && <Btn small variant="ghost" onClick={() => set('image', '')}>Quitar</Btn>}
          </div>
          <VariantsEditor variants={item.variants ?? []} onChange={(variants) => set('variants', variants)} />
          <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
            <Btn small variant="danger" onClick={() => { if (confirm(`¿Eliminar ${item.name}? Los pedidos anteriores conservan su copia.`)) onDelete() }}>Eliminar producto</Btn>
          </div>
        </div>
      )}
    </div>
  )
}

export function MenuEditor({ channel = 'menu' }) {
  const ch = CHANNELS[channel]
  const { data, updateMenu, dbMode } = useSite()
  const [scope, setScope] = useState('here') // here = en esta carta · out = no están · all = todos
  const { draft: menu, setDraft: setMenu, dirty, markSaved, discard } = useDraft(data.menu)
  const saver = useSaver()
  const keys = Object.keys(menu)
  const [cat, setCat] = useState(keys[0])
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const newBlank = () => ({ ...EMPTY_ITEM, showMenu: channel === 'menu', showDelivery: channel === 'delivery' })
  const [newItem, setNewItem] = useState(newBlank)
  const categories = Object.entries(menu)
  const current = menu[cat] ?? menu[keys[0]]
  const addonPool = menu.adicionales?.items ?? []

  const patchCat = (fn) => setMenu((m) => { const n = clone(m); fn(n[cat]); return n })
  const setItem = (idx, item) => patchCat((c) => { c.items[idx] = item })
  const moveTo = (idx, target) => setMenu((m) => {
    const n = clone(m)
    const [item] = n[cat].items.splice(idx, 1)
    n[target].items.push(item)
    return n
  })
  const toggleAddon = (id) => patchCat((c) => { c.addons = (c.addons ?? []).includes(id) ? c.addons.filter((a) => a !== id) : [...(c.addons ?? []), id] })
  const add = () => {
    if (!newItem.name.trim() || !newItem.price) return
    patchCat((c) => { c.items.push({ ...newItem, id: tmpId('n') }) })
    setNewItem(newBlank()); setAdding(false)
  }
  const save = async () => { if (await saver.run(() => updateMenu(menu))) markSaved() }

  const q = query.trim().toLowerCase()
  const inHere = (item) => item[ch.field] !== false
  const rows = current.items.map((item, idx) => ({ item, idx }))
    .filter(({ item }) => scope === 'all' || (scope === 'here') === inHere(item))
    .filter(({ item }) => !q || item.name.toLowerCase().includes(q))
  const everything = allProducts(menu)
  const total = everything.filter(inHere).length
  const outCount = current.items.filter((i) => !inHere(i)).length

  return (
    <div>
      <SectionHeader eyebrow="Contenido" title={ch.title}
        subtitle={`${total} de ${everything.length} platos aparecen en ${ch.short} (${ch.page}). Con los botones «Salón» y «Delivery» de cada plato elegís dónde se muestra: en una, en la otra o en las dos. Precio, foto y stock son los mismos en ambas. ${dbMode ? 'Al guardar, los cambios se ven en la web al instante.' : 'Modo local: los cambios quedan en este navegador.'}`}
        action={<SaveBar dirty={dirty} saving={saver.saving} onSave={save} onDiscard={discard} text="Guardar" />} />
      <SaveError error={saver.error} />

      <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, marginBottom: 20, overflowX: 'auto' }}>
        {categories.map(([k, c]) => (
          <button key={k} onClick={() => setCat(k)} style={{ fontFamily: f.sans, fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: cat === k ? C.gold : C.muted, background: 'none', border: 'none', borderBottom: cat === k ? `2px solid ${C.gold}` : '2px solid transparent', padding: '13px 16px', cursor: 'pointer', whiteSpace: 'nowrap', marginBottom: -1 }}>
            {c.label} <span style={{ color: C.muted, fontWeight: 400 }}>({c.items.filter(inHere).length})</span>
          </button>
        ))}
      </div>

      <Card style={{ padding: '18px 20px', marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          <Inp label="Nombre de la categoría" value={current.label} onChange={(e) => patchCat((c) => { c.label = e.target.value })} />
          <Inp label="Texto de introducción (opcional)" value={current.intro ?? ''} onChange={(e) => patchCat((c) => { c.intro = e.target.value })} />
        </div>
        {cat !== 'adicionales' && addonPool.length > 0 && (
          <>
            <p style={{ ...label, marginBottom: 8 }}>Adicionales que se ofrecen en esta categoría</p>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              {addonPool.map((a) => (
                <label key={a.id} style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontFamily: f.sans, fontSize: 13, color: C.cream, cursor: 'pointer' }}>
                  <input type="checkbox" checked={(current.addons ?? []).includes(a.id)} onChange={() => toggleAddon(a.id)} style={{ accentColor: C.gold }} />
                  {a.name} <span style={{ color: C.muted }}>{formatPrice(a.price)}</span>
                </label>
              ))}
            </div>
          </>
        )}
      </Card>

      <div role="radiogroup" aria-label="Qué platos mostrar" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {[['here', `En ${ch.short}`, current.items.length - outCount], ['out', `No están en ${ch.short}`, outCount], ['all', 'Todos', current.items.length]].map(([k, l, n]) => (
          <button key={k} type="button" role="radio" aria-checked={scope === k} onClick={() => setScope(k)}
            style={{ fontFamily: f.sans, fontSize: 11, fontWeight: 600, padding: '8px 12px', cursor: 'pointer', border: `1px solid ${scope === k ? C.gold : C.border}`, background: scope === k ? 'rgba(198,166,107,0.12)' : 'transparent', color: scope === k ? C.gold : C.subtle }}>
            {l} <span style={{ fontWeight: 400, color: C.muted }}>({n})</span>
          </button>
        ))}
      </div>

      <div style={{ position: 'relative', marginBottom: 14 }}>
        <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: C.muted }} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Buscar en ${current.label}…`} aria-label="Buscar producto" style={{ ...base, paddingLeft: 36 }} {...focus} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {rows.map(({ item, idx }) => (
          <ProductEditor key={item.id} item={item} categories={categories} catKey={cat}
            onChange={(next) => setItem(idx, next)} onMove={(target) => moveTo(idx, target)}
            onDelete={() => patchCat((c) => { c.items.splice(idx, 1) })}
            onReorder={(d) => patchCat((c) => { c.items = move(c.items, idx, d) })} />
        ))}
        {rows.length === 0 && <p style={{ fontFamily: f.sans, fontSize: 13, color: C.muted }}>{scope === 'out' && !q ? `Todos los platos de ${current.label} aparecen en ${ch.short}.` : 'No hay productos que coincidan.'}</p>}
      </div>

      <div style={{ marginTop: 10 }}>
        {adding ? (
          <Card accent style={{ padding: '22px 20px' }}>
            <p style={{ ...label, color: C.gold, marginBottom: 16 }}>Nuevo producto — {current.label}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
              <Inp label="Nombre" value={newItem.name} onChange={(e) => setNewItem((v) => ({ ...v, name: e.target.value }))} />
              <Inp label="Precio (sin $ ni puntos)" value={newItem.price} onChange={(e) => setNewItem((v) => ({ ...v, price: e.target.value.replace(/[^\d]/g, '') }))} placeholder="27000" />
              <Inp label="Unidades" value={newItem.units} onChange={(e) => setNewItem((v) => ({ ...v, units: e.target.value }))} placeholder="Ej: 6 unidades" />
            </div>
            <Txt label="Descripción" value={newItem.description} onChange={(e) => setNewItem((v) => ({ ...v, description: e.target.value }))} rows={2} />
            <ImgInput label="Foto (opcional)" value={newItem.image} onChange={(v) => setNewItem((s) => ({ ...s, image: v }))} folder="productos" />
            <p style={{ ...label, marginBottom: 8 }}>Aparece en</p>
            <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
              <ChannelChip on={newItem.showMenu} onClick={() => setNewItem((v) => ({ ...v, showMenu: !v.showMenu }))} label="Salón" />
              <ChannelChip on={newItem.showDelivery} onClick={() => setNewItem((v) => ({ ...v, showDelivery: !v.showDelivery }))} label="Delivery" />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <Btn onClick={add}>Agregar a la lista</Btn>
              <Btn variant="ghost" onClick={() => setAdding(false)}>Cancelar</Btn>
            </div>
            <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, marginTop: 10 }}>Después tocá <b style={{ color: C.cream }}>Guardar</b> para publicarlo.</p>
          </Card>
        ) : (
          <Btn full variant="dashed" onClick={() => setAdding(true)}>+ Agregar producto a {current.label}</Btn>
        )}
      </div>
    </div>
  )
}

// ── PROMOCIONES ────────────────────────────────────────────────────
const EMPTY_PROMO = () => ({ id: tmpId('pr'), title: '', description: '', productId: '', promoPrice: '', image: '', startsOn: '', endsOn: '', visible: true })

function DateRange({ item, set }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
      <Inp type="date" label="Desde (opcional)" value={item.startsOn || ''} onChange={(e) => set('startsOn', e.target.value)} />
      <Inp type="date" label="Hasta (opcional)" value={item.endsOn || ''} onChange={(e) => set('endsOn', e.target.value)} />
    </div>
  )
}

function ListShell({ items, setItems, render, empty, addLabel, make }) {
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((it, i) => {
          const set = (field, value) => setItems(items.map((x, j) => (j === i ? { ...x, [field]: value } : x)))
          return (
            <Card key={it.id} style={{ padding: '18px 20px', opacity: it.visible === false ? 0.55 : 1, borderLeft: `3px solid ${it.visible === false ? 'rgba(255,255,255,0.06)' : C.gold}` }}>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', marginBottom: 10, flexWrap: 'wrap' }}>
                <Toggle on={it.visible !== false} onClick={() => set('visible', it.visible === false)} labels={['● Activa', '○ Pausada']} />
                <button type="button" onClick={() => setItems(move(items, i, -1))} aria-label="Subir" style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: 6 }}><ArrowUp size={15} /></button>
                <button type="button" onClick={() => setItems(move(items, i, 1))} aria-label="Bajar" style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: 6 }}><ArrowDown size={15} /></button>
                <button type="button" onClick={() => { if (confirm(`¿Eliminar «${it.title || 'sin título'}»? Se borra al guardar.`)) setItems(items.filter((_, j) => j !== i)) }} aria-label="Eliminar" style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: 6 }}><Trash2 size={15} /></button>
              </div>
              {render(it, set)}
            </Card>
          )
        })}
      </div>
      {items.length === 0 && <Card><p style={{ fontFamily: f.sans, fontSize: 13, color: C.muted }}>{empty}</p></Card>}
      <div style={{ marginTop: 10 }}><Btn full variant="dashed" onClick={() => setItems([...items, make()])}>{addLabel}</Btn></div>
    </>
  )
}

export function PromosEditor() {
  const { data, updatePromos } = useSite()
  const { draft, setDraft, dirty, markSaved, discard } = useDraft(data.promos)
  const saver = useSaver()
  const products = useMemo(() => allProducts(data.menu), [data.menu])
  const options = [{ value: '', label: 'Sin producto (sólo informativa)' }, ...products.map((p) => ({ value: p.id, label: `${data.menu[p.categoryKey].label} · ${p.name}${p.units ? ` ${p.units}` : ''} (${Number(p.price) ? formatPrice(p.price) : 'sin precio'})` }))]
  const save = async () => { if (await saver.run(() => updatePromos(draft))) markSaved() }
  return (
    <div>
      <SectionHeader eyebrow="Home" title="Promociones"
        subtitle="Aparecen en la portada mientras estén activas y dentro de sus fechas. Si elegís un producto y un precio promo, ese precio se cobra al pedirlo."
        action={<SaveBar dirty={dirty} saving={saver.saving} onSave={save} onDiscard={discard} text="Guardar promociones" />} />
      <SaveError error={saver.error} />
      <ListShell items={draft} setItems={setDraft} make={EMPTY_PROMO} addLabel="+ Nueva promoción" empty="No hay promociones cargadas."
        render={(p, set) => (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <Inp label="Título" value={p.title} onChange={(e) => set('title', e.target.value)} placeholder="Ej: Martes de rolls" />
              <Inp label="Precio promocional ($)" value={p.promoPrice} onChange={(e) => set('promoPrice', e.target.value.replace(/[^\d]/g, ''))} placeholder="Vacío = sin precio" />
            </div>
            <Txt label="Descripción" value={p.description} onChange={(e) => set('description', e.target.value)} rows={2} />
            <Sel label="Producto en promoción" value={p.productId || ''} onChange={(e) => set('productId', e.target.value)} options={options} />
            <DateRange item={p} set={set} />
            <ImgInput label="Imagen (opcional; si no, usa la del producto)" value={p.image || ''} onChange={(v) => set('image', v)} folder="promociones" />
          </>
        )} />
    </div>
  )
}

// ── BANNERS ────────────────────────────────────────────────────────
const EMPTY_BANNER = () => ({ id: tmpId('bn'), title: '', subtitle: '', image: '', link: '', linkLabel: '', startsOn: '', endsOn: '', visible: true })

function BannerPreview({ b }) {
  return (
    <div style={{ position: 'relative', aspectRatio: '16 / 7', background: '#0d0d0d', overflow: 'hidden', marginBottom: 16, border: `1px solid ${C.border}` }}>
      {b.image
        ? <img src={b.image} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        : <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: f.sans, fontSize: 12, color: C.muted }}>Sin imagen: subí una para ver la vista previa</span>}
      <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,8,8,0.05) 30%, rgba(8,8,8,0.88))' }} />
      <span style={{ position: 'absolute', left: 18, right: 18, bottom: 16, display: 'grid', gap: 4 }}>
        <span style={{ fontFamily: f.serif, fontSize: 'clamp(20px, 3vw, 30px)', color: C.cream, lineHeight: 1.05 }}>{b.title || 'Título del banner'}</span>
        {b.subtitle && <span style={{ fontFamily: f.sans, fontSize: 12, color: 'rgba(245,242,236,0.75)' }}>{b.subtitle}</span>}
        {b.link && <span style={{ fontFamily: f.sans, fontSize: 11, color: C.gold, letterSpacing: '0.12em', textTransform: 'uppercase' }}>{b.linkLabel || 'Ver más'} →</span>}
      </span>
      {b.visible === false && <span style={{ position: 'absolute', top: 10, left: 10, fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', background: 'rgba(239,68,68,0.85)', color: '#fff', padding: '4px 8px' }}>Oculto</span>}
    </div>
  )
}

export function BannersEditor({ embedded = false }) {
  const { data, updateBanners } = useSite()
  const { draft, setDraft, dirty, markSaved, discard } = useDraft(data.banners ?? [])
  const saver = useSaver()
  const save = async () => { if (await saver.run(() => updateBanners(draft))) markSaved() }
  const bar = <SaveBar dirty={dirty} saving={saver.saving} onSave={save} onDiscard={discard} text="Guardar banners" />
  const intro = 'Piezas grandes debajo de la portada, en el orden de esta lista (usá las flechas). Sólo se muestran las activas y dentro de sus fechas.'
  return (
    <div>
      {embedded
        ? <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}><p style={{ fontFamily: f.sans, fontSize: 13, color: C.muted, maxWidth: 560, lineHeight: 1.6 }}>{intro}</p>{bar}</div>
        : <SectionHeader eyebrow="Home" title="Banners" subtitle={intro} action={bar} />}
      <SaveError error={saver.error} />
      <ListShell items={draft} setItems={setDraft} make={EMPTY_BANNER} addLabel="+ Nuevo banner" empty="No hay banners. La portada se ve igual sin ellos."
        render={(b, set) => (
          <>
            <BannerPreview b={b} />
            <ImgInput label="Imagen (horizontal, ideal 1600 × 700 px)" value={b.image || ''} onChange={(v) => set('image', v)} folder="banners" preview={false} />
            <Inp label="Título" value={b.title} onChange={(e) => set('title', e.target.value)} />
            <Txt label="Texto" value={b.subtitle} onChange={(e) => set('subtitle', e.target.value)} rows={2} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <Inp label="Enlace" value={b.link} onChange={(e) => set('link', e.target.value)} placeholder="/menu, /contacto o https://…" />
              <Inp label="Texto del enlace" value={b.linkLabel} onChange={(e) => set('linkLabel', e.target.value)} placeholder="Ver más" />
            </div>
            <DateRange item={b} set={set} />
          </>
        )} />
      <Divider />
    </div>
  )
}
