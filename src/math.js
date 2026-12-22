// Small deterministic toolkit. Nothing here touches Three.js or the DOM.
export const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const TAU = Math.PI * 2

export function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}
/** Seeded stream with the handful of draws the recipes need. */
export function stream(seed) {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next.range = (a, b) => a + (b - a) * next()
  next.int = (a, b) => Math.floor(a + (b - a + 1) * next())
  next.pick = list => list[Math.floor(next() * list.length)]
  next.sign = () => next() < .5 ? -1 : 1
  next.about = (x, spread = .1) => x * (1 + (next() * 2 - 1) * spread)
  return next
}
export const rgb = c => typeof c === 'number' ? [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255] : c
export const blend = (a, b, t) => { a = rgb(a); b = rgb(b); return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)] }
export const shade = (c, k) => rgb(c).map(v => clamp(v * k))

const perm = new Uint8Array(512)
{
  const r = stream(1871), p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]] }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]
}
const fade = t => t * t * t * (t * (t * 6 - 15) + 10)
const grad = (h, x, y, z) => {
  const u = (h &= 15) < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z
  return (h & 1 ? -u : u) + (h & 2 ? -v : v)
}
/** Gradient noise in about [-1, 1]. A positive integer `period` makes it tile. */
export function noise(x, y, z, period = 256) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z)
  const w = n => ((n % period) + period) % period & 255
  const x0 = w(X), x1 = w(X + 1), y0 = w(Y), y1 = w(Y + 1), z0 = w(Z), z1 = w(Z + 1)
  x -= X; y -= Y; z -= Z
  const u = fade(x), v = fade(y), t = fade(z), g = (a, b, c, dx, dy, dz) => grad(perm[perm[perm[a] + b] + c], dx, dy, dz)
  return mix(
    mix(mix(g(x0, y0, z0, x, y, z), g(x1, y0, z0, x - 1, y, z), u), mix(g(x0, y1, z0, x, y - 1, z), g(x1, y1, z0, x - 1, y - 1, z), u), v),
    mix(mix(g(x0, y0, z1, x, y, z - 1), g(x1, y0, z1, x - 1, y, z - 1), u), mix(g(x0, y1, z1, x, y - 1, z - 1), g(x1, y1, z1, x - 1, y - 1, z - 1), u), v), t)
}
