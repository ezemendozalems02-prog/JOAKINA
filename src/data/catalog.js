/**
 * Carta oficial de Joakina Sushi Art (precios en pesos argentinos, enteros).
 * Fuente única: de acá salen la carta local (modo sin base de datos) y el SQL de carga
 * inicial de Supabase (`npm run seed:sql`). Si cambiás un precio acá, regenerá el SQL.
 *
 * - `variants`: opciones con precio propio (se eligen y quedan guardadas en el pedido).
 * - `choices`: elección sin cambio de precio (ej. Harumaki de carne o vegetales).
 * - `addons` de la categoría: adicionales que se pueden sumar a cada producto.
 * - `delivery: false` (categoría o producto): sólo en la carta del local. `menu: false` (producto): sólo en delivery.
 */
const PROTEINS = ['Pollo', 'Lomo', 'Salmón', 'Langostinos']
const proteinVariants = (prefix, price) => PROTEINS.map((name, i) => ({
  slug: `${prefix}-${['pollo', 'lomo', 'salmon', 'langostinos'][i]}`, name, price,
}))

export const PAYMENTS = 'Débito, Transferencia'
export const PAYMENT_NOTE = 'No se acepta tarjeta de crédito.'

/** Adicionales que se ofrecen al pedir sushi, rolls y combinados. */
const SUSHI_ADDONS = ['adicional-shari', 'adicional-salsa', 'adicional-wasabi', 'adicional-jengibre']

/** Plato con foto pero todavía sin precio: la web muestra «Consultar precio» (precio 0). */
const sinPrecio = (slug, name) => ({ slug, name, description: '', price: 0 })

export const CATALOG = [
  {
    slug: 'entradas', name: 'Entradas',
    products: [
      { slug: 'entrada-yakitori', name: 'Yakitori', units: '4 unidades', description: 'Pinchos de pollo rebozados con salsa Tonkatsu.', price: 21000 },
      { slug: 'entrada-gyoza', name: 'Gyoza', units: '6 unidades', description: 'Empanaditas de cerdo al vapor selladas en plancha.', price: 21000, featured: true },
      { slug: 'entrada-harumaki', name: 'Harumaki', units: '4 unidades', description: 'Arrolladitos de carne o vegetales.', price: 18000, choices: ['Carne', 'Vegetales'] },
      { slug: 'entrada-tempura', name: 'Tempura', units: '10 unidades', description: 'Salmón y langostinos.', price: 26000 },
      { slug: 'entrada-ebi-furai', name: 'Ebi Furai', units: '5 unidades', description: 'Langostinos apanados en su salsa.', price: 26000, featured: true },
      { slug: 'entrada-satsu', name: 'Satsu', units: '4 unidades', description: 'Láminas de batatas fritas con salmón fresco acevichado.', price: 26000 },
      { slug: 'entrada-bakudan-ebi', name: 'Bakudan Ebi', units: '5 unidades', description: 'Langostinos apanados, Philadelphia, envuelto en salmón fresco, teriyaki y sésamo tostado.', price: 28000 },
      { slug: 'entrada-rabas', name: 'Rabas', description: 'Aproximadamente 25 minutos de preparación.', price: 26000 },
    ],
  },
  {
    slug: 'sushi', name: 'Sushi clásico', addons: SUSHI_ADDONS,
    products: [
      { slug: 'sushi-sake-maki', name: 'Sake Maki', description: 'Salmón rosado.', price: 26000 },
      { slug: 'sushi-phila-maki', name: 'Phila Maki', description: 'Salmón rosado y queso Philadelphia.', price: 28000 },
      { slug: 'sushi-maki-vegetariano', name: 'Maki Vegetariano', description: 'Variedad de vegetales del día.', price: 22000 },
      { slug: 'sushi-california', name: 'California', description: 'Palta, pepino y kanikama.', price: 27000 },
      { slug: 'sushi-new-york', name: 'New York', description: 'Salmón rosado y palta.', price: 34000, featured: true },
      { slug: 'sushi-philadelphia', name: 'Philadelphia', description: 'Salmón rosado y queso Philadelphia.', price: 34000 },
      { slug: 'sushi-philapalta', name: 'Philapalta', description: 'Salmón rosado, queso y palta.', price: 34000 },
    ],
  },
  {
    slug: 'rolls', name: 'Rolls especiales', addons: SUSHI_ADDONS,
    products: [
      { slug: 'roll-toga', name: 'Toga', description: 'Salmón, langostinos y queso Philadelphia, envuelto en palta y jalapeños.', price: 34000 },
      { slug: 'roll-supremo', name: 'Supremo', description: 'Langostinos apanados y queso Philadelphia, envuelto en palta, mostaza y miel, batata frita.', price: 37000, featured: true },
      { slug: 'roll-kyandi', name: 'Kyandi', description: 'Langostinos apanados, queso Philadelphia y palta, envuelto en salmón, miel, maracuyá y almendras.', price: 34000 },
      { slug: 'roll-kamore', name: 'Kamore', description: 'Salmón fresco, queso Philadelphia y salmón en tempura, guacamole y sésamo.', price: 34000 },
      { slug: 'roll-tuna', name: 'Tuna', description: 'Lomo de atún al natural, mayonesa y palta.', price: 30000 },
      { slug: 'roll-shokuji', name: 'Shokuji', description: 'Salmón rosado, Philadelphia, ciboulette, palta y croqueta de camarón.', price: 34000 },
      { slug: 'roll-tokubetsu', name: 'Tokubetsu', description: 'Langostino apanado, palta y Philadelphia, envuelto en salmón flambeado, guacamole y salsa de jengibre.', price: 34000 },
      { slug: 'roll-umi', name: 'Umi', description: 'Sin arroz, tamago, Philadelphia, langostino apanado y palta, envuelto en salmón, almendras y maracuyá.', price: 37000 },
      { slug: 'roll-hiyu', name: 'Hiyu', description: 'Salmón ahumado, Philadelphia, envuelto en mango con tamarindo, maracuyá, mango y sriracha.', price: 34000 },
      { slug: 'roll-heiwa', name: 'Heiwa', description: 'Arroz, salmón ahumado y Philadelphia, envuelto en salmón fresco y huevas.', price: 37000 },
      { slug: 'roll-amai', name: 'Amai', description: 'Langostinos apanados, Philadelphia y palta, envuelto en salmón fresco con teriyaki.', price: 34000 },
      { slug: 'roll-fire-roll', name: 'Fire Roll', description: 'Langostinos apanados, queso y palta, envuelto en salmón fresco con azúcar flambeada.', price: 34000 },
      { slug: 'roll-hani', name: 'Hani', description: 'Salmón en tempura y Philadelphia, envuelto en palta, reducción de miel y maracuyá.', price: 34000 },
      { slug: 'roll-supaishi', name: 'Supaishi', description: 'Salmón en tempura, Philadelphia, cebolla de verdeo y tamago, salmón acevichado y langostino a la plancha.', price: 37000 },
      { slug: 'roll-hachimitsu', name: 'Hachimitsu', description: 'Langostinos apanados, Philadelphia, envuelto en palta, mostaza y miel, batata frita.', price: 31000 },
      { slug: 'roll-ebi-furai', name: 'Ebi Furai', description: 'Langostinos apanados, palta o queso Philadelphia.', price: 28000, choices: ['Palta', 'Queso Philadelphia'] },
      { slug: 'roll-avocado', name: 'Avocado', description: 'Salmón fresco, queso Philadelphia, envuelto en palta.', price: 34000 },
      { slug: 'roll-joakina', name: 'Joakina Roll', description: 'Langostinos apanados, salmón fresco, salmón en tempura y Philadelphia, envuelto en palta con miel y maracuyá.', price: 37000, featured: true },
      { slug: 'roll-oishi', name: 'Oishi', description: 'Langostinos apanados y queso Philadelphia, envuelto en salmón ahumado.', price: 31000 },
      { slug: 'roll-tamago', name: 'Tamago', description: 'Salmón fresco y Philadelphia, envuelto en tamago (omelette japonés).', price: 34000 },
      { slug: 'roll-tamago-bis', name: 'Tamago Bis', description: 'Salmón, langostino cocido, Philadelphia y ciboulette, envuelto en tamago con maracuyá y miel.', price: 37000 },
      { slug: 'roll-y-san', name: 'Y San', description: 'Langostinos apanados, Philadelphia, envuelto en salmón fresco, coronado con guacamole.', price: 34000 },
      { slug: 'roll-avocado-dulce', name: 'Avocado Dulce', description: 'Langostinos apanados y Philadelphia, envuelto en palta con salsa teriyaki.', price: 31000 },
      { slug: 'roll-tamasake', name: 'Tamasake', description: 'Salmón, Philadelphia y palta, envuelto en tamago, maracuyá, miel y batata frita. Sin arroz.', price: 35000 },
      { slug: 'roll-nokunsei', name: 'Nokunsei', description: 'Salmón ahumado y queso Philadelphia.', price: 31000 },
      { slug: 'roll-teyki', name: 'Teyki', description: 'Salmón en tempura, langostino cocido y palta, envuelto en salmón, batata frita y miel.', price: 34000 },
      { slug: 'roll-smok', name: 'Smok', description: 'Salmón ahumado, Philadelphia y palta, envuelto en palta, salsa picante y togarashi.', price: 34000 },
      { slug: 'roll-joku', name: 'Joku', description: 'Arroz, salmón fresco, langostino apanado, palta y Philadelphia, envuelto en pan, coronado con cebiche y jalapeño.', price: 37000 },
    ],
  },
  {
    slug: 'calientes', name: 'Rolls calientes', addons: SUSHI_ADDONS,
    products: [
      { ...sinPrecio('caliente-hiro', 'Hiro'), description: 'Roll sin arroz con salmón, langostinos cocidos, queso y palta, en tempura, coronado con salsa de langostinos y cilantro.', price: 34000 },
      { ...sinPrecio('caliente-hiro-bis', 'Hiro Bis'), description: 'Roll en tempura sin arroz, langostinos apanados y queso Philadelphia en salmón fresco y palta, coronado con ceviche de salmón.', price: 37000 },
      { ...sinPrecio('caliente-phila-caramel', 'Phila Caramel'), description: 'Salmón y queso, apanado y frito, coronado con cebolla caramelizada.', price: 34000 },
      { ...sinPrecio('caliente-hotto-sebiche', 'Hotto Sebiche'), description: 'Langostinos cocidos y queso Philadelphia, apanado y coronado con ceviche de salmón.', price: 34000 },
      { ...sinPrecio('caliente-chie', 'Chie'), description: 'Salmón fresco y queso Philadelphia, frito en tempura y panko, coronado con guacamole. Sin pepino.', price: 34000 },
      { ...sinPrecio('caliente-eiko', 'Eiko'), description: 'Salmón y queso Philadelphia, apanado, con salsa de langostinos y reducción de mostaza y miel.', price: 34000 },
      { ...sinPrecio('caliente-mayone', 'Mayone'), description: 'Roll en tempura de langostinos apanados, arroz, pepinos en conserva, salmón acevichado y palta, acompañado de mayonesa picante.', price: 37000 },
      { ...sinPrecio('caliente-ebi-furai-fried', 'Ebi Furai Fried'), description: 'Langostinos crocantes y queso Philadelphia, apanado, con salsa de mostaza y miel.', price: 31000 },
    ],
  },
  {
    slug: 'niguiris', name: 'Niguiris', addons: SUSHI_ADDONS,
    products: [
      { ...sinPrecio('niguiri-sake', 'Sake Niguiri'), description: 'De salmón rosado premium.', price: 30000 },
      { ...sinPrecio('niguiri-shake-sashimi', 'Shake Sashimi'), description: 'De salmón rosado premium.', price: 48000 },
      { ...sinPrecio('niguiri-smoki', 'Smoki Niguiri'), description: 'De salmón ahumado.', price: 30000 },
      { ...sinPrecio('niguiri-enjo', 'Niguiri Enjo'), description: 'De salmón ahumado, flambeado con aceite de trufas y togarashi.', price: 30000 },
    ],
  },
  {
    slug: 'geishas', name: 'Geishas', addons: SUSHI_ADDONS,
    products: [
      { ...sinPrecio('geisha-tradicionales', 'Geishas Tradicionales'), description: 'Láminas de salmón, queso Philadelphia y palta.', price: 31000 },
      { ...sinPrecio('geisha-joakina', 'Geisha Joakina'), description: 'Láminas de salmón, queso Philadelphia y palta, coronadas con batatas fritas y maracuyá.', price: 34000 },
      { ...sinPrecio('geisha-hot', 'Geisha Hot'), description: 'Láminas de salmón ahumado con palta, queso Philadelphia y langostinos apanados en su interior.', price: 37000 },
      { ...sinPrecio('geisha-ebi', 'Ebi Geisha'), description: 'Láminas de salmón fresco, queso Philadelphia y palta, coronadas con langostinos a la plancha, sésamo y teriyaki.', price: 39000 },
      { ...sinPrecio('geisha-tiradito-de-salmon', 'Tiradito de Salmón'), price: 34000 },
    ],
  },
  {
    slug: 'combinados', name: 'Combinados', addons: SUSHI_ADDONS,
    intro: 'Son a elección del sushi man, con opciones de nuestros rolls especiales y rebozados.',
    products: [
      { slug: 'combinado-omakase-24', name: 'Omakase', units: '24 unidades', description: '16 especiales y 8 rebozadas.', price: 73500 },
      { slug: 'combinado-omakase-premium-26', name: 'Omakase Premium', units: '26 unidades', description: '8 especiales, 8 rebozadas y 10 Ebi Furai.', price: 79000 },
      { slug: 'combinado-tradicional-salmon-20', name: 'Tradicional de Salmón', units: '20 unidades', description: 'New York, Philadelphia, Sake Maki, Phila Maki y Niguiris.', price: 68000, delivery: false },
      { slug: 'combinado-vegetariano-20', name: 'Vegetariano', units: '20 unidades', description: '8 makis, 8 uramakis y 4 rebozadas.', price: 49500 },
      { slug: 'combinado-joakina-30', name: 'Joakina', units: '30 unidades', description: '16 especiales, 10 uramakis y 4 rebozadas.', price: 79500, delivery: false },
      { slug: 'combinado-hot-20', name: 'Hot', units: '20 unidades', description: '20 unidades rebozadas.', price: 56500 },
      { slug: 'combinado-tradicional-salmon-delivery', name: 'Tradicional de Salmón', units: '20 unidades', description: 'New York, Philadelphia, Sake Maki, Phila Maki y Niguiris. Sin sashimi.', price: 68000, menu: false },
      { slug: 'combinado-especial-20-delivery', name: 'Especial', units: '20 unidades', description: '12 especiales y 8 rebozados (a elección del chef).', price: 61500, menu: false },
      { slug: 'combinado-especial-12-delivery', name: 'Especial', units: '12 unidades', description: '8 especiales y 4 rebozados (a elección del chef).', price: 40000, menu: false },
    ],
  },
  {
    slug: 'principales', name: 'Platos principales',
    products: [
      { slug: 'principal-teriyaki', name: 'Salmón Teriyaki', description: 'Salmón a la plancha con salsa teriyaki y gohan (arroz blanco).', price: 38000, featured: true },
      { slug: 'principal-wok', name: 'Wok', description: 'Salteado de verduras al wok.', price: 28000, variants: proteinVariants('wok', 28000) },
      { slug: 'principal-yakimeshi', name: 'Yakimeshi', description: 'Arroz salteado con huevo y vegetales grillados.', price: 28000, variants: proteinVariants('yakimeshi', 28000) },
      { slug: 'principal-yakisoba', name: 'Yakisoba', description: 'Fideos soba, salteados con huevo y vegetales grillados.', price: 28000, variants: proteinVariants('yakisoba', 28000) },
      sinPrecio('principal-trucha-al-ajillo', 'Trucha al Ajillo'),
    ],
  },
  {
    slug: 'pasteleria', name: 'Pastelería', intro: 'Para compartir.',
    products: [
      { slug: 'postre-cheesecake', name: 'Cheesecake', description: 'Base crocante de cookies de vainilla, perfumada con licor de naranja, relleno de base de crema terminada con salsa de frutos rojos.', price: 17000 },
      { slug: 'postre-tiramisu', name: 'Tiramisú', description: 'Base de vainillas humedecidas con almíbar de café y coñac, relleno de crema a base de queso mascarpone terminada con polvo de cacao amargo.', price: 17000 },
      { slug: 'postre-trilogia-chocolate', name: 'Trilogía Chocolate', description: 'Triple mousse de chocolate: semi amargo, leche y blanco.', price: 17000 },
      { slug: 'postre-key-lime-pie', name: 'Key Lime Pie', description: 'Tarta de lima con base crocante y copos de crema chantilly.', price: 17000 },
    ],
  },
  {
    slug: 'cafe', name: 'Café e infusiones', delivery: false,
    products: [
      { slug: 'cafe-capsula', name: 'Café cápsula', description: '', price: 5300 },
      { slug: 'infusion-verde', name: 'Té verde', description: 'Infusión.', price: 5300 },
      { slug: 'infusion-digestiva', name: 'Té digestivo', description: 'Infusión.', price: 5300 },
    ],
  },
  {
    slug: 'bebidas', name: 'Bebidas sin alcohol',
    products: [
      { slug: 'bebida-gaseosa-agua', name: 'Gaseosa o agua mineral', description: '', price: 4600, choices: ['Gaseosa', 'Agua con gas', 'Agua sin gas'] },
      { slug: 'bebida-limonada', name: 'Limonada', description: '', price: 6600, units: '500 ml' },
      { slug: 'bebida-limonada-mango', name: 'Limonada de mango con hibiscus', description: '', price: 6600, units: '500 ml' },
    ],
  },
  {
    slug: 'cervezas', name: 'Cervezas', intro: 'Latas y porrones.',
    products: [
      { slug: 'cerveza-heineken', name: 'Heineken', description: '', price: 6600 },
      { slug: 'cerveza-miller', name: 'Miller', description: '', price: 6600 },
      { slug: 'cerveza-warsteiner', name: 'Warsteiner', description: '', price: 6600 },
      { slug: 'cerveza-corona', name: 'Corona', description: '', price: 6600 },
      { slug: 'cerveza-corona-710', name: 'Corona', description: '', price: 11000, units: '710 ml' },
    ],
  },
  {
    slug: 'vinos-tintos', name: 'Vinos tintos', intro: 'Malbec.',
    products: [
      { slug: 'tinto-luigi-bosca', name: 'Luigi Bosca', description: 'Malbec · Bodega Luigi Bosca', price: 35000 },
      { slug: 'tinto-nicasia-blend', name: 'Nicasia Blend', description: 'Malbec · Bodega Catena Zapata', price: 32000 },
      { slug: 'tinto-rutini', name: 'Rutini', description: 'Malbec · Bodega Rutini Wines', price: 38000 },
      { slug: 'tinto-escorihuela-gascon', name: 'Escorihuela Gascón', description: 'Malbec · Bodega Escorihuela Gascón', price: 29000 },
      { slug: 'tinto-portillo', name: 'Portillo', description: 'Malbec · Bodega Salentein', price: 15000 },
      { slug: 'tinto-trumpeter', name: 'Trumpeter', description: 'Malbec · Bodega Rutini Wines', price: 28000 },
      { slug: 'tinto-cordero-piel-de-lobo', name: 'Cordero con Piel de Lobo', description: 'Malbec · Bodega Puerta del Abra', price: 16000 },
      { slug: 'tinto-los-arboles', name: 'Los Árboles', description: 'Malbec · Bodega Navarro Correas', price: 21000 },
    ],
  },
  {
    slug: 'vinos-rosados', name: 'Vinos rosados',
    products: [
      { slug: 'rosado-la-cellia', name: 'La Cellia', description: 'Bodega La Cellia', price: 21000 },
      { slug: 'rosado-emilia', name: 'Emilia', description: 'Bodega Nieto Senetiner', price: 16000 },
    ],
  },
  {
    slug: 'vinos-blancos', name: 'Vinos blancos',
    products: [
      { slug: 'blanco-portillo-chardonnay', name: 'Portillo Chardonnay', description: 'Chardonnay · Bodega Salentein', price: 19000 },
      { slug: 'blanco-santa-julia-chardonnay', name: 'Santa Julia Chardonnay', description: 'Chardonnay · Bodega Santa Julia', price: 15000 },
      { slug: 'blanco-emilia-chardonnay', name: 'Emilia Chardonnay', description: 'Chardonnay · Bodega Nieto Senetiner', price: 19000 },
      { slug: 'blanco-catena-dv-chardonnay', name: 'Catena DV Chardonnay', description: 'Chardonnay · Bodega Catena Zapata', price: 30000 },
      { slug: 'blanco-luigi-bosca-chardonnay', name: 'Luigi Bosca Chardonnay', description: 'Chardonnay · Bodega Luigi Bosca', price: 26000 },
      { slug: 'blanco-la-linda-chardonnay', name: 'La Linda Chardonnay', description: 'Chardonnay · Bodega Luigi Bosca', price: 24000 },
      { slug: 'blanco-emilia-sauvignon', name: 'Emilia Sauvignon Blanc', description: 'Sauvignon Blanc · Bodega Nieto Senetiner', price: 19000 },
      { slug: 'blanco-santa-julia-sauvignon', name: 'Santa Julia Sauvignon Blanc', description: 'Sauvignon Blanc · Bodega Santa Julia', price: 15000 },
      { slug: 'blanco-santa-julia-torrontes', name: 'Santa Julia Torrontés', description: 'Torrontés · Bodega Santa Julia', price: 15000 },
      { slug: 'blanco-santa-julia-chenin', name: 'Santa Julia Chenin', description: 'Dulce · Bodega Santa Julia', price: 21000 },
      { slug: 'blanco-santa-julia-tardio', name: 'Santa Julia Tardío', description: 'Dulce · Bodega Santa Julia', price: 14000, units: '500 ml' },
    ],
  },
  {
    slug: 'espumantes', name: 'Espumantes',
    products: [
      { slug: 'espumante-nieto-brut-nature', name: 'Nieto Brut Nature', description: 'Bodega Nieto Senetiner', price: 29000 },
      { slug: 'espumante-chandon-extra-brut', name: 'Chandon Extra Brut', description: 'Bodega Chandon', price: 37000 },
      { slug: 'espumante-baron-b', name: 'Baron B', description: 'Bodega Chandon', price: 56000 },
      { slug: 'espumante-salentein-blanc-de-blancs', name: 'Salentein Blanc de Blancs Brut Nature', description: 'Bodega Salentein', price: 29000 },
    ],
  },
  {
    slug: 'tragos', name: 'Tragos', delivery: false,
    products: [
      { slug: 'trago-caipirinha', name: 'Caipirinha', description: '', price: 13000, variants: [{ slug: 'trago-caipirinha-clasica', name: 'Clásica', price: 13000 }, { slug: 'trago-caipirinha-maracuya', name: 'Con maracuyá', price: 17000 }] },
      { slug: 'trago-caipiroska', name: 'Caipiroska', description: '', price: 13000, variants: [{ slug: 'trago-caipiroska-clasica', name: 'Clásica', price: 13000 }, { slug: 'trago-caipiroska-maracuya', name: 'Con maracuyá', price: 17000 }] },
      { slug: 'trago-caipisake', name: 'Caipisake', description: '', price: 13000, variants: [{ slug: 'trago-caipisake-clasica', name: 'Clásica', price: 13000 }, { slug: 'trago-caipisake-maracuya', name: 'Con maracuyá', price: 17000 }] },
      { slug: 'trago-sake', name: 'Sake', description: '', price: 13000, units: '70 ml' },
      { slug: 'trago-fernet', name: 'Fernet', description: '', price: 13000 },
      { slug: 'trago-campari', name: 'Campari', description: '', price: 13000 },
      { slug: 'trago-aperol-spritz', name: 'Aperol Spritz', description: '', price: 17000 },
      { slug: 'trago-gin-tonic', name: 'Gin Tonic', description: '', price: 13000 },
      { slug: 'trago-gin-beefeater', name: 'Gin Beefeater', description: '', price: 17000 },
      { slug: 'trago-pepe-tonic', name: 'Pepe Tonic', description: '', price: 13000 },
      { slug: 'trago-daiquiri', name: 'Daiquiri', description: '', price: 13000 },
    ],
  },
  {
    slug: 'adicionales', name: 'Adicionales',
    products: [
      { slug: 'adicional-shari', name: 'Shari', description: 'Arroz blanco avinagrado.', price: 7500 },
      { slug: 'adicional-salsa', name: 'Salsa', description: 'Teriyaki, agridulce o mostaza y miel.', price: 4500, choices: ['Teriyaki', 'Agridulce', 'Mostaza y miel'] },
      { slug: 'adicional-wasabi', name: 'Wasabi', description: '', price: 3500 },
      { slug: 'adicional-jengibre', name: 'Jengibre', description: '', price: 3500 },
    ],
  },
]

/** Carta en el formato que usa la web: { [categoria]: { label, intro, addons, items } }. */
export function catalogToMenu() {
  return Object.fromEntries(CATALOG.map((c) => [c.slug, {
    label: c.name,
    intro: c.intro ?? '',
    addons: c.addons ?? [],
    items: c.products.map((p) => ({
      id: p.slug, slug: p.slug, name: p.name, description: p.description ?? '', price: String(p.price),
      units: p.units ?? '', image: p.image ?? '', badge: '', visible: true, available: true, featured: !!p.featured,
      showMenu: p.menu !== false, showDelivery: p.delivery ?? c.delivery !== false,
      choices: p.choices ?? [],
      variants: (p.variants ?? []).map((v) => ({ id: v.slug, slug: v.slug, name: v.name, price: String(v.price), active: true })),
    })),
  }]))
}
