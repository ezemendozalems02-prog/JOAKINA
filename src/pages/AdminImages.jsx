import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, ImagePlus, Loader2, RotateCcw, Trash2, UploadCloud, X } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { hasDb } from '../lib/supabase'
import * as db from '../lib/db'
import { buildIndex, matchFile, resolveConflicts } from '../lib/imageMatch'
import { Btn, C, Card, SaveError, SectionHeader, base, clone, f } from './adminUi'

const MAX_MB = 15
const CONCURRENCY = 3
const label = { fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.muted }
const STATUS = {
  identificado: { text: 'Identificada', color: '#4ade80' },
  pendiente: { text: 'Pendiente', color: '#facc15' },
  subiendo: { text: 'Subiendo…', color: C.gold },
  listo: { text: 'Lista', color: '#4ade80' },
  error: { text: 'Error', color: C.danger },
}

/** Modo local: la foto se guarda reducida dentro del navegador (sin Storage). */
function toDataUrl(file, max = 640) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const src = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(src)
      resolve(canvas.toDataURL('image/webp', 0.72))
    }
    img.onerror = () => { URL.revokeObjectURL(src); reject(new Error('No se pudo leer la imagen.')) }
    img.src = src
  })
}

const confidence = (score) => (score >= 0.9 ? 'Alta' : score >= 0.8 ? 'Media' : score > 0 ? 'Baja' : '—')

function Row({ row, products, byId, busy, onAssign, onRemove, onRetry, onSave }) {
  const product = row.productId ? byId.get(row.productId) : null
  const st = STATUS[row.status]
  const locked = row.status === 'subiendo' || row.status === 'listo'
  return (
    <div data-file={row.name} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0,1fr)', gap: 14, background: C.card, border: `1px solid ${C.border}`, borderLeft: `3px solid ${st.color}`, padding: 12 }}>
      <img src={row.preview} alt="" style={{ width: 84, height: 84, objectFit: 'cover', background: '#0d0d0d' }} />
      <div style={{ minWidth: 0, display: 'grid', gap: 7 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
          <span title={row.name} style={{ fontFamily: 'monospace', fontSize: 12, color: C.cream, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>{row.name}</span>
          <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center', fontFamily: f.sans, fontSize: 11 }}>
            <span style={{ color: C.muted }}>Confianza: <b style={{ color: C.cream }}>{row.manual ? 'Manual' : `${confidence(row.score)}${row.score ? ` · ${Math.round(row.score * 100)}%` : ''}`}</b></span>
            <span style={{ color: st.color, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{row.status === 'subiendo' && <Loader2 size={11} style={{ verticalAlign: -1, marginRight: 4, animation: 'jk-spin 1s linear infinite' }} />}{st.text}</span>
          </span>
        </div>
        <select value={row.productId ?? ''} disabled={locked} onChange={(e) => onAssign(row.id, e.target.value || null)} aria-label={`Producto para ${row.name}`}
          style={{ ...base, fontSize: 12, padding: '8px 10px', background: '#0d0d0d', cursor: locked ? 'default' : 'pointer' }}>
          <option value="">— Sin asignar —</option>
          {products.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.items.map((p) => <option key={p.id} value={p.id}>{p.label}{p.image ? ' (tiene foto)' : ''}</option>)}
            </optgroup>
          ))}
        </select>
        {row.reason && row.status !== 'listo' && <span style={{ fontFamily: f.sans, fontSize: 11, color: row.status === 'error' ? C.danger : C.muted }}>{row.error || row.reason}</span>}
        {!row.productId && row.suggestions?.length > 0 && row.status !== 'listo' && (
          <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {row.suggestions.slice(0, 3).map((s) => (
              <button key={s.id} type="button" onClick={() => onAssign(row.id, s.id)} style={{ fontFamily: f.sans, fontSize: 11, color: C.gold, background: 'none', border: `1px solid ${C.border}`, padding: '4px 8px', cursor: 'pointer' }}>
                Usar {s.label} · {Math.round(s.score * 100)}%
              </button>
            ))}
          </span>
        )}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {product?.image && row.status !== 'listo' && (
            <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontFamily: f.sans, fontSize: 11, color: '#facc15' }}>
              <img src={product.image} alt="" style={{ width: 26, height: 26, objectFit: 'cover' }} /> Reemplaza la foto actual
            </span>
          )}
          <span style={{ flex: 1 }} />
          {row.status === 'identificado' && <Btn small variant="outline" disabled={busy} onClick={() => onSave(row)}>Guardar esta</Btn>}
          {row.status === 'error' && <Btn small variant="outline" onClick={() => onRetry(row.id)}><RotateCcw size={11} style={{ verticalAlign: -1, marginRight: 4 }} />Reintentar</Btn>}
          {row.status !== 'subiendo' && <button type="button" onClick={() => onRemove(row.id)} aria-label={`Quitar ${row.name}`} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: 4 }}><X size={15} /></button>}
        </div>
      </div>
    </div>
  )
}

function Group({ title, hint, rows, children, empty }) {
  return (
    <section style={{ marginBottom: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <p style={{ ...label, color: C.gold }}>{title} ({rows.length})</p>
        {hint && <span style={{ fontFamily: f.sans, fontSize: 12, color: C.muted }}>{hint}</span>}
      </div>
      {rows.length === 0 ? <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted }}>{empty}</p>
        : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 380px), 1fr))', gap: 8 }}>{children}</div>}
    </section>
  )
}

export default function AdminImages() {
  const { data, updateMenu, reload } = useSite()
  const [rows, setRows] = useState([])
  const [drag, setDrag] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState({ error: '', ok: '' })
  const [progress, setProgress] = useState(null)
  const input = useRef(null)
  const rowsRef = useRef(rows)
  useEffect(() => { rowsRef.current = rows }, [rows])

  const index = useMemo(() => buildIndex(data.menu), [data.menu])
  const byId = useMemo(() => new Map(index.map((p) => [p.id, p])), [index])
  const groups = useMemo(() => Object.values(data.menu).map((c) => ({ label: c.label, items: index.filter((p) => p.category === c.label) })), [data.menu, index])
  const withoutPhoto = index.filter((p) => !p.image)

  // Libera las vistas previas al salir.
  useEffect(() => () => rowsRef.current.forEach((r) => URL.revokeObjectURL(r.preview)), [])

  // Avisa antes de cerrar la pestaña si hay fotos sin guardar.
  const unsaved = rows.some((r) => r.status !== 'listo')
  useEffect(() => {
    if (!unsaved) return undefined
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])


  const addFiles = (list) => {
    const files = Array.from(list ?? [])
    const skipped = []
    const known = new Set(rowsRef.current.map((r) => `${r.name}|${r.file.size}`))
    const fresh = []
    for (const file of files) {
      if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) { skipped.push(`${file.name} (formato no compatible: usá JPG, PNG o WebP)`); continue }
      if (file.size > MAX_MB * 1024 * 1024) { skipped.push(`${file.name} (pesa más de ${MAX_MB} MB)`); continue }
      const key = `${file.name}|${file.size}`
      if (known.has(key)) { skipped.push(`${file.name} (repetido)`); continue }
      known.add(key)
      const m = matchFile(file.name, index)
      fresh.push({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, file, name: file.name, preview: URL.createObjectURL(file), manual: false, ...m })
    }
    setRows((prev) => resolveConflicts([...prev, ...fresh]))
    setNotice({ error: skipped.length ? `No se agregaron ${skipped.length}: ${skipped.slice(0, 4).join(', ')}${skipped.length > 4 ? '…' : ''}` : '', ok: fresh.length ? `${fresh.length} ${fresh.length === 1 ? 'imagen agregada' : 'imágenes agregadas'}.` : '' })
  }

  const assign = (id, productId) => setRows((prev) => resolveConflicts(prev.map((r) => (r.id === id
    ? { ...r, productId, manual: !!productId, score: productId ? r.score : 0, status: productId ? 'identificado' : 'pendiente', error: '', reason: productId ? 'Asignada a mano.' : 'Sin asignar.' }
    : r))))
  const remove = (id) => setRows((prev) => {
    const r = prev.find((x) => x.id === id)
    if (r) URL.revokeObjectURL(r.preview)
    return resolveConflicts(prev.filter((x) => x.id !== id))
  })
  const retry = (id) => setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: r.productId ? 'identificado' : 'pendiente', error: '' } : r)))
  const clearWhere = (fn) => setRows((prev) => { prev.filter(fn).forEach((r) => URL.revokeObjectURL(r.preview)); return resolveConflicts(prev.filter((r) => !fn(r))) })

  const ready = rows.filter((r) => r.status === 'identificado' && r.productId)
  const pending = rows.filter((r) => r.status === 'pendiente')
  const done = rows.filter((r) => r.status === 'listo')
  const failed = rows.filter((r) => r.status === 'error')
  const active = rows.filter((r) => r.status === 'subiendo')

  const confirmAll = async (subset = ready) => {
    if (!subset.length || busy) return
    const replacing = subset.filter((r) => byId.get(r.productId)?.image)
    if (replacing.length && !confirm(`${replacing.length} ${replacing.length === 1 ? 'producto ya tiene' : 'productos ya tienen'} foto y se va${replacing.length === 1 ? '' : 'n'} a reemplazar:\n\n${replacing.slice(0, 8).map((r) => `• ${byId.get(r.productId).label}`).join('\n')}${replacing.length > 8 ? '\n…' : ''}\n\n¿Continuar?`)) return
    setBusy(true)
    setNotice({ error: '', ok: '' })
    setProgress({ done: 0, total: subset.length, failed: 0 })
    const queue = [...subset]
    const localImages = {}
    // Al guardar una foto se recalculan los duplicados (el producto ya quedó ocupado).
    const mark = (id, patch) => setRows((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
      return patch.status === 'listo' ? resolveConflicts(next) : next
    })

    const worker = async () => {
      while (queue.length) {
        const row = queue.shift()
        mark(row.id, { status: 'subiendo', error: '' })
        try {
          const product = byId.get(row.productId)
          if (hasDb) {
            const url = await db.uploadImage(row.file, 'productos')
            await db.setProductImage(row.productId, url, product?.name ?? '')
          } else {
            localImages[row.productId] = await toDataUrl(row.file)
          }
          mark(row.id, { status: 'listo', reason: `Guardada en ${product?.label ?? 'el producto'}.` })
          setProgress((p) => ({ ...p, done: p.done + 1 }))
        } catch (e) {
          mark(row.id, { status: 'error', error: e?.message || 'No se pudo subir.' })
          setProgress((p) => ({ ...p, done: p.done + 1, failed: p.failed + 1 }))
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, subset.length) }, worker))

    try {
      if (hasDb) await reload()
      else if (Object.keys(localImages).length) {
        const menu = clone(data.menu)
        Object.values(menu).forEach((c) => c.items.forEach((p) => { if (localImages[p.id]) p.image = localImages[p.id] }))
        await updateMenu(menu)
      }
    } catch (e) { setNotice({ error: e.message, ok: '' }) }
    setBusy(false)
    setProgress((p) => p && { ...p, finished: true })
  }

  const pct = progress ? Math.round((progress.done / progress.total) * 100) : 0
  const rowProps = { products: groups, byId, busy, onAssign: assign, onRemove: remove, onRetry: retry, onSave: (row) => confirmAll([row]) }
  const renderRows = (list) => list.map((r) => <Row key={r.id} row={r} {...rowProps} />)

  return (
    <div>
      <style>{'@keyframes jk-spin { to { transform: rotate(360deg) } }'}</style>
      <SectionHeader eyebrow="Carta" title="Gestor de imágenes"
        subtitle="Subí muchas fotos de una vez: se asocian solas a los productos por el nombre del archivo (ej. «new-york-roll.jpg» → New York). Revisá, corregí si hace falta y confirmá."
        action={<Btn disabled={busy || !ready.length} onClick={() => confirmAll()}><CheckCircle2 size={14} style={{ verticalAlign: -2, marginRight: 8 }} />{busy ? 'Subiendo…' : `Confirmar todas (${ready.length})`}</Btn>} />

      {!hasDb && <p style={{ fontFamily: f.sans, fontSize: 13, color: C.subtle, border: `1px solid ${C.border}`, borderLeft: `3px solid ${C.gold}`, padding: '12px 16px', marginBottom: 20 }}>Modo local: las fotos se guardan reducidas en este navegador. Con Supabase conectado se suben a Storage y se ven en la web pública.</p>}
      <SaveError error={notice.error} />
      {notice.ok && <p role="status" style={{ fontFamily: f.sans, fontSize: 13, color: '#4ade80', marginBottom: 14 }}>{notice.ok}</p>}

      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files) }}
        onClick={() => input.current?.click()}
        role="button" tabIndex={0} aria-label="Soltá imágenes o tocá para elegirlas"
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click() } }}
        style={{ border: `1px dashed ${drag ? C.gold : 'rgba(198,166,107,0.35)'}`, background: drag ? 'rgba(198,166,107,0.07)' : C.card, padding: '34px 20px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s', marginBottom: 14 }}>
        <UploadCloud size={30} strokeWidth={1.2} style={{ color: C.gold, marginBottom: 10 }} />
        <p style={{ fontFamily: f.serif, fontSize: 22, color: C.cream }}>Arrastrá las fotos acá</p>
        <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, marginTop: 6 }}>o tocá para elegir varias · JPG, PNG o WebP · se achican solas antes de subir</p>
        <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 18 }}>
        <Btn small variant="outline" onClick={() => input.current?.click()}><ImagePlus size={12} style={{ verticalAlign: -2, marginRight: 6 }} />Seleccionar imágenes</Btn>
        <span style={{ fontFamily: f.sans, fontSize: 12, color: C.muted }}>
          <b style={{ color: C.cream }}>{rows.length}</b> seleccionadas · <b style={{ color: '#4ade80' }}>{ready.length}</b> identificadas · <b style={{ color: '#facc15' }}>{pending.length}</b> pendientes · <b style={{ color: C.cream }}>{done.length}</b> listas{failed.length ? <> · <b style={{ color: C.danger }}>{failed.length}</b> con error</> : null}
        </span>
        <span style={{ flex: 1 }} />
        {failed.length > 0 && !busy && <Btn small variant="outline" onClick={() => confirmAll(failed.filter((r) => r.productId))}>Reintentar con error ({failed.length})</Btn>}
        {done.length > 0 && !busy && <Btn small variant="ghost" onClick={() => clearWhere((r) => r.status === 'listo')}>Quitar listas</Btn>}
        {pending.length > 0 && !busy && <Btn small variant="ghost" onClick={() => { if (confirm(`¿Descartar las ${pending.length} pendientes?`)) clearWhere((r) => r.status === 'pendiente') }}>Descartar pendientes</Btn>}
        {rows.length > 0 && !busy && <Btn small variant="danger" onClick={() => { if (confirm('¿Vaciar toda la lista? No borra fotos ya guardadas.')) clearWhere(() => true) }}><Trash2 size={11} style={{ verticalAlign: -1, marginRight: 4 }} />Vaciar</Btn>}
      </div>

      {progress && (
        <Card style={{ padding: '14px 18px', marginBottom: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: f.sans, fontSize: 12, color: C.cream, marginBottom: 8 }}>
            <span>{progress.finished ? `Listo: ${progress.done - progress.failed} de ${progress.total} guardadas` : `Subiendo ${progress.done} de ${progress.total}…`}{progress.failed ? ` · ${progress.failed} con error` : ''}</span>
            <span>{pct}%</span>
          </div>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ height: 4, background: 'rgba(255,255,255,0.06)' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: progress.failed ? '#facc15' : C.gold, transition: 'width 0.3s' }} />
          </div>
        </Card>
      )}

      {active.length > 0 && <Group title="Subiendo" rows={active}>{renderRows(active)}</Group>}
      <Group title="Identificadas" hint="Se guardan al confirmar" rows={ready} empty="Todavía no hay imágenes identificadas.">{renderRows(ready)}</Group>
      <Group title="Sin coincidencia o para revisar" hint="Elegí el producto a mano o usá una sugerencia" rows={pending} empty="Nada pendiente.">{renderRows(pending)}</Group>
      {failed.length > 0 && <Group title="Con error" rows={failed}>{renderRows(failed)}</Group>}
      {done.length > 0 && <Group title="Guardadas" rows={done}>{renderRows(done)}</Group>}

      <Card style={{ padding: '18px 20px' }}>
        <p style={{ ...label, marginBottom: 10 }}><AlertTriangle size={12} style={{ verticalAlign: -2, marginRight: 6, color: '#facc15' }} />Productos sin foto ({withoutPhoto.length})</p>
        {withoutPhoto.length === 0 ? <p style={{ fontFamily: f.sans, fontSize: 13, color: '#4ade80' }}>Todos los productos tienen foto.</p> : (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {withoutPhoto.map((p) => <span key={p.id} style={{ fontFamily: f.sans, fontSize: 12, color: C.subtle, border: `1px solid ${C.border}`, padding: '4px 9px' }}>{p.label}</span>)}
          </div>
        )}
        <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, marginTop: 12, lineHeight: 1.6 }}>Consejo: nombrá cada archivo como el producto (ej. «kantsu.jpg», «combinado-especial-20.jpg», «roll-ebi-furai.jpg»). Si hay dos productos con el mismo nombre, sumá la categoría o las unidades.</p>
      </Card>
    </div>
  )
}
