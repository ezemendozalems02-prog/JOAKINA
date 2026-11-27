import { useState } from 'react'
import { imageSrcSet } from '../lib/format'
import { Isotype } from './Logo'

/** Reemplazo elegante para productos sin foto (hasta que el local suba la real). */
export function PhotoPlaceholder({ label = '', className = '' }) {
  return (
    <span className={`photo photo--empty is-loaded ${className}`} role="img" aria-label={label ? `${label}: foto próximamente` : 'Foto próximamente'}>
      <span className="photo__mark"><Isotype size={30} /></span>
      {label && <span className="photo__label">{label}</span>}
    </span>
  )
}

/** Foto con skeleton hasta que carga. `sizes` describe su ancho real en pantalla. */
export default function Photo({ src, alt = '', sizes = '100vw', className = '', priority = false, label }) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(null)
  if (!src || failed === src) return <PhotoPlaceholder label={label ?? alt} className={className} />
  return (
    <span className={`photo ${loaded ? 'is-loaded' : ''} ${className}`}>
      <img
        src={src}
        srcSet={imageSrcSet(src)}
        sizes={sizes}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        onLoad={() => setLoaded(true)}
        onError={() => { setLoaded(true); if (label !== undefined) setFailed(src) }}
        ref={(el) => { if (el?.complete) setLoaded(true) }}
      />
    </span>
  )
}
