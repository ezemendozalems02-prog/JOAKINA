/**
 * Carta oficial de Joakina Sushi Art (precios en pesos argentinos, enteros).
 * Fuente única: de acá salen la carta local (modo sin base de datos) y el SQL de carga
 * inicial de Supabase (`npm run seed:sql`). Si cambiás un precio acá, regenerá el SQL.
 *
 * - `variants`: opciones con precio propio (se eligen y quedan guardadas en el pedido).
 * - `choices`: elección sin cambio de precio (ej. Harumaki de carne o vegetales).
 * - `addons` de la categoría: adicionales que se pueden sumar a cada producto.
 */
const PROTEINS = ['Pollo', 'Lomo', 'Salmón', 'Langostinos']
const proteinVariants = (prefix, price) => PROTEINS.map((name, i) => ({
  slug: `${prefix}-${['pollo', 'lomo', 'salmon', 'langostinos'][i]}`, name, price,
}))

export const PAYMENTS = 'Efectivo, Débito, Transferencia'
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
      { slug: 'entrada-ebi-yakitori', name: 'Ebi Yakitori', units: '8 unidades', description: 'Pinchos de langostinos grillados con salsa Teriyaki, acompañados con timbal de arroz.', price: 26000 },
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
      { slug: 'sushi-sake-maki', name: 'Sake Maki', description: 'Salmón rosado.', price: 22000 },
      { slug: 'sushi-phila-maki', name: 'Phila Maki', description: 'Salmón rosado y queso Philadelphia.', price: 24000 },
      { slug: 'sushi-maki-vegetariano', name: 'Maki Vegetariano', description: 'Variedad de vegetales del día.', price: 19000 },
      { slug: 'sushi-california', name: 'California', description: 'Palta, pepino y kanikama.', price: 20000 },
      { slug: 'sushi-new-york', name: 'New York', description: 'Salmón rosado y palta.', price: 28000, featured: true },
      { slug: 'sushi-philadelphia', name: 'Philadelphia', description: 'Salmón rosado y queso Philadelphia.', price: 28000 },
      { slug: 'sushi-philapalta', name: 'Philapalta', description: 'Salmón rosado, queso y palta.', price: 28000 },
    ],
  },
  {
    slug: 'rolls', name: 'Rolls especiales', addons: SUSHI_ADDONS,
    products: [
      { slug: 'roll-kantsu', name: 'Kantsu', description: 'Langostinos apanados, queso Philadelphia y mini choclo, envuelto en palta, salsa Kantsu.', price: 27000 },
      { slug: 'roll-toga', name: 'Toga', description: 'Salmón, langostinos y queso Philadelphia, envuelto en palta y jalapeños.', price: 27000 },
      { slug: 'roll-caramel-blu', name: 'Caramel Blu', description: 'Langostinos en tempura y palta, cebollas glaseadas y queso azul fundido.', price: 26000 },
      { slug: 'roll-supremo', name: 'Supremo', description: 'Langostinos apanados y queso Philadelphia, envuelto en palta, mostaza y miel, batata frita.', price: 28000, featured: true },
      { slug: 'roll-kyandi', name: 'Kyandi', description: 'Langostinos apanados, queso Philadelphia y palta, envuelto en salmón, miel, maracuyá y almendras.', price: 27700 },
      { slug: 'roll-kamore', name: 'Kamore', description: 'Salmón fresco, queso Philadelphia y salmón en tempura, guacamole y sésamo.', price: 26000 },
      { slug: 'roll-tuna', name: 'Tuna', description: 'Lomo de atún al natural, mayonesa y palta.', price: 23000 },
      { slug: 'roll-ame', name: 'Ame', description: 'Salmón en tempura, palta, queso Philadelphia y cebollín, langostinos apanados en salsa de ceviche.', price: 25000 },
      { slug: 'roll-honfu', name: 'Honfu', description: 'Salmón en tempura, queso Philadelphia y palta, envuelto en salmón rosado, maracuyá.', price: 26000 },
      { slug: 'roll-shokuji', name: 'Shokuji', description: 'Salmón rosado, Philadelphia, ciboulette, palta y croqueta de camarón.', price: 28000 },
      { slug: 'roll-tokubetsu', name: 'Tokubetsu', description: 'Langostino apanado, palta y Philadelphia, envuelto en salmón flambeado, guacamole y salsa de jengibre.', price: 28000 },
      { slug: 'roll-yasashi', name: 'Yasashi', description: 'Langostino, Philadelphia y ciboulette, envuelto en palta flambeada, salsa Tokatsu, alioli ácida y furikake.', price: 28000 },
      { slug: 'roll-umi', name: 'Umi', description: 'Sin arroz, tamago, Philadelphia, langostino apanado y palta, envuelto en salmón, almendras y maracuyá.', price: 27000 },
      { slug: 'roll-hiyu', name: 'Hiyu', description: 'Salmón ahumado, Philadelphia, envuelto en mango con tamarindo, maracuyá, mango y sriracha.', price: 27000 },
      { slug: 'roll-heiwa', name: 'Heiwa', description: 'Arroz, salmón ahumado y Philadelphia, envuelto en salmón fresco y huevas.', price: 27000 },
      { slug: 'roll-amai', name: 'Amai', description: 'Langostinos apanados, Philadelphia y palta, envuelto en salmón fresco con teriyaki.', price: 26000 },
      { slug: 'roll-fire-roll', name: 'Fire Roll', description: 'Langostinos apanados, queso y palta, envuelto en salmón fresco con azúcar flambeada.', price: 26000 },
      { slug: 'roll-hani', name: 'Hani', description: 'Salmón en tempura y Philadelphia, envuelto en palta, reducción de miel y maracuyá.', price: 26000 },
      { slug: 'roll-supaishi', name: 'Supaishi', description: 'Salmón en tempura, Philadelphia, cebolla de verdeo y tamago, salmón acevichado y langostino a la plancha.', price: 27000 },
      { slug: 'roll-hachimitsu', name: 'Hachimitsu', description: 'Langostinos apanados, Philadelphia, envuelto en palta, mostaza y miel, batata frita.', price: 26000 },
      { slug: 'roll-ebi-furai', name: 'Ebi Furai', description: 'Langostinos apanados, palta o queso Philadelphia.', price: 25000, choices: ['Palta', 'Queso Philadelphia'] },
      { slug: 'roll-avocado', name: 'Avocado', description: 'Salmón fresco, queso Philadelphia, envuelto en palta.', price: 27000 },
      { slug: 'roll-joakina', name: 'Joakina Roll', description: 'Langostinos apanados, salmón fresco, salmón en tempura y Philadelphia, envuelto en palta con miel y maracuyá.', price: 27000, featured: true },
      { slug: 'roll-oishi', name: 'Oishi', description: 'Langostinos apanados y queso Philadelphia, envuelto en salmón ahumado.', price: 27000 },
      { slug: 'roll-tamago', name: 'Tamago', description: 'Salmón fresco y Philadelphia, envuelto en tamago (omelette japonés).', price: 27000 },
      { slug: 'roll-tamago-bis', name: 'Tamago Bis', description: 'Salmón, langostino cocido, Philadelphia y ciboulette, envuelto en tamago con maracuyá y miel.', price: 28000 },
      { slug: 'roll-y-san', name: 'Y San', description: 'Langostinos apanados, Philadelphia, envuelto en salmón fresco, coronado con guacamole.', price: 25000 },
      { slug: 'roll-avocado-dulce', name: 'Avocado Dulce', description: 'Langostinos apanados y Philadelphia, envuelto en palta con salsa teriyaki.', price: 25000 },
      { slug: 'roll-hay', name: 'Hay', description: 'Langostinos apanados, palta y Philadelphia, envuelto en queso fundido.', price: 25000 },
      { slug: 'roll-tamasake', name: 'Tamasake', description: 'Salmón, Philadelphia y palta, envuelto en tamago, maracuyá, miel y batata frita. Sin arroz.', price: 27000 },
      { slug: 'roll-nokunsei', name: 'Nokunsei', description: 'Salmón ahumado y queso Philadelphia.', price: 26000 },
      { slug: 'roll-kan', name: 'Kan', description: 'Salmón acevichado, queso Philadelphia y palta.', price: 25000 },
      { slug: 'roll-teyki', name: 'Teyki', description: 'Salmón en tempura, langostino cocido y palta, envuelto en salmón, batata frita y miel.', price: 26000 },
      { slug: 'roll-smok', name: 'Smok', description: 'Salmón ahumado, Philadelphia y palta, envuelto en palta, salsa picante y togarashi.', price: 27000 },
      { slug: 'roll-joku', name: 'Joku', description: 'Arroz, salmón fresco, langostino apanado, palta y Philadelphia, envuelto en pan, coronado con cebiche y jalapeño.', price: 27000 },
      { slug: 'roll-kiiro', name: 'Kiiro', description: 'Langostino, palta y Philadelphia, envuelto en salmón con salsa de ajíes amarillos.', price: 26000 },
    ],
  },
  {
    slug: 'calientes', name: 'Rolls calientes', addons: SUSHI_ADDONS,
    products: [
      sinPrecio('caliente-hiro', 'Hiro'),
      sinPrecio('caliente-hiro-bis', 'Hiro Bis'),
      sinPrecio('caliente-phila-caramel', 'Phila Caramel'),
      sinPrecio('caliente-hotto-sebiche', 'Hotto Sebiche'),
      sinPrecio('caliente-chie', 'Chie'),
      sinPrecio('caliente-eiko', 'Eiko'),
      sinPrecio('caliente-mayone', 'Mayone'),
      sinPrecio('caliente-ebi-furai-fried', 'Ebi Furai Fried'),
    ],
  },
  {
    slug: 'niguiris', name: 'Niguiris', addons: SUSHI_ADDONS,
    products: [
      sinPrecio('niguiri-sake', 'Sake Niguiri'),
      sinPrecio('niguiri-shake-sashimi', 'Shake Sashimi'),
      sinPrecio('niguiri-smoki', 'Smoki Niguiri'),
      sinPrecio('niguiri-enjo', 'Niguiri Enjo'),
    ],
  },
  {
    slug: 'geishas', name: 'Geishas', addons: SUSHI_ADDONS,
    products: [
      sinPrecio('geisha-tradicionales', 'Geishas Tradicionales'),
      sinPrecio('geisha-joakina', 'Geisha Joakina'),
      sinPrecio('geisha-hot', 'Geisha Hot'),
      sinPrecio('geisha-ebi', 'Ebi Geisha'),
      sinPrecio('geisha-tiradito-de-salmon', 'Tiradito de Salmón'),
    ],
  },
  {
    slug: 'combinados', name: 'Combinados', addons: SUSHI_ADDONS,
    intro: 'Son a elección del sushi man, con opciones de nuestros rolls especiales y rebozados.',
    products: [
      { slug: 'combinado-omakase-24', name: 'Omakase', units: '24 unidades', description: '16 especiales y 8 rebozadas.', price: 73500 },
      { slug: 'combinado-especial-20', name: 'Especial', units: '20 unidades', description: '16 especiales y 4 rebozadas.', price: 61500 },
      { slug: 'combinado-especial-12', name: 'Especial', units: '12 unidades', description: '8 especiales y 4 rebozadas.', price: 40000 },
      { slug: 'combinado-omakase-premium-26', name: 'Omakase Premium', units: '26 unidades', description: '8 especiales, 8 rebozadas y 10 Ebi Furai.', price: 79000 },
      { slug: 'combinado-tradicional-salmon-20', name: 'Tradicional de Salmón', units: '20 unidades', description: 'New York, Philadelphia, Sake Maki, Phila Maki y Niguiris.', price: 68000 },
      { slug: 'combinado-vegetariano-20', name: 'Vegetariano', units: '20 unidades', description: '8 makis, 8 uramakis y 4 rebozadas.', price: 49500 },
      { slug: 'combinado-joakina-30', name: 'Joakina', units: '30 unidades', description: '16 especiales, 10 uramakis y 4 rebozadas.', price: 79500 },
      { slug: 'combinado-hot-20', name: 'Hot', units: '20 unidades', description: '20 unidades rebozadas.', price: 56500 },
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
      choices: p.choices ?? [],
      variants: (p.variants ?? []).map((v) => ({ id: v.slug, slug: v.slug, name: v.name, price: String(v.price), active: true })),
    })),
  }]))
}
