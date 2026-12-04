import { PAYMENTS, PAYMENT_NOTE, catalogToMenu } from './catalog.js'

/** Cambia cuando cambia la estructura de la carta: descarta cartas viejas guardadas en el navegador. */
export const CATALOG_VERSION = 6

export const DEFAULT_DATA = {
  catalogVersion: CATALOG_VERSION,
  info: {
    name: 'JOAKINA SUSHI',
    tagline: 'Sushi Art · Japanese Experience',
    address: 'Ricardo Balbín 2670, Ciudad Jardín, El Palomar',
    phone: '11 7395-3800',
    whatsapp: '5491155281143',
    instagram: 'joakinasushi',
    facebook: 'joakinasushibar',
    hours: [
      { day: 'Martes a Domingo', time: '19:00 — 00:00' },
      { day: 'Lunes', time: 'Cerrado' },
    ],
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Ricardo+Balb%C3%ADn+2670%2C+Ciudad+Jard%C3%ADn%2C+El+Palomar',
    payments: PAYMENTS,
    paymentNote: PAYMENT_NOTE,
    // Joakina Club oculto por el momento: la web muestra "Próximamente". Se activa desde el panel.
    clubVisible: false,
    reservationTimes: '19:00, 19:30, 20:00, 20:30, 21:00, 21:30, 22:00, 22:30, 23:00, 23:30',
  },

  // Delivery y take away: se configuran en el panel. Los valores vacíos no se muestran al cliente.
  service: {
    retiro: { enabled: true, minutes: '', note: '' },
    delivery: { enabled: true, minutes: '', note: '', fee: '', freeFrom: '', minOrder: '' },
  },

  images: {
    hero: '/img/hero.webp',
    experience1: '/img/exp-sushi.webp',
    experience2: '/img/exp-combinados.webp',
    experience3: '/img/exp-cocina.webp',
    combinados: '/img/combinados-feature.webp',
    reservas: '/img/reservas.webp',
    nosotros: '/img/nosotros.webp',
  },

  // Horario por día (0 = domingo). Con esto se arma el texto de horarios y se bloquean reservas en días cerrados.
  businessHours: [
    { weekday: 1, closed: true, opens: '', closes: '' },
    ...[2, 3, 4, 5, 6, 0].map((weekday) => ({ weekday, closed: false, opens: '19:00', closes: '00:00' })),
  ],

  // Promociones: si tienen producto y precio promo, ese precio se aplica al pedirlo.
  promos: [],
  // Banners de la portada (debajo del hero).
  banners: [],
  // Digital Card (NFC / QR) en /joaquina: se completa con los valores de src/card/config.js.
  digitalCard: {},

  menu: catalogToMenu(),

  // Las fotos de muestra quedan ocultas hasta tener fotos reales del local (se activan o reemplazan desde el panel).
  gallery: [
    { id: 'g1', src: '/img/gal-1.webp', title: 'Niguiris', cat: 'Sushi', visible: false },
    { id: 'g2', src: '/img/gal-2.webp', title: 'Rolls de salmón', cat: 'Sushi', visible: false },
    { id: 'g3', src: '/img/gal-3.webp', title: 'Bandeja para compartir', cat: 'Combinados', visible: false },
    { id: 'g4', src: '/img/gal-4.webp', title: 'Selección de sushi', cat: 'Combinados', visible: false },
    { id: 'g5', src: '/img/gal-5.webp', title: 'Rolls rebozados', cat: 'Sushi', visible: false },
    { id: 'g6', src: '/img/gal-6.webp', title: 'Salmón a la plancha', cat: 'Cocina', visible: false },
  ],
}
