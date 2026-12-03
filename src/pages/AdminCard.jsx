import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Copy, Download, ExternalLink, Eye, EyeOff, Save } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { hasDb } from '../lib/supabase'
import * as db from '../lib/db'
import { CARD_PATH, DEFAULT_WIFI, ICONS, actionHref, normalizeCard, wifiQrText } from '../card/config'
import { Btn, C, Card, ImgInput, Inp, SaveError, SectionHeader, Sel, Toggle, Txt, base, clone, f } from './adminUi'

const label = { fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.gold }
const NAMES = { review: 'Reseñas de Google', wifi: 'Wi-Fi', whatsapp: 'WhatsApp', instagram: 'Instagram', menu: 'Carta', reservas: 'Reservas' }
const EVENTS = [['visit', 'Visitas'], ['review', 'Reseñas'], ['wifi', 'Wi-Fi'], ['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['menu', 'Carta'], ['reservas', 'Reservas']]
const isoDay = (d) => d.toISOString().slice(0, 10)
const wifiReady = (w) => !!(w.visible !== false && String(w.ssid).trim() && (w.security === 'nopass' || String(w.password).length > 0))

function useQr(text, opts) {
  const [svg, setSvg] = useState('')
  const key = JSON.stringify(opts)
  useEffect(() => {
    if (!text) return undefined
    let alive = true
    import('qrcode').then((QR) => QR.toString(text, { type: 'svg', margin: 1, ...JSON.parse(key) })).then((s) => alive && setSvg(s)).catch(() => {})
    return () => { alive = false }
  }, [text, key])
  return text ? svg : ''
}

async function downloadQr(text, name, format) {
  const QR = await import('qrcode')
  const a = document.createElement('a')
  if (format === 'svg') {
    const svg = await QR.toString(text, { type: 'svg', margin: 2, errorCorrectionLevel: 'H' })
    a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  } else {
    a.href = await QR.toDataURL(text, { width: 1200, margin: 2, errorCorrectionLevel: 'H' })
  }
  a.download = `${name}.${format}`
  a.click()
}

function CopyField({ value, label: l }) {
  const [ok, setOk] = useState(false)
  return (
    <div style={{ marginBottom: 12 }}>
      <p style={{ ...label, color: C.muted, marginBottom: 6 }}>{l}</p>
      <div style={{ display: 'flex', gap: 8 }}>
        <input readOnly value={value} aria-label={l} onFocus={(e) => e.target.select()} style={{ ...base, fontFamily: 'monospace', fontSize: 12 }} />
        <Btn small variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1500) } catch { /* sin portapapeles */ } }}>
          <Copy size={12} style={{ verticalAlign: -2, marginRight: 4 }} />{ok ? 'Copiado' : 'Copiar'}
        </Btn>
      </div>
    </div>
  )
}

function Links() {
  const origin = window.location.origin
  const qrUrl = `${origin}${CARD_PATH}?src=qr`
  const nfcUrl = `${origin}${CARD_PATH}?src=nfc`
  const svg = useQr(qrUrl, { errorCorrectionLevel: 'H', color: { dark: '#080808', light: '#FFFFFF' } })
  return (
    <Card style={{ marginBottom: 22 }}>
      <p style={{ ...label, marginBottom: 14 }}>Enlaces para imprimir</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 22, alignItems: 'start' }}>
        <div>
          <CopyField label="Grabar en las tarjetas NFC" value={nfcUrl} />
          <CopyField label="Código QR (carteles y mesas)" value={qrUrl} />
          <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, lineHeight: 1.6 }}>
            El final <code>?src=nfc</code> / <code>?src=qr</code> sólo sirve para contar desde dónde entran. La dirección es fija: si cambiás textos o botones acá, los NFC y QR impresos siguen funcionando.
            {!/joakina\.vercel\.app$/.test(window.location.host) && <><br /><b style={{ color: '#facc15' }}>Estás en {window.location.host}: generá los QR definitivos desde el sitio publicado.</b></>}
          </p>
        </div>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 10 }}>
          <div style={{ width: 168, height: 168, background: '#fff', padding: 6 }} role="img" aria-label="Código QR de la Digital Card">
            {svg && <span style={{ display: 'block', width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: svg }} />}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Btn small variant="outline" onClick={() => downloadQr(qrUrl, 'joakina-digital-card-qr', 'png')}><Download size={12} style={{ verticalAlign: -2, marginRight: 4 }} />PNG</Btn>
            <Btn small variant="outline" onClick={() => downloadQr(qrUrl, 'joakina-digital-card-qr', 'svg')}><Download size={12} style={{ verticalAlign: -2, marginRight: 4 }} />SVG (imprenta)</Btn>
          </div>
          <a href={`${CARD_PATH}?src=directo`} target="_blank" rel="noopener noreferrer" style={{ fontFamily: f.sans, fontSize: 12, color: C.gold }}>Abrir la tarjeta <ExternalLink size={11} style={{ verticalAlign: -1 }} /></a>
        </div>
      </div>
    </Card>
  )
}

function ActionEditor({ action, index, total, info, set, move }) {
  const href = actionHref(action, info)
  const missing = action.id !== 'wifi' && !href
  return (
    <div data-card-action={action.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderLeft: `3px solid ${action.enabled !== false ? C.gold : 'rgba(255,255,255,0.08)'}`, padding: '14px 16px', opacity: action.enabled !== false ? 1 : 0.6 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
        <span style={{ fontFamily: f.serif, fontSize: 20, color: C.cream }}>{index + 1}. {NAMES[action.id]}</span>
        <span style={{ flex: 1 }} />
        <Toggle on={action.enabled !== false} onClick={() => set('enabled', action.enabled === false)} labels={['● Visible', '○ Oculto']} />
        <button type="button" disabled={index === 0} onClick={() => move(-1)} aria-label={`Subir ${NAMES[action.id]}`} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: 6, opacity: index === 0 ? 0.3 : 1 }}><ArrowUp size={15} /></button>
        <button type="button" disabled={index === total - 1} onClick={() => move(1)} aria-label={`Bajar ${NAMES[action.id]}`} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: 6, opacity: index === total - 1 ? 0.3 : 1 }}><ArrowDown size={15} /></button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 12 }}>
        <Inp label="Título" value={action.title} onChange={(e) => set('title', e.target.value)} />
        <Sel label="Ícono" value={action.icon} onChange={(e) => set('icon', e.target.value)} options={Object.entries(ICONS).map(([value, l]) => ({ value, label: l }))} />
      </div>
      <Inp label="Descripción" value={action.text} onChange={(e) => set('text', e.target.value)} />
      {action.id === 'review' && <Inp label="Enlace de reseñas de Google" value={action.url} onChange={(e) => set('url', e.target.value)} placeholder="https://g.page/r/…/review" hint="Google Business → Pedir reseñas → copiá el enlace. Vacío: abre la búsqueda de Joakina en Google Maps." mono />}
      {action.id === 'whatsapp' && (
        <>
          <Inp label="Número (con código de país, sólo números)" value={action.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))} placeholder={`Vacío = el del local (${info.whatsapp || 'sin cargar'})`} />
          <Txt label="Mensaje inicial" value={action.message} onChange={(e) => set('message', e.target.value)} rows={2} />
        </>
      )}
      {action.id === 'instagram' && <Inp label="Perfil de Instagram (usuario o URL)" value={action.url} onChange={(e) => set('url', e.target.value)} placeholder={info.instagram ? `Vacío = @${info.instagram}` : 'joakinasushi'} />}
      {(action.id === 'menu' || action.id === 'reservas') && <Inp label="Enlace" value={action.url} onChange={(e) => set('url', e.target.value)} placeholder={action.id === 'menu' ? '/menu' : '/contacto'} hint={action.id === 'menu' ? 'Por defecto, la carta online de la web (/menu).' : 'Por defecto, el sistema de reservas de la web (/contacto).'} mono />}
      {action.id === 'wifi' && <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted }}>La red y la contraseña se cargan abajo, en «Wi-Fi».</p>}
      {missing && action.enabled !== false && <p style={{ fontFamily: f.sans, fontSize: 12, color: '#facc15' }}>Falta el dato: este botón no se muestra hasta completarlo.</p>}
    </div>
  )
}

function WifiEditor({ wifi, setWifi }) {
  const [show, setShow] = useState(false)
  const set = (k, v) => setWifi((w) => ({ ...w, [k]: v }))
  const ready = wifiReady(wifi)
  const svg = useQr(ready ? wifiQrText(wifi) : '', { errorCorrectionLevel: 'M', color: { dark: '#080808', light: '#FFFFFF' } })
  return (
    <Card style={{ marginBottom: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
        <p style={label}>Wi-Fi</p>
        <Toggle on={wifi.visible !== false} onClick={() => set('visible', wifi.visible === false)} labels={['● Se muestra', '○ Oculto']} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 22 }}>
        <div>
          <Inp label="Nombre de la red (SSID)" value={wifi.ssid} onChange={(e) => set('ssid', e.target.value)} placeholder="Joakina-Clientes" />
          <Sel label="Seguridad" value={wifi.security} onChange={(e) => set('security', e.target.value)} options={[{ value: 'WPA', label: 'WPA / WPA2 / WPA3 (la más común)' }, { value: 'WEP', label: 'WEP (redes antiguas)' }, { value: 'nopass', label: 'Sin contraseña' }]} />
          {wifi.security !== 'nopass' && (
            <div style={{ marginBottom: 18 }}>
              <label htmlFor="dc-wifi-pass" style={{ ...label, color: C.muted, display: 'block', marginBottom: 7 }}>Contraseña</label>
              <div style={{ position: 'relative' }}>
                <input id="dc-wifi-pass" type={show ? 'text' : 'password'} value={wifi.password} onChange={(e) => set('password', e.target.value)} autoComplete="off" style={{ ...base, paddingRight: 44 }} />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: C.muted, cursor: 'pointer' }}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            </div>
          )}
          <ImgInput label="Imagen del QR (opcional; vacío = se genera sola)" value={wifi.qrImage ?? ''} onChange={(v) => set('qrImage', v)} folder="digital-card" preview={false} />
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontFamily: f.sans, fontSize: 13, color: C.subtle, cursor: 'pointer' }}>
            <input type="checkbox" checked={!!wifi.hidden} onChange={(e) => set('hidden', e.target.checked)} style={{ accentColor: C.gold }} /> Es una red oculta
          </label>
          <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, lineHeight: 1.6, marginTop: 12 }}>
            La contraseña y la imagen del QR no forman parte de la configuración pública ni de las estadísticas: la tarjeta las pide sólo cuando un cliente toca «Wi-Fi».
          </p>
        </div>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 10, alignContent: 'start' }}>
          <div style={{ width: 168, minHeight: 168, background: '#fff', padding: wifi.qrImage ? 0 : 6, display: 'grid', placeItems: 'center' }} role="img" aria-label="Código QR del Wi-Fi">
            {wifi.qrImage ? <img src={wifi.qrImage} alt="" style={{ display: 'block', width: '100%', height: 'auto' }} /> : svg ? <span style={{ display: 'block', width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: svg }} /> : <span style={{ fontFamily: f.sans, fontSize: 11, color: '#666', textAlign: 'center', padding: 10 }}>Completá la red para generar el QR</span>}
          </div>
          <p style={{ fontFamily: f.sans, fontSize: 11, color: C.muted, textAlign: 'center', maxWidth: 200, lineHeight: 1.5 }}>{wifi.qrImage ? 'Se muestra la imagen subida, con la contraseña abajo.' : 'QR generado con la red y la contraseña.'}</p>
          {ready && !wifi.qrImage && <Btn small variant="outline" onClick={() => downloadQr(wifiQrText(wifi), 'wifi-joakina', 'png')}><Download size={12} style={{ verticalAlign: -2, marginRight: 4 }} />QR del Wi-Fi para imprimir</Btn>}
        </div>
      </div>
    </Card>
  )
}

function Stats() {
  const [range, setRange] = useState(30)
  const [state, setState] = useState({ rows: [], loading: hasDb, error: '' })
  useEffect(() => {
    if (!hasDb) return undefined
    let alive = true
    const from = new Date(); from.setDate(from.getDate() - (range - 1))
    db.loadCardStats(isoDay(from)).then((rows) => alive && setState({ rows, loading: false, error: '' })).catch((e) => alive && setState({ rows: [], loading: false, error: e.message }))
    return () => { alive = false }
  }, [range])
  const total = (ev, src) => state.rows.filter((r) => r.event === ev && (!src || r.source === src)).reduce((s, r) => s + r.count, 0)
  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <p style={label}>Estadísticas</p>
        <div style={{ display: 'flex', gap: 6 }}>
          {[[7, '7 días'], [30, '30 días'], [90, '90 días']].map(([d, l]) => (
            <button key={d} onClick={() => setRange(d)} style={{ fontFamily: f.sans, fontSize: 11, padding: '6px 10px', border: `1px solid ${range === d ? C.gold : C.border}`, color: range === d ? C.gold : C.muted, background: 'none', cursor: 'pointer' }}>{l}</button>
          ))}
        </div>
      </div>
      {!hasDb && <p style={{ fontFamily: f.sans, fontSize: 13, color: C.muted }}>Las estadísticas se registran con Supabase conectado.</p>}
      <SaveError error={state.error} />
      {hasDb && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10 }}>
            {EVENTS.map(([ev, l]) => (
              <div key={ev} data-stat={ev} style={{ border: `1px solid ${C.border}`, borderTop: `2px solid ${C.gold}`, padding: '12px 12px' }}>
                <div style={{ fontFamily: f.serif, fontSize: 30, color: C.gold, lineHeight: 1 }}>{state.loading ? '…' : total(ev).toLocaleString('es-AR')}</div>
                <div style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, marginTop: 4 }}>{l}</div>
              </div>
            ))}
          </div>
          <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, marginTop: 14 }}>
            Visitas por origen: NFC <b style={{ color: C.cream }}>{total('visit', 'nfc')}</b> · QR <b style={{ color: C.cream }}>{total('visit', 'qr')}</b> · enlace directo <b style={{ color: C.cream }}>{total('visit', 'directo')}</b>.
            Se cuenta una visita por persona por día; no se guardan datos personales.
          </p>
        </>
      )}
    </Card>
  )
}

function Preview({ card, wifi, info }) {
  const frame = useRef(null)
  const msg = useMemo(() => ({ type: 'joakina-card-preview', card: { ...card, wifiReady: wifiReady(wifi) }, info: { whatsapp: info.whatsapp, instagram: info.instagram }, wifi: wifiReady(wifi) ? wifi : null }), [card, wifi, info.whatsapp, info.instagram])
  const send = () => frame.current?.contentWindow?.postMessage(msg, window.location.origin)
  useEffect(() => {
    send()
    const onMsg = (e) => { if (e.origin === window.location.origin && e.data?.type === 'joakina-card-ready') send() }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  })
  return (
    <div style={{ position: 'sticky', top: 20 }}>
      <p style={{ ...label, marginBottom: 10 }}>Vista previa (sin guardar)</p>
      <div style={{ width: 300, height: 600, border: `1px solid ${C.border}`, borderRadius: 26, overflow: 'hidden', background: '#080808', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
        <iframe ref={frame} title="Vista previa de la Digital Card" src={`${CARD_PATH}?preview=1`} style={{ width: 390, height: 780, border: 0, transform: 'scale(0.769)', transformOrigin: '0 0' }} />
      </div>
    </div>
  )
}

export default function AdminCard() {
  const { data, updateDigitalCard, updateLocalCardWifi } = useSite()
  const [card, setCard] = useState(() => normalizeCard(data.digitalCard))
  const [wifi, setWifi] = useState(() => ({ ...DEFAULT_WIFI, ...(hasDb ? {} : data.digitalCardWifi ?? {}) }))
  const [savedWifi, setSavedWifi] = useState(wifi)
  const [wifiLoad, setWifiLoad] = useState(hasDb ? 'loading' : 'ok')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState({ error: '', ok: '' })

  useEffect(() => {
    if (!hasDb) return
    db.loadCardWifi().then((w) => { setWifi(w); setSavedWifi(w); setWifiLoad('ok') }).catch((e) => { setWifiLoad('error'); setMsg({ error: `No se pudo leer el Wi-Fi: ${e.message}`, ok: '' }) })
  }, [])

  const baseline = useMemo(() => JSON.stringify(normalizeCard(data.digitalCard)), [data.digitalCard])
  const dirty = JSON.stringify({ ...card, wifiReady: undefined }) !== JSON.stringify({ ...JSON.parse(baseline), wifiReady: undefined }) || JSON.stringify(wifi) !== JSON.stringify(savedWifi)
  const set = (k, v) => setCard((c) => ({ ...c, [k]: v }))
  const setAction = (i) => (k, v) => setCard((c) => { const n = clone(c); n.actions[i][k] = v; return n })
  const moveAction = (i) => (d) => setCard((c) => {
    const n = clone(c); const j = i + d
    if (j < 0 || j >= n.actions.length) return c
    ;[n.actions[i], n.actions[j]] = [n.actions[j], n.actions[i]]
    return n
  })

  const save = async () => {
    if (saving || wifiLoad !== 'ok') return
    if (!card.title.trim()) return setMsg({ error: 'El título no puede quedar vacío.', ok: '' })
    if (wifi.visible !== false && wifi.ssid.trim() && wifi.security !== 'nopass' && wifi.password.length < (wifi.security === 'WEP' ? 5 : 8)) {
      return setMsg({ error: wifi.security === 'WEP' ? 'La contraseña WEP tiene al menos 5 caracteres.' : 'La contraseña WPA tiene al menos 8 caracteres.', ok: '' })
    }
    setSaving(true); setMsg({ error: '', ok: '' })
    try {
      if (hasDb) await db.saveCardWifi(wifi)
      else await updateLocalCardWifi(wifi)
      setSavedWifi(wifi)
      const next = { ...card, wifiReady: wifiReady(wifi) }
      await updateDigitalCard(next)
      setCard(next)
      setMsg({ error: '', ok: 'Cambios guardados. Ya se ven en la tarjeta.' })
    } catch (e) { setMsg({ error: e.message || 'No se pudo guardar.', ok: '' }) } finally { setSaving(false) }
  }

  const saveBtn = (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
      {dirty && <span style={{ fontFamily: f.sans, fontSize: 12, color: C.gold }}>Cambios sin guardar</span>}
      <Btn onClick={save} disabled={saving || wifiLoad !== 'ok'}><Save size={14} style={{ verticalAlign: -2, marginRight: 8 }} />{saving ? 'Guardando…' : 'Guardar cambios'}</Btn>
    </div>
  )

  return (
    <div>
      <SectionHeader eyebrow="NFC y QR" title="Digital Card" subtitle="La página que abren los carteles NFC y los códigos QR del local. No aparece en el menú de la web ni en buscadores." action={saveBtn} />
      <SaveError error={msg.error} />
      {msg.ok && <p role="status" style={{ fontFamily: f.sans, fontSize: 13, color: '#4ade80', marginBottom: 16 }}>{msg.ok}</p>}
      <Links />
      <div className="dc-admin-grid" style={{ display: 'grid', gap: 24, alignItems: 'start' }}>
        <div style={{ minWidth: 0 }}>
          <Card style={{ marginBottom: 22 }}>
            <p style={{ ...label, marginBottom: 14 }}>Identidad visual</p>
            <Inp label="Título" value={card.title} onChange={(e) => set('title', e.target.value)} />
            <Inp label="Subtítulo" value={card.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
            <Txt label="Descripción" value={card.description} onChange={(e) => set('description', e.target.value)} rows={2} />
            <ImgInput label="Fotografía principal (vertical u horizontal, se recorta sola)" value={card.heroImage} onChange={(v) => set('heroImage', v)} folder="digital-card" />
            <ImgInput label="Logotipo (opcional; vacío = logo de Joakina)" value={card.logo} onChange={(v) => set('logo', v)} folder="digital-card" />
          </Card>
          <p style={{ ...label, marginBottom: 10 }}>Botones (en este orden)</p>
          <div style={{ display: 'grid', gap: 8, marginBottom: 22 }}>
            {card.actions.map((a, i) => <ActionEditor key={a.id} action={a} index={i} total={card.actions.length} info={data.info} set={setAction(i)} move={moveAction(i)} />)}
          </div>
          {wifiLoad === 'loading' ? <Card style={{ marginBottom: 22 }}><p style={{ fontFamily: f.sans, fontSize: 13, color: C.muted }}>Cargando Wi-Fi…</p></Card> : <WifiEditor wifi={wifi} setWifi={setWifi} />}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 22 }}>{saveBtn}</div>
          <Stats />
        </div>
        <div className="dc-admin-preview"><Preview card={card} wifi={wifi} info={data.info} /></div>
      </div>
      <style>{`
        @media (min-width: 1180px) { .dc-admin-grid { grid-template-columns: minmax(0, 1fr) 300px; } }
        @media (max-width: 1179px) { .dc-admin-preview { display: flex; justify-content: center; } }
      `}</style>
    </div>
  )
}
