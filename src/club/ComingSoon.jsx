import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useSite } from '../context/SiteContext'
import { useTitle } from '../lib/useTitle'
import Photo from '../components/Photo'
import { Isotype } from '../components/Logo'

const EASE = [0.22, 1, 0.36, 1]

/** Joakina Club oculto al público: teaser premium. Los datos y el sistema del club siguen intactos. */
export default function ComingSoon() {
  const { data } = useSite()
  useTitle('Joakina Club · Próximamente', 'Joakina Club, el club de beneficios de Joakina Sushi Art, llega pronto.')
  return (
    <section className="soon" aria-labelledby="soon-title">
      <Photo className="soon__img" src={data.images.nosotros} alt="" priority />
      <div className="soon__shade" />
      <div className="soon__inner">
        <motion.span className="soon__mark" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease: EASE }}>
          <Isotype size={54} animated />
        </motion.span>
        <motion.p className="eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.8, ease: EASE }}>Joakina Club</motion.p>
        <motion.h1 id="soon-title" initial={{ opacity: 0, y: 24, letterSpacing: '0.24em' }} animate={{ opacity: 1, y: 0, letterSpacing: '0.18em' }} transition={{ delay: 0.4, duration: 1.4, ease: EASE }}>
          Próximamente
        </motion.h1>
        <motion.span className="soon__line" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.9, duration: 1.1, ease: EASE }} aria-hidden="true" />
        <motion.p className="soon__text" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.9 }}>
          Estamos preparando una nueva forma de disfrutar Joakina.
        </motion.p>
        <motion.div className="soon__cta" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 0.8, ease: EASE }}>
          <Link className="btn btn--gold" to="/menu">Ver la carta</Link>
          <Link className="btn btn--line" to="/contacto">Reservar mesa</Link>
        </motion.div>
      </div>
    </section>
  )
}
