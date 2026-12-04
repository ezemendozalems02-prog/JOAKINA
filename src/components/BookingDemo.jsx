import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Minus, Plus } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { splitList, whatsappUrl } from '../lib/format'
import {
  MAX_PARTY, createReservation, dayStatus, eligibleTables,
  isPast, isTableFree, loadReservations, nextDays, parseISO, setReservationStatus, setSimulation,
} from '../lib/reservations'
import { hasDb } from '../lib/supabase'
import * as db from '../lib/db'

import './booking.css'

setSimulation(!hasDb)

const PRESETS = [2, 4, 6]
const STATUS_TEXT = { ok: 'Hay lugar', few: 'Pocos lugares', full: 'Completo', closed: 'Cerrado' }

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const goTo = (id) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
const longDate = (iso) => new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).format(parseISO(iso))
const shortDay = (iso, part) => new Intl.DateTimeFormat('es-AR', part === 'wd' ? { weekday: 'short' } : { month: 'short' }).format(parseISO(iso)).replace('.', '')

function Confirmation({ reservation, info, onNew, onCancel }) {
  const cancelled = reservation.status === 'cancelada'
  const message = [
    `Hola Joakina Sushi! Reservé una mesa (código ${reservation.code}):`,
    `${longDate(reservation.date)}, ${reservation.time} hs`,
    `${reservation.party} personas`,
    `A nombre de ${reservation.name}`,
  ].join('\n')
  return (
    <motion.div className={`booking__ok ${cancelled ? 'is-cancelled' : ''}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <p className="eyebrow">{cancelled ? 'Reserva cancelada' : reservation.status === 'pendiente' ? 'Reserva solicitada' : 'Reserva confirmada'}</p>
      <p className="code">{reservation.code}</p>
      <dl className="sum">
        <dt>Fecha</dt><dd>{cap(longDate(reservation.date))}</dd>
        <dt>Horario</dt><dd>{reservation.time} hs</dd>
        <dt>Comensales</dt><dd>{reservation.party}</dd>
        <dt>Nombre</dt><dd>{reservation.name}</dd>
      </dl>
      <p className="hint">{!hasDb ? 'Demo: la reserva se guarda en este navegador y ya figura en el panel de administración.'
        : reservation.status === 'pendiente' ? 'Recibimos tu pedido de reserva. Te confirmamos por WhatsApp.'
          : 'Tu mesa quedó reservada. Guardá el código por si necesitás cambiarla.'}</p>
      <div className="row">
        {!cancelled && (
          <a className="btn btn--gold" href={whatsappUrl(info.whatsapp, message)} target="_blank" rel="noopener noreferrer">Enviar por WhatsApp</a>
        )}
        {!cancelled && <button className="btn btn--line" onClick={onCancel}>Cancelar reserva</button>}
        <button className="btn btn--line" onClick={onNew}>Nueva reserva</button>
      </div>
    </motion.div>
  )
}

export default function BookingDemo() {
  const { data: { info, businessHours } } = useSite()
  const times = useMemo(() => splitList(info.reservationTimes), [info.reservationTimes])
  const [days] = useState(() => nextDays(30))
  const [reservations, setReservations] = useState(() => (hasDb ? [] : loadReservations()))
  const [sending, setSending] = useState(false)

  // Con Supabase la ocupación sale de la base (sin datos personales) y se refresca sola.
  const refreshBusy = useCallback(async () => {
    if (!hasDb) return setReservations(loadReservations())
    try { setReservations(await db.reservationBusy(days[0], days[days.length - 1])) } catch { /* se reintenta en el próximo refresco */ }
  }, [days])
  useEffect(() => {
    if (!hasDb) return undefined
    const first = setTimeout(refreshBusy, 0)
    const timer = setInterval(refreshBusy, 60000)
    return () => { clearTimeout(first); clearInterval(timer) }
  }, [refreshBusy])
  const [party, setParty] = useState(2)
  const [custom, setCustom] = useState(false)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [tableId, setTableId] = useState('')
  const [form, setForm] = useState({ name: '', phone: '', notes: '' })
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)

  const eligible = useMemo(() => eligibleTables(party), [party])
  const dayInfo = useMemo(
    () => Object.fromEntries(days.map((d) => [d, dayStatus(d, times, eligible, reservations, businessHours)])),
    [days, times, eligible, reservations, businessHours],
  )
  const slots = useMemo(() => (date ? times.map((t) => ({
    time: t,
    past: isPast(date, t),
    free: eligible.filter((tb) => isTableFree(date, t, tb, reservations)),
  })) : []), [date, times, eligible, reservations])

  const resetFrom = (what) => {
    if (what === 'date') setDate('')
    if (what !== 'table') setTime('')
    setTableId('')
    setError('')
  }

  const choose = (value, isCustom = false) => { setParty(value); setCustom(isCustom); resetFrom('party'); setDate('') }
  const pickDate = (iso) => { setDate(iso); setTime(''); setTableId(''); setError(''); goTo('step-time') }
  // La mesa se asigna sola (la primera libre que corresponde al grupo); el cliente no elige del plano.
  const pickTime = (slot) => { setTime(slot.time); setTableId(slot.free[0]?.id ?? ''); setError(''); goTo('step-form') }
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (sending) return
    if (!hasDb) {
      const result = createReservation({ date, time, tableId, party, ...form })
      setReservations(loadReservations())
      if (!result.ok) { setError(result.error); setTime(''); setTableId(''); return }
      setDone(result.reservation)
      return
    }
    setSending(true)
    setError('')
    try {
      const saved = await db.createReservation({ date, time, tableId, party, name: form.name.trim(), phone: form.phone.trim(), notes: form.notes.trim() })
      setDone({ id: saved.id, code: saved.code, status: saved.status, token: saved.cancel_token, date, time, tableId, party, ...form })
      refreshBusy()
    } catch (err) {
      setError(err instanceof db.DbError ? err.message : 'No pudimos guardar la reserva. Probá de nuevo.')
      await refreshBusy()
      setTime(''); setTableId('')
    } finally {
      setSending(false)
    }
  }

  const startOver = () => {
    setDone(null); setDate(''); setTime(''); setTableId(''); setError('')
    setForm({ name: '', phone: '', notes: '' })
  }

  const cancel = async () => {
    if (!hasDb) {
      setReservations(setReservationStatus(done.id, 'cancelada'))
      setDone({ ...done, status: 'cancelada' })
      return
    }
    try {
      const ok = await db.cancelReservation(done.id, done.token)
      if (ok) { setDone({ ...done, status: 'cancelada' }); refreshBusy() }
      else setError('No pudimos cancelarla. Escribinos por WhatsApp.')
    } catch (err) {
      setError(err instanceof db.DbError ? err.message : 'No pudimos cancelarla. Escribinos por WhatsApp.')
    }
  }

  if (done) return <>{error && <p className="form-error" role="alert">{error}</p>}<Confirmation reservation={done} info={info} onNew={startOver} onCancel={cancel} /></>

  const tooBig = party > MAX_PARTY

  return (
    <div>
      {!hasDb && <p className="demo-note"><b>DEMO</b><span>La disponibilidad es simulada y las reservas se guardan sólo en este navegador. Sirve para ver cómo funcionará el sistema real.</span></p>}

      <div className="steps">
        <section className="step">
          <h3 className="step__title"><span>1</span>¿Cuántos son?</h3>
          <div className="chips" role="radiogroup" aria-label="Cantidad de comensales">
            {PRESETS.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={!custom && party === n} className={`chip ${!custom && party === n ? 'is-on' : ''}`} onClick={() => choose(n)}>{n} personas</button>
            ))}
            <button type="button" role="radio" aria-checked={custom} className={`chip ${custom ? 'is-on' : ''}`} onClick={() => choose(custom ? party : 8, true)}>Personalizado</button>
          </div>
          {custom && (
            <div className="stepper-row">
              <span>Cantidad de personas</span>
              <div className="qty">
                <button type="button" onClick={() => choose(Math.max(1, party - 1), true)} aria-label="Menos personas"><Minus size={14} strokeWidth={1.5} /></button>
                <span aria-live="polite">{party}</span>
                <button type="button" onClick={() => choose(Math.min(24, party + 1), true)} aria-label="Más personas"><Plus size={14} strokeWidth={1.5} /></button>
              </div>
            </div>
          )}
          {tooBig && (
            <p className="notice">Para grupos de más de {MAX_PARTY} personas armamos el salón a medida. <a href={whatsappUrl(info.whatsapp, `Hola Joakina Sushi! Quiero consultar una reserva para ${party} personas.`)} target="_blank" rel="noopener noreferrer">Consultanos por WhatsApp</a>.</p>
          )}
        </section>

        <section className="step" id="step-date" inert={tooBig}>
          <h3 className="step__title"><span>2</span>¿Qué día?</h3>
          <div className="days" role="radiogroup" aria-label="Fecha de la reserva">
            {days.map((d, i) => {
              const status = dayInfo[d]
              const blocked = status === 'closed' || status === 'full'
              return (
                <button key={d} type="button" role="radio" aria-checked={date === d} disabled={blocked} data-status={status}
                  className={`day ${date === d ? 'is-on' : ''}`} onClick={() => pickDate(d)}
                  aria-label={`${longDate(d)}: ${STATUS_TEXT[status]}`}>
                  <small>{i === 0 ? 'Hoy' : shortDay(d, 'wd')}</small>
                  <strong>{parseISO(d).getDate()}</strong>
                  <em>{status === 'closed' ? 'Cerrado' : shortDay(d, 'mo')}</em>
                  {status !== 'closed' && <i />}
                </button>
              )
            })}
          </div>
          <p className="legend"><span><i />Hay lugar</span><span className="is-few"><i />Pocos lugares</span><span className="is-full"><i />Completo o cerrado</span></p>
        </section>

        <section className="step" id="step-time" inert={!date}>
          <h3 className="step__title"><span>3</span>¿A qué hora?{date && <small>{longDate(date)}</small>}</h3>
          <div className="slots" role="radiogroup" aria-label="Horario">
            {slots.map((slot) => {
              const n = slot.free.length
              const unavailable = slot.past || n === 0
              return (
                <button key={slot.time} type="button" role="radio" aria-checked={time === slot.time} disabled={unavailable}
                  data-state={n === 1 ? 'last' : 'ok'} className={`slot ${time === slot.time ? 'is-on' : ''}`} onClick={() => pickTime(slot)}>
                  {slot.time}
                  <small>{slot.past ? 'Pasó' : n === 0 ? 'Completo' : n === 1 ? 'Último lugar' : 'Disponible'}</small>
                </button>
              )
            })}
          </div>
        </section>


        <form className="step form" id="step-form" inert={!tableId} onSubmit={submit}>
          <h3 className="step__title"><span>4</span>Tus datos</h3>
          {tableId && (
            <dl className="sum">
              <dt>Fecha</dt><dd>{cap(longDate(date))}</dd>
              <dt>Horario</dt><dd>{time} hs</dd>
              <dt>Comensales</dt><dd>{party}</dd>
            </dl>
          )}
          <label>Nombre<input required autoComplete="name" value={form.name} onChange={set('name')} /></label>
          <label>Teléfono<input required type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} /></label>
          <label>Alergias o requerimientos (opcional)<textarea rows={2} value={form.notes} onChange={set('notes')} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn--gold btn--full" disabled={sending} aria-busy={sending}>{sending ? 'Reservando…' : 'Confirmar reserva'}</button>
        </form>
      </div>
    </div>
  )
}
