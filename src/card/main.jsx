import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource-variable/manrope/wght.css'
import './card.css'
import CardApp from './CardApp'

createRoot(document.getElementById('card')).render(
  <StrictMode>
    <CardApp />
  </StrictMode>,
)
