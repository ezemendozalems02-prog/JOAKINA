import { useEffect, useRef, useState } from 'react'
import { BookOpen, CalendarDays, Check, ChevronRight, Copy, Download, Gift, Globe, Heart, MapPin, Phone, Star, UtensilsCrossed, Wifi, X } from 'lucide-react'
import { Isotype } from '../components/Logo'
import { InstagramIcon, WhatsAppIcon } from '../components/icons'
import { isExternal, visibleActions, wifiQrText } from './config'
import { fetchData, fetchWifi, flush, initTracking, initialData, track } from './data'

const ICON = {
  star: Star, wifi: Wifi, menu: BookOpen, utensils: UtensilsCrossed, calendar: CalendarDays, map: MapPin, phone: Phone, gift: Gift, heart: Heart, globe: Globe,
  whatsapp: ({ size }) => <WhatsAppIcon size={size} />, instagram: ({ size }) => <InstagramIcon size={size} />,
}
const PREVIEW = new URLSearchParams(window.location.search).get('preview') === '1'

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true } catch {
    // Navegadores dentro de apps (lectores QR) a veces no tienen portapapeles moderno.
    const ta = document.createElement('textarea')
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'
    document.body.appendChild(ta); ta.select()
    const ok = document.execCommand('copy'); ta.remove(); return ok
  }
}

function WifiModal({ onClose, previewWifi }) {
  const [state, setState] = useState({ loading: !previewWifi, wifi: previewWifi ?? null, error: '' })
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)
  const closeRef = useRef(null)

  useEffect(() => {
    if (previewWifi) return undefined
    let alive = true
    fetchWifi().then((wifi) => alive && setState({ loading: false, wifi, error: wifi ? '' : 'El Wi-Fi no está disponible en este momento.' }))
      .catch(() => alive && setState({ loading: false, wifi: null, error: 'No pudimos cargar el Wi-Fi. Pedíselo a nuestro equipo.' }))
    return () => { alive = false }
  }, [previewWifi])

  const wifi = previewWifi ?? state.wifi
  useEffect(() => {
    if (!wifi?.ssid || wifi.qrImage) return undefined
    let alive = true
    // El generador de QR se descarga sólo al abrir el Wi-Fi.
    import('qrcode').then((QR) => QR.toString(wifiQrText(wifi), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#080808', light: '#F5F2EC' } }))
      .then((svg) => alive && setQr(svg)).catch(() => {})
    return () => { alive = false }
  }, [wifi])

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  const copy = async () => { if (await copyText(wifi.password)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }
  const download = async () => {
    const save = (href, name) => { const a = document.createElement('a'); a.href = href; a.download = name; a.click() }
    if (wifi.qrImage) {
      // Imagen subida desde el panel: se descarga como archivo (o se abre si el navegador no deja).
      try {
        const blob = await (await fetch(wifi.qrImage)).blob()
        const url = URL.createObjectURL(blob)
        save(url, `wifi-joakina.${(blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`)
        setTimeout(() => URL.revokeObjectURL(url), 4000)
      } catch { window.open(wifi.qrImage, '_blank', 'noopener') }
      return
    }
    const QR = await import('qrcode')
    save(await QR.toDataURL(wifiQrText(wifi), { width: 900, margin: 2, color: { dark: '#080808', light: '#FFFFFF' } }), 'wifi-joakina.png')
  }

  return (
    <div className="dc-modal" role="dialog" aria-modal="true" aria-labelledby="dc-wifi-title" onClick={onClose}>
      <div className="dc-sheet" onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} className="dc-close" onClick={onClose} aria-label="Cerrar"><X size={20} strokeWidth={1.4} /></button>
        <span className="dc-icon dc-icon--lg"><Wifi size={22} strokeWidth={1.3} /></span>
        <h2 id="dc-wifi-title">Wi-Fi</h2>
        {state.loading && <p className="dc-muted">Cargando…</p>}
        {!state.loading && !wifi && <p className="dc-muted">{state.error}</p>}
        {wifi && (
          <>
            <p className="dc-wifi-net"><small>Red</small>{wifi.ssid}</p>
            <div className={`dc-qr${wifi.qrImage ? ' dc-qr--img' : ''}`} aria-label={`Código QR para conectarse a ${wifi.ssid}`} role="img">
              {wifi.qrImage
                ? <img src={wifi.qrImage} alt="" />
                : qr ? <span dangerouslySetInnerHTML={{ __html: qr }} /> : <span className="dc-qr__loading" />}
            </div>
            <dl className="dc-wifi">
              {wifi.security !== 'nopass'
                ? <div><dt>Contraseña</dt><dd className="dc-pass">{wifi.password}</dd></div>
                : <div><dt>Contraseña</dt><dd>Red abierta, sin contraseña</dd></div>}
            </dl>
            {wifi.security !== 'nopass' && (
              <button className="dc-btn dc-btn--gold" onClick={copy}>{copied ? <><Check size={16} /> Contraseña copiada</> : <><Copy size={16} strokeWidth={1.5} /> Copiar contraseña</>}</button>
            )}
            <p className="dc-muted dc-small">Escaneá el código con la cámara de otro teléfono para conectarte sin escribir la contraseña. En Android también podés guardarlo y abrirlo con Google Lens.</p>
            <button className="dc-btn" onClick={download}><Download size={16} strokeWidth={1.5} /> Guardar código QR</button>
          </>
        )}
      </div>
    </div>
  )
}

function Action({ action, index, onWifi }) {
  const Icon = ICON[action.icon] ?? Star
  const body = (
    <>
      <span className="dc-icon"><Icon size={20} strokeWidth={1.3} /></span>
      <span className="dc-action__text"><b>{action.title}</b>{action.text && <small>{action.text}</small>}</span>
      <ChevronRight className="dc-action__go" size={18} strokeWidth={1.3} />
    </>
  )
  const style = { animationDelay: `${0.35 + index * 0.07}s` }
  if (action.id === 'wifi') return <button className="dc-action" style={style} onClick={onWifi}>{body}</button>
  const external = isExternal(action.href)
  return (
    <a className="dc-action" style={style} href={action.href} onClick={() => { track(action.id); if (!external) flush() }}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {body}
    </a>
  )
}

export default function CardApp() {
  const [{ data }, setInit] = useState(initialData)
  const [preview, setPreview] = useState(null) // { card, info, wifi } enviado por el panel
  const [wifiOpen, setWifiOpen] = useState(false)

  useEffect(() => { initTracking({ preview: PREVIEW }) }, [])

  useEffect(() => {
    if (PREVIEW) return undefined
    const { stale } = initialData()
    if (!stale) return undefined
    fetchData().then((fresh) => setInit({ data: fresh, stale: false })).catch(() => {})
    return undefined
  }, [])

  // Vista previa en vivo desde el panel (mismo sitio), sin guardar ni contar visitas.
  useEffect(() => {
    if (!PREVIEW) return undefined
    const onMsg = (e) => { if (e.origin === window.location.origin && e.data?.type === 'joakina-card-preview') setPreview(e.data) }
    window.addEventListener('message', onMsg)
    window.parent?.postMessage({ type: 'joakina-card-ready' }, window.location.origin)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  const current = preview ?? data
  if (!current) return <main className="dc dc--loading" aria-busy="true"><Isotype size={46} /></main>
  const { card, info } = current
  const actions = visibleActions(card, info)
  const openWifi = () => { track('wifi'); setWifiOpen(true) }

  return (
    <main className="dc">
      <header className="dc-hero">
        {card.heroImage && <img className="dc-hero__img" src={card.heroImage} alt="" fetchPriority="high" decoding="async" />}
        <span className="dc-hero__shade" />
        <div className="dc-brand">
          {card.logo ? <img className="dc-brand__logo" src={card.logo} alt="Joakina Sushi Art" /> : (
            <>
              <span className="dc-brand__mark"><Isotype size={52} /></span>
              <span className="dc-brand__name">JOAKINA</span>
              <span className="dc-brand__tag">SUSHI ART</span>
            </>
          )}
        </div>
      </header>

      <section className="dc-intro">
        <h1>{card.title}</h1>
        {card.subtitle && <p className="dc-subtitle">{card.subtitle}</p>}
        <span className="dc-line" aria-hidden="true" />
        {card.description && <p className="dc-desc">{card.description}</p>}
      </section>

      <nav className="dc-actions" aria-label="Accesos">
        {actions.map((a, i) => <Action key={a.id} action={a} index={i} onWifi={openWifi} />)}
      </nav>

      <footer className="dc-foot">
        <Isotype size={22} />
        <a href="/">joakina sushi art</a>
      </footer>

      {wifiOpen && <WifiModal onClose={() => setWifiOpen(false)} previewWifi={preview?.wifi} />}
    </main>
  )
}
