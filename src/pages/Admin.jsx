import { useState, useEffect, useCallback } from 'react'
import { useSite } from '../context/SiteContext'
import { formatPrice } from '../lib/format'
import { ACTIVE, MODE_LABEL, NEXT, deleteOrder, loadOrders, replaceOrders, setOrderStatus, statusLabel } from '../lib/orders'
import { TABLES, CUSTOM_TABLE, deleteReservation, loadReservations, setReservationStatus, tableById, toISO } from '../lib/reservations'
import { hasDb } from '../lib/supabase'
import * as db from '../lib/db'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowUpRight, Eye, EyeOff, Image as ImageIcon, Images, Info, Bike, CalendarDays, Gem, LayoutDashboard, LogOut, Megaphone, Nfc, Menu as MenuIcon, RotateCcw, Save, ShoppingBag, Tag, UtensilsCrossed } from 'lucide-react'
import { Isotype } from '../components/Logo'
import AdminClub from './AdminClub'
import AdminImages from './AdminImages'
import AdminCard from './AdminCard'
import { BannersEditor, MenuEditor, PromosEditor } from './AdminCatalog'
import { orderPoints, summaryForMember } from '../club/store'
import { Btn, Card, C, Divider, f, ImgInput, Inp, SaveError, Sel, SectionHeader, Toast, Toggle, Txt, base, useSaver } from './adminUi'

const PASS = 'lacan2025'
// Acceso libre por el momento. Poné true para volver a pedir la contraseña.
const REQUIRE_PASSWORD = false

// ═══════════════════════════════════════════════════════════
// SECTIONS
// ═══════════════════════════════════════════════════════════

// ── DASHBOARD ─────────────────────────────────────────────
function Dashboard({ data, setSection }) {
  const [newOrders, setNewOrders] = useState(() => (hasDb ? '…' : loadOrders().filter(o => o.status === 'nuevo').length))
  useEffect(() => {
    if (!hasDb) return
    db.listOrders().then((list) => setNewOrders(list.filter((o) => o.status === 'nuevo').length)).catch(() => setNewOrders('—'))
  }, [])
  const totalItems = Object.values(data.menu).reduce((a, c) => a + c.items.length, 0)
  const visibleMenu = Object.values(data.menu).reduce((a, c) => a + c.items.filter(i => i.visible !== false).length, 0)
  const visibleGallery = data.gallery.filter(p => p.visible !== false).length
  const stats = [
    { label: 'Platos en carta',   value: totalItems,       sub: `${visibleMenu} visibles`,               icon: UtensilsCrossed, section: 'menu' },
    { label: 'Fotos en galería',  value: data.gallery.length, sub: `${visibleGallery} visibles`,          icon: Images, section: 'galeria' },
    { label: 'Promos activas',    value: data.promos.filter(p => p.visible !== false).length, sub: 'en portada',   icon: Tag, section: 'promos' },
    { label: 'Productos sin foto', value: Object.values(data.menu).reduce((a, c) => a + c.items.filter(i => !i.image).length, 0), sub: 'gestor de imágenes', icon: ImageIcon, section: 'fotos' },
    { label: 'Pedidos nuevos',    value: newOrders, sub: 'delivery y take away', icon: Bike, section: 'pedidos' },
  ]
  const actions = [
    { icon: UtensilsCrossed, label: 'Editar precios de la carta',   sub: 'Actualizá precios, descripciones y badges',   section: 'menu' },
    { icon: Tag, label: 'Gestionar promos',           sub: 'Precios promocionales con fechas de vigencia', section: 'promos' },
    { icon: ImageIcon, label: 'Subir fotos de la carta', sub: 'Carga masiva con asociación automática',   section: 'fotos' },
    { icon: Images, label: 'Gestionar galería',           sub: 'Agregá, ocultá o eliminá fotos',              section: 'galeria' },
    { icon: Megaphone, label: 'Banners y portada',    sub: 'Hero, imágenes de secciones y banners',      section: 'portada' },
    { icon: Info, label: 'Información del local',      sub: 'Teléfono, horarios, pagos, redes',          section: 'info' },
  ]
  return (
    <div>
      <SectionHeader eyebrow="Panel de control" title="Bienvenido" subtitle={hasDb ? 'Todo lo que guardes acá se publica en la web al instante, desde cualquier dispositivo.' : 'Modo local: los cambios se guardan en este navegador.'} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 44 }}>
        {stats.map((s, i) => (
          <motion.button key={s.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
            onClick={() => setSection(s.section)}
            style={{ background: C.card, border: `1px solid ${C.border}`, borderTop: `2px solid ${C.gold}`, padding: '22px 18px', cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'border-color 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = C.gold}
            onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.borderTop = `2px solid ${C.gold}` }}>
            <div style={{ color: C.gold, marginBottom: 12 }}><s.icon size={22} strokeWidth={1.2} /></div>
            <div style={{ fontFamily: f.serif, fontSize: 38, color: C.gold, lineHeight: 1, marginBottom: 6 }}>{s.value}</div>
            <div style={{ fontFamily: f.sans, fontSize: 12, color: C.cream, marginBottom: 2 }}>{s.label}</div>
            <div style={{ fontFamily: f.sans, fontSize: 11, color: C.muted }}>{s.sub}</div>
          </motion.button>
        ))}
      </div>
      <p style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.25em', textTransform: 'uppercase', color: C.muted, marginBottom: 14 }}>Accesos rápidos</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10, marginBottom: 36 }}>
        {actions.map((a, i) => (
          <motion.button key={a.section} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 + i * 0.06 }}
            onClick={() => setSection(a.section)}
            style={{ background: C.card, border: `1px solid ${C.border}`, padding: '18px 20px', cursor: 'pointer', textAlign: 'left', width: '100%', display: 'flex', alignItems: 'flex-start', gap: 14, transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = C.gold; e.currentTarget.style.background = 'rgba(198,166,107,0.04)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.background = C.card }}>
            <span style={{ color: C.gold, marginTop: 1 }}><a.icon size={20} strokeWidth={1.2} /></span>
            <div>
              <div style={{ fontFamily: f.sans, fontSize: 13, fontWeight: 600, color: C.cream, marginBottom: 3 }}>{a.label}</div>
              <div style={{ fontFamily: f.sans, fontSize: 12, color: C.muted }}>{a.sub}</div>
            </div>
          </motion.button>
        ))}
      </div>
      <div style={{ background: 'rgba(198,166,107,0.04)', border: `1px solid rgba(198,166,107,0.18)`, borderLeft: `3px solid ${C.gold}`, padding: '16px 20px' }}>
        <p style={{ fontFamily: f.sans, fontSize: 13, color: C.subtle, lineHeight: 1.7 }}>
          <strong style={{ color: C.gold }}>Tip:</strong> {hasDb ? 'Conectado a Supabase. ' : 'Modo local: los cambios quedan sólo en este navegador. '}Presioná <strong style={{ color: C.cream }}>Guardar</strong> en cada sección para confirmar.
        </p>
      </div>
    </div>
  )
}

// ── GALERÍA EDITOR ────────────────────────────────────────
const GALLERY_CATS = ['Sushi', 'Combinados', 'Cocina', 'Ambiente']

function GaleriaEditor() {
  const { data, updateGallery } = useSite()
  const saver = useSaver()
  const [gallery, setGallery] = useState(() => JSON.parse(JSON.stringify(data.gallery)))
  const [adding, setAdding] = useState(false)
  const [newPhoto, setNewPhoto] = useState({ src: '', title: '', cat: 'Sushi' })

  const tog = (i) => { const g = [...gallery]; g[i] = { ...g[i], visible: !g[i].visible }; setGallery(g) }
  const del = (i) => setGallery(gallery.filter((_, j) => j !== i))
  const upd = (i, field, val) => { const g = [...gallery]; g[i] = { ...g[i], [field]: val }; setGallery(g) }
  const add = () => {
    if (!newPhoto.src.trim()) return
    setGallery([...gallery, { ...newPhoto, id: `g_${Date.now()}`, visible: true }])
    setNewPhoto({ src: '', title: '', cat: 'Sushi' }); setAdding(false)
  }

  return (
    <div>
      <SectionHeader eyebrow="Galería" title="Gestión de Fotos" subtitle="Agregá, ocultá o eliminá fotos. Las fotos marcadas como visibles aparecen en la galería pública."
        action={<Btn disabled={saver.saving} onClick={() => saver.run(() => updateGallery(gallery))}><Save size={14} style={{ verticalAlign: -2, marginRight: 8 }} />{saver.saving ? 'Guardando…' : 'Guardar galería'}</Btn>} />
      <SaveError error={saver.error} />

      <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, marginBottom: 24 }}>
        <span style={{ color: C.cream, fontWeight: 600 }}>{gallery.length}</span> fotos totales &nbsp;·&nbsp;
        <span style={{ color: C.gold, fontWeight: 600 }}>{gallery.filter(p => p.visible !== false).length}</span> visibles
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
        {gallery.map((photo, i) => (
          <motion.div key={photo.id} layout style={{ background: C.card, border: `1px solid ${photo.visible !== false ? C.border : 'rgba(255,255,255,0.04)'}`, overflow: 'hidden', opacity: photo.visible !== false ? 1 : 0.45, transition: 'all 0.25s' }}>
            <div style={{ position: 'relative', height: 160, overflow: 'hidden' }}>
              <img src={photo.src} alt={photo.title} onError={e => e.target.style.display = 'none'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <div style={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: 6 }}>
                <button onClick={() => tog(i)} style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '5px 10px', border: 'none', cursor: 'pointer', background: photo.visible !== false ? 'rgba(74,222,128,0.85)' : 'rgba(239,68,68,0.85)', color: '#fff' }}>
                  {photo.visible !== false ? '● Vis' : '○ Oct'}
                </button>
                <button onClick={() => del(i)} style={{ background: 'rgba(239,68,68,0.85)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 16, padding: '5px 9px', lineHeight: 1 }}>×</button>
              </div>
            </div>
            <div style={{ padding: '12px 14px' }}>
              <input value={photo.title} onChange={e => upd(i, 'title', e.target.value)} placeholder="Título de la foto"
                onFocus={e => e.target.style.borderColor = C.gold} onBlur={e => e.target.style.borderColor = C.border}
                style={{ ...base, fontSize: 12, marginBottom: 8 }} />
              <select value={photo.cat} onChange={e => upd(i, 'cat', e.target.value)}
                onFocus={e => e.target.style.borderColor = C.gold} onBlur={e => e.target.style.borderColor = C.border}
                style={{ ...base, fontSize: 11, padding: '7px 10px', cursor: 'pointer', background: '#0d0d0d' }}>
                {GALLERY_CATS.map(c => <option key={c} value={c} style={{ background: '#111' }}>{c}</option>)}
              </select>
            </div>
          </motion.div>
        ))}
      </div>

      <div style={{ marginTop: 16 }}>
        <AnimatePresence>
          {adding ? (
            <motion.div key="form" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              style={{ background: C.card, border: `1px solid ${C.gold}`, borderTop: `2px solid ${C.gold}`, padding: '24px 20px' }}>
              <p style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.gold, marginBottom: 18 }}>Nueva foto</p>
              <ImgInput label="Imagen" value={newPhoto.src} onChange={v => setNewPhoto(p => ({ ...p, src: v }))} folder="galeria" />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Inp label="Título" value={newPhoto.title} onChange={e => setNewPhoto(p => ({ ...p, title: e.target.value }))} placeholder="Ej: Niguiris" />
                <Sel label="Categoría" value={newPhoto.cat} onChange={e => setNewPhoto(p => ({ ...p, cat: e.target.value }))} options={GALLERY_CATS.map(c => ({ value: c, label: c }))} />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <Btn onClick={add}>Agregar foto</Btn>
                <Btn variant="ghost" onClick={() => setAdding(false)}>Cancelar</Btn>
              </div>
            </motion.div>
          ) : (
            <button onClick={() => setAdding(true)} style={{ width: '100%', background: 'transparent', border: `1px dashed rgba(198,166,107,0.22)`, color: C.gold, padding: '14px', fontFamily: f.sans, fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', cursor: 'pointer', transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(198,166,107,0.05)'; e.currentTarget.style.borderColor = C.gold }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(198,166,107,0.22)' }}>
              + Agregar foto a la galería
            </button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ── IMÁGENES DEL SITIO ─────────────────────────────────────
function ImagenesEditor() {
  const { data, updateImages } = useSite()
  const saver = useSaver()
  const [imgs, setImgs] = useState({ ...data.images })
  const set = (k, v) => setImgs(i => ({ ...i, [k]: v }))
  const changed = Object.keys(imgs).filter((k) => (imgs[k] || '') !== (data.images[k] || ''))
  const dirty = changed.length > 0
  const save = () => {
    const replaced = changed.filter((k) => data.images[k])
    if (replaced.length && !confirm(`Vas a reemplazar ${replaced.length === 1 ? '1 imagen' : `${replaced.length} imágenes`} del sitio. ¿Continuar?`)) return
    saver.run(() => updateImages(imgs))
  }
  const labels = {
    experience1: 'Experiencia 01: Sushi Art', experience2: 'Experiencia 02: Combinados', experience3: 'Experiencia 03: Cocina japonesa',
    combinados: 'Sección Combinados', reservas: 'Sección Reservas', nosotros: 'Página Nosotros y Joakina Club',
  }
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
        <p style={{ fontFamily: f.sans, fontSize: 13, color: C.muted, maxWidth: 560, lineHeight: 1.6 }}>{hasDb ? 'Subí una foto o pegá una URL. Se achican solas para cargar rápido en celulares.' : 'Pegá la URL de cada imagen.'} Usá fotos horizontales de al menos 1600 px de ancho.</p>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {dirty && <span style={{ fontFamily: f.sans, fontSize: 12, color: C.gold }}>Cambios sin guardar</span>}
          <Btn disabled={saver.saving || !dirty} onClick={save}><Save size={14} style={{ verticalAlign: -2, marginRight: 8 }} />{saver.saving ? 'Guardando…' : 'Guardar portada'}</Btn>
        </div>
      </div>
      <SaveError error={saver.error} />

      <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
        <div style={{ position: 'relative', aspectRatio: '16 / 7', background: '#0d0d0d' }}>
          {imgs.hero && <img src={imgs.hero} alt="Vista previa de la portada" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(8,8,8,0.88), rgba(8,8,8,0.15) 70%)' }} />
          <div style={{ position: 'absolute', left: '6%', bottom: '14%', maxWidth: '55%' }}>
            <p style={{ fontFamily: f.sans, fontSize: 10, letterSpacing: '0.3em', textTransform: 'uppercase', color: C.gold, marginBottom: 8 }}>Vista previa · portada</p>
            <p style={{ fontFamily: f.serif, fontSize: 'clamp(22px, 3.4vw, 40px)', color: C.cream, lineHeight: 1.05 }}>Joakina <em style={{ color: C.gold }}>Sushi Art</em></p>
          </div>
        </div>
        <div style={{ padding: '18px 20px 0' }}>
          <ImgInput label="Imagen de portada (hero)" value={imgs.hero || ''} onChange={v => set('hero', v)} folder="portada" preview={false} />
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 14 }}>
        {Object.entries(labels).map(([k, l]) => (
          <Card key={k} style={{ padding: '16px 16px 0' }}><ImgInput label={l} value={imgs[k] || ''} onChange={v => set(k, v)} folder="portada" /></Card>
        ))}
      </div>
    </div>
  )
}

function PortadaEditor() {
  const [tab, setTab] = useState('banners')
  return (
    <div>
      <SectionHeader eyebrow="Home" title="Banners y portada" subtitle="Todo lo que se ve en la portada: la imagen principal, las imágenes de cada sección y los banners debajo del hero." />
      <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, marginBottom: 26 }}>
        {[['banners', 'Banners'], ['portada', 'Portada e imágenes']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} style={{ fontFamily: f.sans, fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: tab === k ? C.gold : C.muted, background: 'none', border: 'none', borderBottom: tab === k ? `2px solid ${C.gold}` : '2px solid transparent', padding: '13px 18px', cursor: 'pointer', marginBottom: -1 }}>{l}</button>
        ))}
      </div>
      {tab === 'banners' ? <BannersEditor embedded /> : <ImagenesEditor />}
    </div>
  )
}

// ── JOAKINA CLUB (visibilidad) ─────────────────────────────
function ClubAdminSection() {
  const { data, updateInfo } = useSite()
  const saver = useSaver()
  const visible = data.info.clubVisible === true
  const toggle = () => {
    const next = !visible
    if (!confirm(next ? '¿Publicar Joakina Club? Los clientes van a poder registrarse y sumar puntos.' : '¿Ocultar Joakina Club? La web va a mostrar «Próximamente». No se borra ningún dato.')) return
    saver.run(() => updateInfo({ ...data.info, clubVisible: next }))
  }
  return (
    <div>
      <Card accent style={{ marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ maxWidth: 560 }}>
          <p style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.gold, marginBottom: 6 }}>Visibilidad en la web</p>
          <p style={{ fontFamily: f.serif, fontSize: 24, color: C.cream, marginBottom: 6 }}>{visible ? 'Joakina Club está publicado' : 'Joakina Club muestra «Próximamente»'}</p>
          <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, lineHeight: 1.6 }}>{visible ? 'Los clientes ven el club, se registran y suman puntos en sus pedidos.' : 'La sección pública, el aviso de la portada y los puntos del checkout están ocultos. Socios, puntos y configuración se conservan.'}</p>
          <SaveError error={saver.error} />
        </div>
        <Toggle on={visible} onClick={toggle} labels={['● Publicado', '○ Próximamente']} title="Mostrar u ocultar Joakina Club" />
      </Card>
      <AdminClub />
    </div>
  )
}

// ── INFO DEL LOCAL ─────────────────────────────────────────
const WEEK = [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles'], [4, 'Jueves'], [5, 'Viernes'], [6, 'Sábado'], [0, 'Domingo']]

function HoursEditor() {
  const { data, updateHours } = useSite()
  const saver = useSaver()
  const [hours, setHours] = useState(() => WEEK.map(([d]) => data.businessHours.find((h) => h.weekday === d) ?? { weekday: d, closed: true, opens: '', closes: '' }))
  const set = (d, field, value) => setHours((list) => list.map((h) => (h.weekday === d ? { ...h, [field]: value } : h)))
  const save = () => {
    const bad = hours.find((h) => !h.closed && (!h.opens || !h.closes))
    if (bad) return saver.run(() => { throw new Error(`Completá el horario del ${WEEK.find(([d]) => d === bad.weekday)[1]} o marcalo cerrado.`) })
    return saver.run(() => updateHours(hours))
  }
  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <p style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.gold }}>Horario de atención</p>
        <Btn small disabled={saver.saving} onClick={save}>{saver.saving ? 'Guardando…' : 'Guardar horarios'}</Btn>
      </div>
      <SaveError error={saver.error} />
      {WEEK.map(([d, name]) => {
        const h = hours.find((x) => x.weekday === d)
        return (
          <div key={d} style={{ display: 'grid', gridTemplateColumns: '84px auto minmax(0,1fr) minmax(0,1fr)', gap: 8, alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontFamily: f.sans, fontSize: 13, color: C.cream }}>{name}</span>
            <Toggle on={!h.closed} onClick={() => set(d, 'closed', !h.closed)} labels={['Abierto', 'Cerrado']} />
            <input type="time" value={h.opens} disabled={h.closed} onChange={(e) => set(d, 'opens', e.target.value)} aria-label={`${name}: abre`} style={{ ...base, padding: '9px 8px', opacity: h.closed ? 0.3 : 1, colorScheme: 'dark' }} />
            <input type="time" value={h.closes} disabled={h.closed} onChange={(e) => set(d, 'closes', e.target.value)} aria-label={`${name}: cierra`} style={{ ...base, padding: '9px 8px', opacity: h.closed ? 0.3 : 1, colorScheme: 'dark' }} />
          </div>
        )
      })}
      <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, lineHeight: 1.6, marginTop: 8 }}>Se muestra en la web agrupado (ej. «Martes a Domingo»). Los días cerrados no se pueden reservar. Si cierra después de medianoche, poné la hora real de cierre (ej. 00:30).</p>
    </Card>
  )
}

function InfoEditor() {
  const { data, updateInfo } = useSite()
  const saver = useSaver()
  const [info, setInfo] = useState({ ...data.info })
  const set = (k, v) => setInfo(i => ({ ...i, [k]: v }))
  return (
    <div>
      <SectionHeader eyebrow="Información" title="Datos del Local" subtitle="Esta info aparece en el footer, página de contacto, pedidos y botones de WhatsApp."
        action={<Btn disabled={saver.saving} onClick={() => saver.run(() => updateInfo(info))}><Save size={14} style={{ verticalAlign: -2, marginRight: 8 }} />{saver.saving ? 'Guardando…' : 'Guardar info'}</Btn>} />
      <SaveError error={saver.error} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
        <Card>
          <p style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.gold, marginBottom: 18 }}>Datos de contacto</p>
          <Inp label="Dirección" value={info.address} onChange={e => set('address', e.target.value)} />
          <Inp label="Teléfono (display)" value={info.phone} onChange={e => set('phone', e.target.value)} placeholder="11 3123-1586" />
          <Inp label="WhatsApp (solo números, con código de país)" value={info.whatsapp} onChange={e => set('whatsapp', e.target.value.replace(/\D/g, ''))} placeholder="541131231586" />
          <Inp label="Link Google Maps" value={info.mapsUrl} onChange={e => set('mapsUrl', e.target.value)} mono />
        </Card>
        <Card>
          <p style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.gold, marginBottom: 18 }}>Redes sociales</p>
          <Inp label="Instagram (solo el usuario, sin @)" value={info.instagram} onChange={e => set('instagram', e.target.value)} placeholder="joakinasushi" />
          <Inp label="Facebook (URL completa)" value={info.facebook} onChange={e => set('facebook', e.target.value)} placeholder="https://facebook.com/..." />
        </Card>
        <Card>
          <p style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.gold, marginBottom: 18 }}>Pagos y reservas</p>
          <Inp label="Medios de pago (separados por coma)" value={info.payments} onChange={e => set('payments', e.target.value)} placeholder="Efectivo, Débito, Transferencia" hint={hasDb ? 'El servidor sólo acepta pedidos con estos medios.' : undefined} />
          <Inp label="Aclaración de pago" value={info.paymentNote ?? ''} onChange={e => set('paymentNote', e.target.value)} placeholder="No se acepta tarjeta de crédito." />
          <Txt label="Horarios de reserva (separados por coma)" value={info.reservationTimes} onChange={e => set('reservationTimes', e.target.value)} rows={3} />
          {hasDb && (
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontFamily: f.sans, fontSize: 13, color: C.subtle, cursor: 'pointer' }}>
              <input type="checkbox" checked={info.reservationAutoConfirm !== false} onChange={e => set('reservationAutoConfirm', e.target.checked)} style={{ accentColor: C.gold }} />
              Confirmar automáticamente las reservas de la web
            </label>
          )}
        </Card>
      </div>
      <Divider label="Horarios" />
      <HoursEditor />
    </div>
  )
}

// ═══════════════════════════════════════════════════════════
// MAIN ADMIN
// ═══════════════════════════════════════════════════════════

// ── DELIVERY Y TAKE AWAY ──────────────────────────────────
const MODE_FILTERS = [['todos', 'Todos'], ['delivery', 'Delivery'], ['retiro', 'Take away']]
const STATE_FILTERS = [['activos', 'Activos'], ['entregado', 'Entregados'], ['cancelado', 'Cancelados'], ['todos', 'Todos']]

function Chip({ on, onClick, children }) {
  return (
    <button onClick={onClick} style={{ fontFamily: f.sans, fontSize: 11, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', padding: '10px 16px', border: `1px solid ${on ? C.gold : C.border}`, color: on ? C.gold : C.muted, background: 'transparent', cursor: 'pointer' }}>{children}</button>
  )
}

/** Pedidos: con Supabase se leen de la base y se actualizan solos (realtime + cada 30 s). */
function useOrders() {
  const [orders, setOrders] = useState(() => (hasDb ? [] : loadOrders()))
  const [state, setState] = useState({ loading: hasDb, error: '' })
  const refresh = useCallback(async () => {
    if (!hasDb) { setOrders(loadOrders()); return }
    try {
      const list = await db.listOrders()
      setOrders(list)
      replaceOrders(list) // Joakina Club acredita puntos con los pedidos entregados
      setState({ loading: false, error: '' })
    } catch (e) { setState({ loading: false, error: e.message }) }
  }, [])
  useEffect(() => {
    if (!hasDb) return undefined
    const first = setTimeout(refresh, 0)
    const off = db.subscribe('orders', refresh)
    const timer = setInterval(refresh, 30000)
    return () => { clearTimeout(first); off(); clearInterval(timer) }
  }, [refresh])
  const act = async (local, remote) => {
    try {
      if (hasDb) { await remote(); await refresh() } else setOrders(local())
    } catch (e) { setState((s) => ({ ...s, error: e.message })) }
  }
  return { orders, ...state, refresh, act }
}

function OrdersList() {
  const { orders, loading, error, refresh, act } = useOrders()
  const [mode, setMode] = useState('todos')
  const [state, setState] = useState('activos')
  const when = (iso) => new Date(iso).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  const count = (s) => orders.filter((o) => o.status === s).length
  const todayKey = new Date().toDateString()
  const todaySales = orders.filter((o) => o.status !== 'cancelado' && new Date(o.createdAt).toDateString() === todayKey).reduce((sum, o) => sum + o.total, 0)
  const changeStatus = (id, status) => act(() => setOrderStatus(id, status), () => db.setOrderStatus(id, status))
  const remove = (id) => act(() => deleteOrder(id), () => db.deleteOrder(id))

  const shown = orders
    .filter((o) => (mode === 'todos' || o.mode === mode) && (state === 'todos' ? true : state === 'activos' ? ACTIVE.includes(o.status) : o.status === state))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const tiles = [['Nuevos', count('nuevo')], ['Preparando', count('preparando')], ['Listos / en camino', count('listo')], ['Ventas de hoy', formatPrice(todaySales)]]

  return (
    <div>
      <SaveError error={error} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 28 }}>
        {tiles.map(([label, value]) => (
          <div key={label} style={{ background: C.card, border: `1px solid ${C.border}`, borderTop: `2px solid ${C.gold}`, padding: '16px 16px' }}>
            <div style={{ fontFamily: f.serif, fontSize: 32, color: C.gold, lineHeight: 1 }}>{value}</div>
            <div style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, marginTop: 6 }}>{label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        {MODE_FILTERS.map(([k, l]) => <Chip key={k} on={mode === k} onClick={() => setMode(k)}>{l}</Chip>)}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22, alignItems: 'center' }}>
        {STATE_FILTERS.map(([k, l]) => <Chip key={k} on={state === k} onClick={() => setState(k)}>{l}</Chip>)}
        <Btn small variant="ghost" onClick={refresh}>Actualizar</Btn>
        {hasDb && <span style={{ fontFamily: f.sans, fontSize: 11, color: C.muted }}>● En vivo</span>}
      </div>

      {loading && <Card><p style={{ fontFamily: f.sans, fontSize: 13, color: C.muted }}>Cargando pedidos…</p></Card>}
      {!loading && shown.length === 0 && <Card><p style={{ fontFamily: f.sans, fontSize: 13, color: C.muted }}>No hay pedidos en esta vista. Los pedidos hechos desde la web aparecen acá.</p></Card>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {shown.map((o) => {
          const closed = o.status === 'entregado' || o.status === 'cancelado'
          return (
            <div key={o.id} data-order={o.code} style={{ background: C.card, border: `1px solid ${C.border}`, borderLeft: `3px solid ${o.status === 'cancelado' ? 'rgba(255,255,255,0.1)' : C.gold}`, padding: '16px 18px', opacity: closed ? 0.62 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'baseline', marginBottom: 6 }}>
                <div style={{ fontFamily: f.serif, fontSize: 22, color: C.cream }}>{o.code} <span style={{ fontFamily: f.sans, fontSize: 12, color: C.muted }}>· {when(o.createdAt)}</span></div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <span style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', padding: '4px 9px', border: `1px solid ${C.border}`, color: C.cream }}>{MODE_LABEL[o.mode]}</span>
                  {o.memberId && <span style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', padding: '4px 9px', border: `1px solid ${C.gold}`, color: C.gold }}>Club</span>}
                  <span style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', padding: '4px 9px', background: o.status === 'cancelado' ? 'rgba(239,68,68,0.12)' : 'rgba(198,166,107,0.16)', color: o.status === 'cancelado' ? C.danger : C.gold }}>{statusLabel(o.status, o.mode)}</span>
                </div>
              </div>
              <div style={{ fontFamily: f.sans, fontSize: 13, color: C.subtle, lineHeight: 1.6, marginBottom: 10 }}>
                <b style={{ color: C.cream, fontWeight: 600 }}>{o.customer.name}</b> · <a href={`tel:${o.customer.phone}`} style={{ color: C.gold }}>{o.customer.phone}</a>
                {o.mode === 'delivery' && o.customer.address && <><br />Dirección: {o.customer.address}</>}
                <br />Pago: {o.payment}
                {o.memberId && <><br />Socio Joakina Club: {summaryForMember(o.memberId)?.member.number ?? 'socio de otro navegador'} · {o.status === 'entregado' ? `${orderPoints(o.id).toLocaleString('es-AR')} puntos acreditados` : 'suma puntos al marcar Entregado'}</>}
                {o.notes && <><br />Nota: {o.notes}</>}
              </div>
              <ul style={{ listStyle: 'none', borderTop: `1px solid ${C.border}`, padding: '8px 0', marginBottom: 8 }}>
                {o.items.map((i, idx) => (
                  <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontFamily: f.sans, fontSize: 13, color: C.cream, padding: '3px 0' }}>
                    <span>{i.qty}× {[i.name, i.units, i.option].filter(Boolean).join(' · ')}</span><span style={{ color: C.muted }}>{formatPrice(i.price * i.qty)}</span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ fontFamily: f.sans, fontSize: 12, color: C.muted }}>
                  {o.mode === 'delivery' && (o.toCoordinate ? 'Envío a coordinar' : `Envío ${o.fee ? formatPrice(o.fee) : 'gratis'}`)}
                </div>
                <div style={{ fontFamily: f.serif, fontSize: 24, color: C.gold }}>{formatPrice(o.total)}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                {NEXT[o.status] && <Btn small onClick={() => changeStatus(o.id, NEXT[o.status])}>Pasar a {statusLabel(NEXT[o.status], o.mode)}</Btn>}
                {!closed && <Btn small variant="danger" onClick={() => changeStatus(o.id, 'cancelado')}>Cancelar</Btn>}
                {closed && <Btn small variant="outline" onClick={() => changeStatus(o.id, 'nuevo')}>Reabrir</Btn>}
                <Btn small variant="ghost" onClick={() => { if (confirm('¿Eliminar este pedido?')) remove(o.id) }}>Eliminar</Btn>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ServiceConfig() {
  const { data, updateService } = useSite()
  const saver = useSaver()
  const [cfg, setCfg] = useState(() => JSON.parse(JSON.stringify(data.service)))
  const set = (mode, field) => (e) => setCfg((c) => ({ ...c, [mode]: { ...c[mode], [field]: e.target.value } }))
  const toggle = (mode) => setCfg((c) => ({ ...c, [mode]: { ...c[mode], enabled: !c[mode].enabled } }))

  const Switch = ({ mode }) => (
    <button onClick={() => toggle(mode)} aria-pressed={cfg[mode].enabled} style={{ fontFamily: f.sans, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '9px 14px', border: 'none', cursor: 'pointer', background: cfg[mode].enabled ? 'rgba(74,222,128,0.12)' : 'rgba(239,68,68,0.12)', color: cfg[mode].enabled ? '#4ade80' : '#ef4444' }}>
      {cfg[mode].enabled ? '● Activado' : '○ Desactivado'}
    </button>
  )

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 20 }}>
        <Btn disabled={saver.saving} onClick={() => saver.run(() => updateService(cfg))}><Save size={14} style={{ verticalAlign: -2, marginRight: 8 }} />{saver.saving ? 'Guardando…' : 'Guardar configuración'}</Btn>
      </div>
      <SaveError error={saver.error} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <p style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.gold }}>Delivery</p>
            <Switch mode="delivery" />
          </div>
          <Inp label="Tiempo estimado" value={cfg.delivery.minutes} onChange={set('delivery', 'minutes')} placeholder="Ej: 40 a 60 min" />
          <Inp label="Costo de envío ($)" value={cfg.delivery.fee} onChange={set('delivery', 'fee')} placeholder="Vacío = a coordinar" hint="Si lo dejás vacío, el cliente ve «A coordinar». Con 0 el envío es gratis." />
          <Inp label="Envío gratis desde ($)" value={cfg.delivery.freeFrom} onChange={set('delivery', 'freeFrom')} placeholder="Ej: 80000" />
          <Inp label="Pedido mínimo ($)" value={cfg.delivery.minOrder} onChange={set('delivery', 'minOrder')} placeholder="Ej: 30000" />
          <Txt label="Zonas de entrega y aclaraciones" value={cfg.delivery.note} onChange={set('delivery', 'note')} rows={3} placeholder="Se muestra al cliente en el pedido." />
        </Card>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <p style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.gold }}>Take away</p>
            <Switch mode="retiro" />
          </div>
          <Inp label="Tiempo estimado" value={cfg.retiro.minutes} onChange={set('retiro', 'minutes')} placeholder="Ej: 20 a 30 min" />
          <Txt label="Aclaración de retiro" value={cfg.retiro.note} onChange={set('retiro', 'note')} rows={3} placeholder="Ej: Retiro por la puerta principal." />
          <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, lineHeight: 1.6 }}>Si desactivás una modalidad, el cliente ya no puede elegirla. Si desactivás las dos, la web avisa que los pedidos están pausados.</p>
        </Card>
      </div>
    </div>
  )
}

function PedidosEditor() {
  const [tab, setTab] = useState('pedidos')
  return (
    <div>
      <SectionHeader eyebrow="Pedidos online" title="Delivery y Take Away"
        subtitle="Los pedidos de la web llegan acá. Demo: se ven sólo en este navegador. Con una base de datos real los verías todos, desde cualquier dispositivo." />
      <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, marginBottom: 28 }}>
        {[['pedidos', 'Pedidos'], ['config', 'Configuración']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} style={{ fontFamily: f.sans, fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: tab === k ? C.gold : C.muted, background: 'none', border: 'none', borderBottom: tab === k ? `2px solid ${C.gold}` : '2px solid transparent', padding: '13px 18px', cursor: 'pointer', marginBottom: -1 }}>{l}</button>
        ))}
      </div>
      {tab === 'pedidos' ? <OrdersList /> : <ServiceConfig />}
    </div>
  )
}

// ── RESERVAS ──────────────────────────────────────────────
const RES_STATUS = { pendiente: 'Pendiente', confirmada: 'Confirmada', cancelada: 'Cancelada', completada: 'Completada' }
const ALL_TABLES = [...TABLES, CUSTOM_TABLE]
const EMPTY_RES = () => ({ date: toISO(new Date()), time: '20:00', tableId: 'M1', party: 2, name: '', phone: '', notes: '', status: 'confirmada' })

function ReservationForm({ initial, times, onSave, onCancel, title }) {
  const [r, setR] = useState(initial)
  const saver = useSaver()
  const set = (k) => (e) => setR((v) => ({ ...v, [k]: e.target.value }))
  const timeOptions = Array.from(new Set([...times, r.time])).filter(Boolean)
  return (
    <Card accent style={{ padding: '20px 20px', marginBottom: 10 }}>
      <p style={{ fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.gold, marginBottom: 14 }}>{title}</p>
      <SaveError error={saver.error} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        <Inp type="date" label="Fecha" value={r.date} onChange={set('date')} />
        <Sel label="Horario" value={r.time} onChange={set('time')} options={timeOptions} />
        <Sel label="Mesa" value={r.tableId} onChange={set('tableId')} options={ALL_TABLES.map((t) => ({ value: t.id, label: `${t.label} (${t.seats})` }))} />
        <Inp type="number" label="Personas" value={String(r.party)} onChange={set('party')} />
        <Inp label="Nombre" value={r.name} onChange={set('name')} />
        <Inp label="Teléfono" value={r.phone} onChange={set('phone')} />
      </div>
      <Inp label="Observaciones" value={r.notes} onChange={set('notes')} />
      <div style={{ display: 'flex', gap: 10 }}>
        <Btn disabled={saver.saving} onClick={async () => { if (await saver.run(() => onSave(r))) onCancel() }}>{saver.saving ? 'Guardando…' : 'Guardar'}</Btn>
        <Btn variant="ghost" onClick={onCancel}>Cancelar</Btn>
      </div>
      <p style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, marginTop: 10 }}>El servidor no permite superponer reservas en la misma mesa ni duplicar un teléfono en el mismo horario.</p>
    </Card>
  )
}

function ReservasEditor() {
  const { data: { info } } = useSite()
  const times = info.reservationTimes.split(',').map((t) => t.trim()).filter(Boolean)
  const [list, setList] = useState(() => (hasDb ? [] : loadReservations()))
  const [state, setState] = useState({ loading: hasDb, error: '' })
  const [filter, setFilter] = useState('proximas')
  const [editing, setEditing] = useState(null) // id, 'new' o null

  const refresh = useCallback(async () => {
    if (!hasDb) { setList(loadReservations()); return }
    try { setList(await db.listReservations()); setState({ loading: false, error: '' }) }
    catch (e) { setState({ loading: false, error: e.message }) }
  }, [])
  useEffect(() => {
    if (!hasDb) return undefined
    const first = setTimeout(refresh, 0)
    const off = db.subscribe('reservations', refresh)
    const timer = setInterval(refresh, 60000)
    return () => { clearTimeout(first); off(); clearInterval(timer) }
  }, [refresh])

  const act = async (local, remote) => {
    try { if (hasDb) { await remote(); await refresh() } else setList(local()) }
    catch (e) { setState((s) => ({ ...s, error: e.message })) }
  }
  const setStatus = (r, status) => act(() => setReservationStatus(r.id, status), () => db.updateReservation(r.id, { status }))

  const today = toISO(new Date())
  const shown = list
    .filter((r) => filter === 'todas' || (filter === 'pendientes' ? r.status === 'pendiente' : r.date >= today))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
  const active = shown.filter((r) => r.status === 'confirmada').length
  const pending = list.filter((r) => r.status === 'pendiente').length
  const fmt = (iso) => { const t = new Date(`${iso}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }); return t.charAt(0).toUpperCase() + t.slice(1) }

  return (
    <div>
      <SectionHeader eyebrow="Reservas" title="Reservas de mesas"
        subtitle={hasDb ? 'Todas las reservas de la web, en vivo. Podés confirmarlas, modificarlas, cancelarlas o cargar una nueva (por teléfono, por ejemplo).' : 'Demo: muestra las reservas hechas desde la web en este navegador.'}
        action={<div style={{ display: 'flex', gap: 8 }}>{hasDb && <Btn onClick={() => setEditing('new')}>+ Nueva reserva</Btn>}<Btn variant="outline" onClick={refresh}>Actualizar</Btn></div>} />
      <SaveError error={state.error} />
      {editing === 'new' && <ReservationForm title="Nueva reserva" initial={EMPTY_RES()} times={times} onSave={(r) => db.adminCreateReservation(r).then(refresh)} onCancel={() => setEditing(null)} />}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        {[['proximas', 'Próximas'], ...(hasDb ? [['pendientes', `Pendientes${pending ? ` (${pending})` : ''}`]] : []), ['todas', 'Todas']].map(([k, l]) => (
          <Chip key={k} on={filter === k} onClick={() => setFilter(k)}>{l}</Chip>
        ))}
        <span style={{ fontFamily: f.sans, fontSize: 12, color: C.muted, marginLeft: 8 }}><b style={{ color: C.cream }}>{active}</b> confirmadas · {shown.length} en la lista</span>
      </div>
      {state.loading && <Card><p style={{ fontFamily: f.sans, fontSize: 13, color: C.muted }}>Cargando reservas…</p></Card>}
      {!state.loading && shown.length === 0 && <Card><p style={{ fontFamily: f.sans, fontSize: 13, color: C.muted }}>No hay reservas en esta vista.</p></Card>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {shown.map((r) => {
          const live = r.status === 'confirmada' || r.status === 'pendiente'
          if (editing === r.id) {
            return <ReservationForm key={r.id} title={`Modificar ${r.code}`} initial={r} times={times} onSave={(v) => db.updateReservation(r.id, v).then(refresh)} onCancel={() => setEditing(null)} />
          }
          return (
            <div key={r.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderLeft: `3px solid ${r.status === 'pendiente' ? '#facc15' : live ? C.gold : 'rgba(255,255,255,0.08)'}`, padding: '16px 18px', opacity: live ? 1 : 0.55 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
                <div style={{ fontFamily: f.serif, fontSize: 22, color: C.cream }}>{fmt(r.date)} · {r.time} hs</div>
                <div style={{ fontFamily: f.sans, fontSize: 11, color: C.gold, letterSpacing: '0.14em' }}>{r.code} · {RES_STATUS[r.status] ?? r.status}{r.source === 'admin' ? ' · cargada en el panel' : ''}</div>
              </div>
              <div style={{ fontFamily: f.sans, fontSize: 13, color: C.subtle, margin: '6px 0 12px', lineHeight: 1.6 }}>
                <b style={{ color: C.cream, fontWeight: 600 }}>{r.name}</b> · {r.party} personas · {tableById(r.tableId)?.label ?? r.tableId} · <a href={`tel:${r.phone}`} style={{ color: C.gold }}>{r.phone}</a>
                {r.notes && <><br />Nota: {r.notes}</>}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {r.status === 'pendiente' && <Btn small onClick={() => setStatus(r, 'confirmada')}>Confirmar</Btn>}
                {hasDb && r.status === 'confirmada' && <Btn small variant="outline" onClick={() => setStatus(r, 'completada')}>Marcar completada</Btn>}
                {live && <Btn small variant="danger" onClick={() => setStatus(r, 'cancelada')}>Cancelar</Btn>}
                {!live && <Btn small variant="outline" onClick={() => setStatus(r, 'confirmada')}>Reactivar</Btn>}
                {hasDb && <Btn small variant="ghost" onClick={() => setEditing(r.id)}>Modificar</Btn>}
                <Btn small variant="ghost" onClick={() => { if (confirm('¿Eliminar esta reserva?')) act(() => deleteReservation(r.id), () => db.deleteReservation(r.id)) }}>Eliminar</Btn>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const NAV = [
  { id: 'dashboard', label: 'Dashboard',    icon: LayoutDashboard },
  { id: 'menu',      label: 'Carta Salón', icon: UtensilsCrossed },
  { id: 'delivery',  label: 'Pedido delivery o take away',  icon: ShoppingBag },
  { id: 'promos',    label: 'Promos',       icon: Tag },
  { id: 'fotos',     label: 'Gestor de imágenes', icon: ImageIcon },
  { id: 'portada',   label: 'Banners y portada',  icon: Megaphone },
  { id: 'galeria',   label: 'Galería',      icon: Images },
  { id: 'pedidos',   label: 'Delivery / Take Away', icon: Bike },
  { id: 'club',      label: 'Joakina Club', icon: Gem },
  { id: 'card',      label: 'Digital Card / NFC', icon: Nfc },
  { id: 'reservas',  label: 'Reservas',     icon: CalendarDays },
  { id: 'info',      label: 'Información',  icon: Info },
]

function AdminPanel({ onLogout }) {
  const { data, toastVisible, resetAll, status, reload } = useSite()
  const [section, setSectionState] = useState('dashboard')
  // El gestor de imágenes queda montado una vez abierto: cambiar de sección no pierde la cola ni corta la subida.
  const [imagesOpened, setImagesOpened] = useState(false)
  const setSection = (id) => { if (id === 'fotos') setImagesOpened(true); setSectionState(id) }
  // Con Supabase no se edita hasta tener los datos reales (para no pisar la base con datos viejos).
  const loadingData = hasDb && status !== 'ready'
  const [sideOpen, setSideOpen] = useState(false)

  const SECTIONS = {
    dashboard: <Dashboard data={data} setSection={setSection} />,
    menu:      <MenuEditor key="menu" channel="menu" />,
    delivery:  <MenuEditor key="delivery" channel="delivery" />,
    promos:    <PromosEditor />,
    fotos:     null,
    portada:   <PortadaEditor />,
    galeria:   <GaleriaEditor />,
    pedidos:   <PedidosEditor />,
    club:      <ClubAdminSection />,
    card:      <AdminCard />,
    reservas:  <ReservasEditor />,
    info:      <InfoEditor />,
  }

  const Sidebar = () => (
    <div style={{ width: 220, flexShrink: 0, background: C.bg, borderRight: `1px solid ${C.border}`, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Brand */}
      <div style={{ padding: '28px 20px 20px', borderBottom: `1px solid ${C.border}` }}>
        <div style={{ fontFamily: f.serif, fontSize: 16, color: C.cream, letterSpacing: '0.1em', lineHeight: 1.2 }}>JOAKINA SUSHI</div>
        <div style={{ fontFamily: f.sans, fontSize: 10, color: C.gold, letterSpacing: '0.2em', textTransform: 'uppercase', marginTop: 4 }}>Panel Admin</div>
      </div>
      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 0' }}>
        {NAV.map(n => (
          <button key={n.id} onClick={() => { setSection(n.id); setSideOpen(false) }} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '11px 20px', background: section === n.id ? 'rgba(198,166,107,0.08)' : 'transparent', border: 'none', borderLeft: `3px solid ${section === n.id ? C.gold : 'transparent'}`, color: section === n.id ? C.gold : C.muted, fontFamily: f.sans, fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s' }}
            onMouseEnter={e => { if (section !== n.id) { e.currentTarget.style.color = C.cream; e.currentTarget.style.background = 'rgba(255,255,255,0.03)' } }}
            onMouseLeave={e => { if (section !== n.id) { e.currentTarget.style.color = C.muted; e.currentTarget.style.background = 'transparent' } }}>
            <n.icon size={17} strokeWidth={1.3} />
            {n.label}
          </button>
        ))}
      </nav>
      {/* Footer */}
      <div style={{ padding: '16px 20px', borderTop: `1px solid ${C.border}` }}>
        <a href="/" target="_blank" rel="noopener noreferrer" style={{ display: 'block', fontFamily: f.sans, fontSize: 11, color: C.muted, textDecoration: 'none', marginBottom: 10, transition: 'color 0.2s' }}
          onMouseEnter={e => e.currentTarget.style.color = C.cream}
          onMouseLeave={e => e.currentTarget.style.color = C.muted}>
          <ArrowUpRight size={13} style={{ verticalAlign: -2, marginRight: 4 }} />Ver sitio público
        </a>
        {onLogout ? (
          <button onClick={onLogout} style={{ fontFamily: f.sans, fontSize: 11, color: C.muted, background: 'none', border: 'none', cursor: 'pointer', padding: 0, letterSpacing: '0.05em' }}>
            <LogOut size={12} style={{ verticalAlign: -2, marginRight: 4 }} />Cerrar sesión
          </button>
        ) : (
          <button onClick={() => { if (confirm('¿Restaurar todos los datos al estado original?')) resetAll() }} style={{ fontFamily: f.sans, fontSize: 11, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', padding: 0, letterSpacing: '0.05em' }}>
            <RotateCcw size={12} style={{ verticalAlign: -2, marginRight: 4 }} />Restaurar datos
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: C.bg, fontFamily: f.sans }}>
      {/* Desktop sidebar */}
      <div className="admin-sidebar"><Sidebar /></div>

      {/* Mobile overlay sidebar */}
      <AnimatePresence>
        {sideOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSideOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000 }} />
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'tween', duration: 0.25 }} style={{ position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 1001 }}>
              <Sidebar />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top bar */}
        <div style={{ background: C.bg, borderBottom: `1px solid ${C.border}`, padding: '0 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button onClick={() => setSideOpen(true)} className="admin-hamburger" style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 20, padding: '4px 6px', display: 'none' }}><MenuIcon size={22} strokeWidth={1.3} /></button>
            <span style={{ fontFamily: f.sans, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: C.muted }}>
              {NAV.find(n => n.id === section)?.label ?? 'Dashboard'}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: hasDb ? (status === 'error' ? C.danger : '#4ade80') : '#facc15' }} />
            <span style={{ fontFamily: f.sans, fontSize: 11, color: C.muted }}>{hasDb ? (status === 'error' ? 'Sin conexión' : 'Conectado') : 'Modo local'}</span>
          </div>
        </div>

        {/* Section content */}
        <div style={{ flex: 1, padding: '40px 32px', overflowY: 'auto', maxWidth: 1100 }}>
          {loadingData ? (
            <Card>
              <p style={{ fontFamily: f.sans, fontSize: 14, color: C.cream, marginBottom: status === 'error' ? 14 : 0 }}>{status === 'error' ? 'No pudimos conectar con la base de datos.' : 'Cargando datos…'}</p>
              {status === 'error' && <Btn small onClick={reload}>Reintentar</Btn>}
            </Card>
          ) : (
            <>
              <AnimatePresence mode="wait">
                <motion.div key={section} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
                  {SECTIONS[section]}
                </motion.div>
              </AnimatePresence>
              {imagesOpened && <div hidden={section !== 'fotos'}><AdminImages /></div>}
            </>
          )}
        </div>
      </div>

      <Toast visible={toastVisible} />

      <style>{`
        @media (min-width: 769px) { .admin-sidebar { display: block; } .admin-hamburger { display: none !important; } }
        @media (max-width: 768px)  { .admin-sidebar { display: none; } .admin-hamburger { display: block !important; } }
      `}</style>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════
// ACCESO
// ═══════════════════════════════════════════════════════════
function LoginShell({ children }) {
  return (
    <div style={{ minHeight: '100vh', background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <p style={{ fontFamily: f.sans, fontSize: 10, letterSpacing: '0.4em', color: C.gold, textTransform: 'uppercase', marginBottom: 12 }}>Panel de administración</p>
          <div style={{ color: C.cream, marginBottom: 12 }}><Isotype size={56} /></div>
          <h1 style={{ fontFamily: f.serif, fontSize: 38, color: C.cream, fontWeight: 500, lineHeight: 1 }}>Joakina Sushi</h1>
        </div>
        <Card accent>{children}</Card>
        <p style={{ fontFamily: f.sans, fontSize: 11, color: C.muted, textAlign: 'center', marginTop: 20 }}>Joakina Sushi · Sushi Art</p>
      </motion.div>
    </div>
  )
}

const note = (color) => ({ fontFamily: f.sans, fontSize: 12, color, marginTop: 10, lineHeight: 1.5 })

/** Con Supabase: usuario y contraseña de Supabase Auth; sólo entran las cuentas cargadas en admin_users. */
function DbAdmin() {
  const [phase, setPhase] = useState('checking') // checking | login | panel | denied | recovery
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState({ error: '', ok: '' })
  const [busy, setBusy] = useState(false)

  const evaluate = useCallback(async (session) => {
    if (!session) return setPhase('login')
    try { setPhase((await db.checkAdmin()) ? 'panel' : 'denied') } catch { setPhase('login') }
  }, [])

  useEffect(() => {
    let alive = true
    db.getSession().then((s) => { if (alive) evaluate(s) })
    const sub = db.onAuthChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setPhase('recovery')
      else if (event === 'SIGNED_OUT') setPhase('login')
      else if (event === 'SIGNED_IN') evaluate(session)
    })
    return () => { alive = false; sub.unsubscribe() }
  }, [evaluate])

  const run = async (fn) => {
    setBusy(true); setMsg({ error: '', ok: '' })
    try { await fn() } catch (e) { setMsg({ error: e.message, ok: '' }) } finally { setBusy(false) }
  }
  const login = (e) => { e.preventDefault(); run(async () => { await db.signIn(email, pass); setPass('') }) }
  const forgot = () => run(async () => {
    if (!email.trim()) throw new Error('Escribí tu email y volvé a tocar «Olvidé mi contraseña».')
    await db.sendPasswordReset(email)
    setMsg({ error: '', ok: 'Te enviamos un email con un enlace para crear una contraseña nueva.' })
  })
  const newPassword = (e) => {
    e.preventDefault()
    run(async () => {
      if (pass.length < 8) throw new Error('La contraseña tiene que tener al menos 8 caracteres.')
      await db.updatePassword(pass)
      setPass('')
      evaluate(await db.getSession())
    })
  }

  if (phase === 'panel') return <AdminPanel onLogout={() => db.signOut()} />
  if (phase === 'checking') return <LoginShell><p style={note(C.muted)}>Verificando sesión…</p></LoginShell>
  if (phase === 'denied') {
    return (
      <LoginShell>
        <p style={{ fontFamily: f.sans, fontSize: 14, color: C.cream, lineHeight: 1.6, marginBottom: 18 }}>Esta cuenta no tiene permiso de administrador.</p>
        <Btn full variant="outline" onClick={() => db.signOut()}>Usar otra cuenta</Btn>
      </LoginShell>
    )
  }

  const passInput = (
    <div style={{ position: 'relative' }}>
      <input id="admin-pass" type={show ? 'text' : 'password'} value={pass} onChange={e => setPass(e.target.value)} required autoComplete={phase === 'recovery' ? 'new-password' : 'current-password'}
        style={{ ...base, paddingRight: 44 }} onFocus={e => e.target.style.borderColor = C.gold} onBlur={e => e.target.style.borderColor = C.border} />
      <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: C.muted, cursor: 'pointer' }}>
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  )
  const lbl = { display: 'block', fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.muted, marginBottom: 8 }

  if (phase === 'recovery') {
    return (
      <LoginShell>
        <form onSubmit={newPassword}>
          <label htmlFor="admin-pass" style={lbl}>Contraseña nueva</label>
          {passInput}
          {msg.error && <p role="alert" style={note(C.danger)}>{msg.error}</p>}
          <div style={{ marginTop: 20 }}><Btn type="submit" full disabled={busy}>{busy ? 'Guardando…' : 'Guardar contraseña'}</Btn></div>
        </form>
      </LoginShell>
    )
  }

  return (
    <LoginShell>
      <form onSubmit={login}>
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="admin-email" style={lbl}>Email</label>
          <input id="admin-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username" autoFocus
            style={base} onFocus={e => e.target.style.borderColor = C.gold} onBlur={e => e.target.style.borderColor = C.border} />
        </div>
        <label htmlFor="admin-pass" style={lbl}>Contraseña</label>
        {passInput}
        {msg.error && <p role="alert" style={note(C.danger)}>{msg.error}</p>}
        {msg.ok && <p role="status" style={note('#4ade80')}>{msg.ok}</p>}
        <div style={{ marginTop: 20 }}><Btn type="submit" full disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar al panel'}</Btn></div>
        <button type="button" onClick={forgot} disabled={busy} style={{ display: 'block', margin: '14px auto 0', background: 'none', border: 'none', color: C.muted, fontFamily: f.sans, fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>Olvidé mi contraseña</button>
      </form>
    </LoginShell>
  )
}

/** Sin base de datos: modo local, sin contraseña por el momento (REQUIRE_PASSWORD). */
function LocalAdmin() {
  const [pass, setPass]       = useState('')
  const [auth, setAuth]       = useState(() => !REQUIRE_PASSWORD || sessionStorage.getItem('jsl_admin') === '1')
  const [err, setErr]         = useState(false)

  const login = (e) => {
    e.preventDefault()
    if (pass === PASS) { sessionStorage.setItem('jsl_admin', '1'); setAuth(true) }
    else { setErr(true); setPass(''); setTimeout(() => setErr(false), 2200) }
  }

  if (auth) return <AdminPanel />
  return (
    <LoginShell>
      <form onSubmit={login}>
        <label htmlFor="local-pass" style={{ display: 'block', fontFamily: f.sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.muted, marginBottom: 8 }}>Contraseña</label>
        <input id="local-pass" type="password" value={pass} onChange={e => setPass(e.target.value)} autoFocus style={{ ...base, borderColor: err ? C.danger : C.border }} />
        {err && <p role="alert" style={note(C.danger)}>Contraseña incorrecta</p>}
        <div style={{ marginTop: 20 }}><Btn type="submit" variant="gold" full>Ingresar al panel</Btn></div>
      </form>
    </LoginShell>
  )
}

export default function Admin() {
  return hasDb ? <DbAdmin /> : <LocalAdmin />
}
