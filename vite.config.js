import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// Digital Card (NFC / QR): página propia, liviana e independiente de la web principal.
const CARD_ROUTES = /^\/(joaquina|joakina)\/?(\?.*)?$/i
const cardRoute = () => {
  const rewrite = (req, _res, next) => {
    if (CARD_ROUTES.test(req.url)) req.url = req.url.replace(/^\/[^/?]+\/?/, '/joaquina.html')
    next()
  }
  return {
    name: 'joakina-card-route',
    configureServer: (server) => { server.middlewares.use(rewrite) },
    configurePreviewServer: (server) => { server.middlewares.use(rewrite) },
  }
}

export default defineConfig({
  plugins: [cardRoute(), react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        card: fileURLToPath(new URL('./joaquina.html', import.meta.url)),
      },
    },
  },
})
