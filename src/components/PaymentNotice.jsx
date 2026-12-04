import { CreditCard } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { splitList } from '../lib/format'

/**
 * Aviso de medios de pago. Sale de «Información» en el panel:
 * medios de pago («Débito, Transferencia») + aclaración («No se acepta tarjeta de crédito»).
 */
export default function PaymentNotice({ compact = false }) {
  const { info } = useSite().data
  const list = splitList(info.payments ?? '').map((p) => p.toLowerCase())
  if (!list.length && !info.paymentNote) return null
  const accepted = list.length > 1 ? `${list.slice(0, -1).join(', ')} y ${list.at(-1)}` : list[0]
  return (
    <aside className={`pay-note ${compact ? 'pay-note--compact' : ''}`} aria-label="Medios de pago">
      <div className="pay-note__inner">
        <CreditCard className="pay-note__icon" size={compact ? 18 : 22} strokeWidth={1.3} aria-hidden="true" />
        <p>
          {accepted && <span className="pay-note__ok">Se acepta solo {accepted}</span>}
          {info.paymentNote && <strong className="pay-note__no">{info.paymentNote.replace(/\.$/, '')}</strong>}
        </p>
      </div>
    </aside>
  )
}
