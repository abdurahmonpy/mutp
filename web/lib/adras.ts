/**
 * Adras naqshi: matn urug'idan har doim bir xil naqsh chiqadi.
 * Haqiqiy adrasdagidek o'rish iplari tutam-tutam bo'yaladi, shuning uchun shakl chetlari tishli.
 */
export const PALETTES = {
  anor: { name: 'Anor', main: '#c2143c', deep: '#4b0a20', colors: ['#c2143c', '#f6efe6', '#1f2b6c', '#f2a71b', '#7d0f2c'] },
  nil: { name: 'Nil', main: '#23409f', deep: '#0d1a4d', colors: ['#23409f', '#eef1f4', '#f0a81e', '#101c4d', '#d8365a'] },
  zafaron: { name: 'Zaʼfaron', main: '#a85a00', deep: '#3f1d06', colors: ['#f0a215', '#fbf3e2', '#a3172f', '#26314f', '#d97708'] },
  firuza: { name: 'Firuza', main: '#007179', deep: '#04333d', colors: ['#00808a', '#f1f3ec', '#c2143c', '#f0b93a', '#043f4a'] },
  binafsha: { name: 'Binafsha', main: '#6a2b86', deep: '#2a0f3f', colors: ['#6a2b86', '#f7eef0', '#ee9a1f', '#d23a6c', '#33144a'] },
  tun: { name: 'Tun', main: '#35313f', deep: '#17151e', colors: ['#1c1a24', '#efebe4', '#c2143c', '#e9a72a', '#4a4658'] },
} as const
export type PaletteKey = keyof typeof PALETTES
export type Palette = { name: string; main: string; deep: string; colors: readonly string[] }

const channels = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const toHex = (c: number[]) => `#${c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`
const mix = (a: string, b: string, k: number) => { const y = channels(b); return toHex(channels(a).map((v, i) => v + (y[i] - v) * k)) }
const light = (h: string) => { const [r, g, b] = channels(h).map(v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
export const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }

/** Ustozning o'z rangi: "x-1f7a4d". Undan ham to'liq adras to'qiladi, tugmadagi oq yozuv o'qiladigan qilib to'qlashtiriladi. */
function custom(hex: string): Palette {
  let main = hex
  while (contrast(main, '#ffffff') < 4.6) main = mix(main, '#000000', .08)
  const [r, g, b] = channels(main)
  const cool = r >= b
  return { name: 'Oʻz rangim', main, deep: mix(main, '#0b0612', .68), colors: [hex, '#f7f0e7', cool ? '#1f2b6c' : '#c2143c', '#f2a71b', toHex([r * .42, g * .42, b * .42])] }
}
export const isPalette = (key: string) => Object.hasOwn(PALETTES, key) || /^x-[0-9a-f]{6}$/.test(key)
export const palette = (key: string): Palette => Object.hasOwn(PALETTES, key) ? PALETTES[key as PaletteKey] : isPalette(key) ? custom(`#${key.slice(2)}`) : PALETTES.anor

function random(seed: string) {
  let h = 1779033703 ^ seed.length
  for (const c of seed) h = Math.imul(h ^ c.codePointAt(0)!, 3432918353), h = (h << 13) | (h >>> 19)
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

type Motif = (u: number, v: number) => number
// u, v: motiv markazidan masofa (0..1). Qiymat 1 dan oshsa motivdan tashqarida.
const MOTIFS: Motif[] = [
  (u, v) => Math.hypot(u * 1.15, v), // oy
  (u, v) => u * 0.95 + v * 0.95, // tumor
  (u, v) => Math.hypot(u * (1.05 + v * 0.9), v * 0.98), // bodom
  (u, v) => Math.max(u * 1.1, v * 0.8 + u * 0.45), // sandiq
  (u, v) => Math.hypot(u * 1.1, v) * (1 + 0.16 * Math.cos(Math.atan2(v, u + 1e-6) * 8)), // anor guli
]

export type Weave = { width: number; height: number; paths: { color: string; d: string }[]; ground: string }

export function weave(seed: string, key: string, opts: { threads?: number; rows?: number; fringe?: number; scale?: number } = {}): Weave {
  const { threads = 120, rows = 90, fringe = 0, scale = 1 } = opts
  const rnd = random(seed || 'ustozxona')
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]
  const c = palette(key).colors
  const tileW = Math.round((30 + rnd() * 22) * scale / 2) * 2
  const tileH = Math.round(tileW * (1.25 + rnd() * 0.75))
  const big = pick(MOTIFS), small = pick(MOTIFS)
  const rest = [c[2], c[3], c[4]].sort(() => rnd() - 0.5)
  // Halqalar: tashqaridan ichkariga
  const ringsA = [c[1], rest[0], c[1], rest[1], c[0], rest[2]]
  const edgesA = [0.98, 0.88, 0.66, 0.56, 0.36, 0.17].map(e => e + (rnd() - 0.5) * 0.06)
  const ringsB = [rest[1], c[1], rest[2]]
  const edgesB = [0.56, 0.4, 0.22].map(e => e + (rnd() - 0.5) * 0.08)
  const shiftX = Math.floor(rnd() * tileW), shiftY = Math.floor(rnd() * tileH)
  const tooth = 2.2 * scale + rnd() * 2.4 * scale

  const ring = (d: number, edges: number[], colors: string[]) => {
    let hit: string | null = null
    for (let i = 0; i < edges.length && d < edges[i]; i++) hit = colors[i]
    return hit
  }
  const at = (x: number, y: number) => {
    const fold = (p: number, size: number) => Math.abs((((p % size) + size) % size) / size * 2 - 1)
    const a = ring(big(fold(x, tileW), fold(y, tileH)), edgesA, ringsA)
    return a ?? ring(small(fold(x + tileW / 2, tileW), fold(y + tileH / 2, tileH)), edgesB, ringsB) ?? c[0]
  }

  const runs = new Map<string, string>()
  let bundle = 0, left = 0
  for (let x = 0; x < threads; x++) {
    if (left-- <= 0) { left = 1 + Math.floor(rnd() * 2.4); bundle = (rnd() - 0.5) * 2 * tooth }
    const slip = bundle + (rnd() - 0.5) * tooth * 0.5
    const end = rows - (fringe ? Math.floor((0.25 + 0.75 * rnd()) * fringe * (left % 2 ? 1 : 0.7)) : 0)
    let from = 0, color = at(x + shiftX, shiftY + slip)
    for (let y = 1; y <= end; y++) {
      const next = y === end ? '' : at(x + shiftX, y + shiftY + slip)
      if (next === color) continue
      runs.set(color, `${runs.get(color) ?? ''}M${x} ${from}v${y - from}`)
      from = y; color = next
    }
  }
  return { width: threads, height: rows, ground: c[0], paths: [...runs].map(([color, d]) => ({ color, d })) }
}

export function adrasSvg(w: Weave, fringe = false) {
  const body = w.paths.map(p => `<path d="${p.d}" stroke="${p.color}"/>`).join('')
  const ground = fringe ? '' : `<rect width="${w.width}" height="${w.height}" fill="${w.ground}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.width} ${w.height}" preserveAspectRatio="xMidYMid slice">${ground}<g transform="translate(.5)" stroke-width="1.08" fill="none">${body}</g></svg>`
}
