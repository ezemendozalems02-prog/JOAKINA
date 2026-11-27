/**
 * Asociación automática de fotos con productos por nombre de archivo.
 *
 * - Normaliza: minúsculas, sin tildes, sin extensión ni caracteres especiales.
 * - Exacta: todas las palabras del producto están en el archivo y lo que sobra es "contexto"
 *   del producto (su categoría, unidades o variantes). Ej.: "new-york-roll.jpg" → New York.
 * - Aproximada: tolera errores de tipeo y palabras pegadas ("newyork", "philadelfia").
 * - Nunca asigna sola si hay varios productos posibles o la confianza es baja: queda pendiente.
 */

export const AUTO_MIN = 0.8      // confianza mínima para asignar sola
export const SUGGEST_MIN = 0.5   // por debajo, ni se sugiere
const MARGIN = 0.1               // distancia mínima con el segundo candidato

// Palabras de archivo que no dicen nada del producto.
const NOISE = new Set(['img', 'image', 'imagen', 'foto', 'fotos', 'photo', 'pic', 'final', 'copia', 'copy', 'web', 'hd', 'edit', 'editada', 'version', 'v', 'jpg', 'jpeg', 'png', 'webp', 'de', 'del', 'la', 'el', 'con', 'y', 'en', 'joakinasushi', 'whatsapp', 'at'])
const SHARED_CONTEXT = ['unidades', 'unidad', 'u', 'un', 'x', 'pieza', 'piezas', 'pz', 'pzs']

// Palabras con las que la gente nombra las fotos de cada categoría.
const CATEGORY_WORDS = {
  sushi: ['sushi', 'roll', 'rolls', 'maki', 'makis', 'uramaki', 'tradicional', 'tradicionales'],
  rolls: ['roll', 'rolls', 'especial', 'especiales', 'sushi'],
  entradas: ['entrada', 'entradas'],
  principales: ['principal', 'principales', 'plato', 'platos', 'caliente'],
  adicionales: ['adicional', 'adicionales', 'extra', 'extras'],
  combinados: ['combinado', 'combinados', 'combo', 'combos', 'bandeja', 'tabla'],
}

export function normalize(text) {
  return String(text ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' y ')
    .replace(/([a-z])(\d)/g, '$1 $2').replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const tokens = (text) => normalize(text).split(' ').filter(Boolean)

/** Palabras útiles de un nombre de archivo (sin extensión, ruido, fechas ni "(1)"). */
export function fileTokens(fileName) {
  const base = String(fileName).replace(/\.[a-z0-9]{2,5}$/i, '').replace(/\(\d+\)$/, '')
  return tokens(base).filter((t) => !NOISE.has(t) && !(/^\d+$/.test(t) && t.length >= 4))
}

function levenshtein(a, b) {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i]
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[b.length]
}
const ratio = (a, b) => (a === b ? 1 : 1 - levenshtein(a, b) / Math.max(a.length, b.length))

// Nombres de carpeta de las fotos del local → sección de la carta.
const FOLDERS = {
  sushiclasico: 'sushi', rollespecial: 'rolls', rollsespeciales: 'rolls', especiales: 'rolls', rollcalientes: 'calientes', rollscalientes: 'calientes',
  niguiris: 'niguiris', geishas: 'geishas', entradas: 'entradas', platosprincipales: 'principales', combinados: 'combinados', adicionales: 'adicionales',
}

/** "62_Joakina_SushiClasico_NEWYORK.jpg" → { categoryKey: 'sushi', name: 'NEWYORK.jpg' }. */
export function parsePhotoName(fileName) {
  const m = /^(?:\d+[_ -]+)?joakina[_ -]+([a-z]+)[_ -]+(.+)$/i.exec(String(fileName))
  const categoryKey = m ? FOLDERS[m[1].toLowerCase()] : undefined
  return categoryKey ? { categoryKey, name: m[2] } : { categoryKey: null, name: String(fileName) }
}

// Otros nombres con los que se conoce un producto (por su identificador interno).
const ALIASES = { 'principal-teriyaki': ['Teriyaki'] }

/** Prepara la carta para comparar: [{ id, name, label, category, nameTokens, context }]. */
export function buildIndex(menu) {
  return Object.entries(menu).flatMap(([key, cat]) => cat.items.map((p) => {
    const nameTokens = tokens(p.name).filter((t) => !NOISE.has(t))
    const units = tokens(p.units)
    const context = new Set([
      ...SHARED_CONTEXT, ...(CATEGORY_WORDS[key] ?? []), ...tokens(cat.label), ...tokens(key), ...units,
      ...(p.variants ?? []).flatMap((v) => tokens(v.name)), ...(p.choices ?? []).flatMap((c) => tokens(c)),
      // El slug interno sirve de alias (ej. "roll-ebi-furai", "combinado-especial-20").
      ...tokens(p.slug ?? ''),
    ])
    return {
      id: p.id, name: p.name, units: p.units ?? '', category: cat.label, categoryKey: key, image: p.image ?? '',
      label: `${p.name}${p.units ? ` · ${p.units}` : ''}`, nameTokens, context,
      aliases: (ALIASES[p.slug] ?? []).map((a) => tokens(a)),
    }
  }))
}

/** Puntaje de 0 a 1 entre las palabras de un archivo y un producto. */
export function scoreProduct(ft, product) {
  const { nameTokens: N, context: C } = product
  if (!ft.length || !N.length) return 0
  const F = new Set(ft)
  const nameSet = new Set(N)
  // Un dígito suelto que no es del producto suele ser una copia ("california-roll-1").
  const extra = ft.filter((t) => !nameSet.has(t) && !C.has(t) && !/^\d$/.test(t))
  if (N.every((t) => F.has(t))) {
    if (!extra.length) return 1
    // Están todas las palabras pero sobran otras: depende de cuántas.
    return Math.max(0.55, 0.92 - 0.14 * extra.length)
  }
  // Aproximada por palabra (errores de tipeo).
  const best = (t, pool) => Math.max(0, ...pool.map((x) => ratio(t, x)))
  const nameScore = N.reduce((s, n) => s + best(n, ft), 0) / N.length
  const unexplained = ft.filter((t) => best(t, N) < 0.75 && !C.has(t) && !/^\d$/.test(t)).length
  // Una letra de diferencia en una palabra (≈ 0.83) todavía es una coincidencia confiable.
  const curve = nameScore >= 0.8 ? 0.82 + (nameScore - 0.8) * 0.5 : nameScore * 0.92
  const byWord = curve - 0.12 * unexplained
  // Aproximada con las palabras pegadas ("newyork" ↔ "new york").
  const core = ft.filter((t) => !C.has(t) || nameSet.has(t)).join('')
  const joined = ratio(core, N.join('')) * 0.9
  return Math.max(0, Math.min(0.94, Math.max(byWord, joined)))
}

/**
 * Busca el producto de un archivo.
 * Devuelve { productId|null, score, status: 'identificado'|'pendiente', reason, suggestions: [{ id, label, score }] }.
 */
export function matchFile(fileName, fullIndex) {
  const parsed = parsePhotoName(fileName)
  // Si el nombre indica la sección, sólo se busca ahí.
  const scoped = parsed.categoryKey ? fullIndex.filter((p) => p.categoryKey === parsed.categoryKey) : []
  const index = scoped.length ? scoped : fullIndex
  const ft = fileTokens(parsed.name)
  if (!ft.length) return { productId: null, score: 0, status: 'pendiente', reason: 'El nombre del archivo no dice qué producto es.', suggestions: [] }
  const ranked = index
    .map((p) => ({ id: p.id, label: `${p.label} (${p.category})`, score: Math.max(scoreProduct(ft, p), ...p.aliases.map((a) => scoreProduct(ft, { nameTokens: a, context: p.context }))) }))
    .filter((r) => r.score >= SUGGEST_MIN)
    .sort((a, b) => b.score - a.score)
  const [first, second] = ranked
  const suggestions = ranked.slice(0, 4).map((r) => ({ ...r, score: Math.round(r.score * 100) / 100 }))
  if (!first) return { productId: null, score: 0, status: 'pendiente', reason: 'Sin coincidencia en la carta.', suggestions }
  if (second && first.score - second.score < MARGIN) {
    return { productId: null, score: first.score, status: 'pendiente', reason: `Varios productos posibles: ${ranked.filter((r) => first.score - r.score < MARGIN).slice(0, 3).map((r) => r.label).join(', ')}.`, suggestions }
  }
  if (first.score < AUTO_MIN) {
    return { productId: null, score: first.score, status: 'pendiente', reason: `Coincidencia dudosa con ${first.label}. Confirmala a mano.`, suggestions }
  }
  return { productId: first.id, score: first.score, status: 'identificado', reason: first.score === 1 ? 'Coincidencia exacta.' : 'Coincidencia aproximada.', suggestions }
}

/**
 * Evita que dos archivos apunten al mismo producto: se queda el de mayor puntaje
 * (o el asignado a mano) y los demás pasan a pendientes.
 */
export function resolveConflicts(rows) {
  const owner = new Map()
  // Una foto ya guardada sigue siendo la dueña de su producto; si no, gana la asignada a mano o la de mayor puntaje.
  const rank = (x) => (x.status === 'listo' ? 3 : 0) + (x.manual ? 2 : 0) + (x.score || 0)
  for (const r of rows) {
    if (!r.productId || r.status === 'error') continue
    const cur = owner.get(r.productId)
    if (!cur || rank(r) > rank(cur)) owner.set(r.productId, r)
  }
  return rows.map((r) => {
    if (r.status === 'listo' || r.status === 'subiendo' || r.status === 'error') return r
    if (!r.productId || owner.get(r.productId) === r) {
      return r.conflict ? { ...r, conflict: false, status: r.productId ? 'identificado' : 'pendiente', reason: r.manual ? 'Asignada a mano.' : r.reason } : r
    }
    const taken = owner.get(r.productId).status === 'listo'
    return { ...r, conflict: true, status: 'pendiente', reason: taken ? 'Este producto ya recibió otra foto en esta carga.' : 'Otro archivo ya está asignado a este producto.' }
  })
}
