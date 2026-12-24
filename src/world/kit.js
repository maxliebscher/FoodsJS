import * as W from '../ware.js'
import * as P from '../parts.js'
import { TAU, blend, clamp, mix, noise, shade, smooth } from '../math.js'

// Helpers shared by the kitchens of the world.
export { W, P, TAU, blend, clamp, mix, noise, shade, smooth }
export const menu = (D, place) => (id, de, en, course, from, build, more = {}) => { D[id] = { id, de, en, course, from, build, size: .13, place, ...more } }
export const hue = (m, t) => Array.isArray(t) ? m.r.pick(t) : t
export const ring = (m, n, r, fn, o = m.r() * TAU) => { for (let i = 0; i < n; i++) { const a = o + i / n * TAU; m.at([Math.cos(a) * r, 0, Math.sin(a) * r], { ry: -a }, () => fn(i, a)) } }
export const dome = (r, h, y = 0) => (x, z) => y + h * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (r * r)))
/** Scatter small things over a surface. `floor` is a height or (x, z) => height. */
export const strew = (m, n, { r, floor = 0, tilt = .35 }, fn) => { for (let i = 0; i < n; i++) { const a = m.r() * TAU, d = Math.sqrt(m.r()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d; m.at([x, typeof floor === 'function' ? floor(x, z) : floor, z], { ry: m.r() * 6, rz: m.r.range(-tilt, tilt) }, () => fn(i)) } }
export const grains = (m, n, { tint = [0xf6f1e2, 0xefe8d4], size = .0034, fat = .4, skin = 'boiled', ...o }) => strew(m, n, { tilt: .6, ...o }, () => m.ball([size, size * fat, size * fat], { skin, tint: hue(m, tint), seg: 6, warp: 0 }))
export const dice = (m, n, { tint, size = .007, skin = 'boiled', ...o }) => strew(m, n, o, () => P.cube(m, size * m.r.range(.85, 1.15), { skin, tint: hue(m, tint), seg: 10 }))
export const rice = (m, { r = .05, h = .022, y = 0, n = 420, tint = [0xf6f1e2, 0xefe8d4], lump = .06, size } = {}) => m.at([0, y, 0], () => { P.mound(m, { r, h, skin: 'curd', tint: shade(Array.isArray(tint) ? tint[0] : tint, .92), lump }); grains(m, n, { r: r * .97, floor: dome(r, h), tint, size }) })
export const chunks = (m, n, { size = .012, tint = 0x7c3f1d, skin = 'roast', tall = .8, warp = .24, pow = 3, floor = 0, r = .04 }) => m.heap(n, { r, size: size * .9, floor: typeof floor === 'function' ? floor : () => floor, tall }, (i, p) => m.at([p.x, p.y - size * .3, p.z], { ry: p.a, rx: p.a * .6 }, () => m.ball([size * 1.15, size * .8, size * .95], { pow, skin, tint: shade(hue(m, tint), m.r.range(.88, 1.12)), warp, seg: 18 })))
export const orbs = (m, n, { size = .006, tint, skin = 'boiled', tall = .8, floor = 0, r = .04, seg = 12, warp = .04, long = 1 }) => m.heap(n, { r, size, floor: typeof floor === 'function' ? floor : () => floor, tall }, (i, p) => m.at([p.x, p.y, p.z], { ry: p.a, rx: m.r.range(-.5, .5) }, () => m.ball([size * long, size, size], { skin, tint: shade(hue(m, tint), m.r.range(.88, 1.12)), seg, warp })))
export const scallion = (m, n, o) => strew(m, n, o, () => m.lathe([[.0014, 0], [.003, 0], [.003, .0022], [.0014, .0022]], { hard: true, skin: 'leaf', tint: hue(m, [0x5f9a35, 0x8fbf55, 0xd8e6ae]), seg: 9 }))
export const seeds = (m, n, { tint = 0xf1e2ba, size = .0013, ...o }) => strew(m, n, o, () => m.ball([size * 1.5, size * .6, size], { skin: 'seed', tint: hue(m, tint), seg: 6, warp: 0 }))
export const ware = (m, fn) => m.item('ware', 'ware', fn)
export const log = (m, len, r, o = {}) => m.tube([[-len / 2, r, 0], [0, r, 0], [len / 2, r, 0]], r, { seg: 18, steps: 6, ...o })
export const stick = (m, len, { r = .0014, y = .004, tint = 0xc9a566 } = {}) => ware(m, () => m.tube([[-len / 2, y, 0], [0, y, 0], [len / 2, y, 0]], v => r * (1 - .3 * v), { skin: 'wood', tint, seg: 7, steps: 2 }))
export const chopsticks = (m, x, z, ry = 0, y = 0, tint = 0x4a1a12) => m.at([x, y, z], { ry }, () => { for (const e of [-1, 1]) ware(m, () => m.tube([[-.105, .0034, e * .006], [0, .0034, e * .005], [.105, .0026, e * .0035]], v => .0033 - .0014 * v, { skin: 'glaze', tint, seg: 8, steps: 2 })) })
export const dip = (m, x, z, tint, { r = .028, h = .018, look = 'plain', skin = 'sauce', k = .7, name = 'dip', stuff = 'soup' } = {}) => m.at([x, 0, z], () => { const b = W.bowl(m, r, h, look, { foot: .6 }); m.item(name, stuff, () => P.fill(m, b.fill(k), { skin, tint })) })
/** A cut banana leaf that wilts with the food on it. */
export const leafBed = (m, w = .3, d = .19, tint = 0x4d7d2c, name = 'leaf') => m.item(name, 'leaf', () => { const s = m.r() * 90; m.sheet({ nu: 26, nv: 60, wrap: false, skin: 'leaf', tint: (u, v) => blend(tint, 0xb9cf7a, Math.abs(u - .5) < .025 ? .8 : .22 * (Math.sin(v * 170 + Math.abs(u - .5) * 26) > .75)), f: (u, v) => { const e = Math.abs(v * 2 - 1), k = d / 2 * Math.sqrt(Math.max(0, 1 - e ** 7)) + .002, z = (u * 2 - 1) * k, x = (v - .5) * w; return [x, .0022 + .0022 * Math.max(0, noise(x * 22 + s, z * 22, 1)) + .002 * Math.exp(-((z / .005) ** 2)), z] } }) })
export function steamer(m, r = .1, h = .042) {
  const s = { skin: 'wood', tint: 0xd2ac68, grain: [.5, 2, .5] }
  ware(m, () => {
    m.lathe([[r, 0], [r, h], [r - .005, h], [r - .005, .001]], { ...s, hard: true, seg: 72 })
    for (const y of [.003, h - .013]) m.lathe([[r + .0002, y], [r + .0026, y + .001], [r + .0026, y + .009], [r + .0002, y + .01]], { ...s, tint: 0xb98e4c, hard: true, seg: 72 })
    for (let i = -9; i <= 9; i++) { const z = i * r * .104, w = Math.sqrt(Math.max(0, (r - .005) ** 2 - z * z)); if (w > .01) m.at([0, .012, z], () => m.block([w * 2, .003, r * .088], { ...s, round: .1, seg: 12 })) }
  })
  return { y: .015, r: r - .008 }
}
/** Half-moon pasty, folded edge towards +Z. */
export const pasty = (m, { r = .032, h = .019, tint = 0xf0e2b8, brown = 0xb87428, skin = 'boiled', crimp = .03, n = 26, patch = 1.5 } = {}) => { const s = m.r() * 90; m.sheet({ nu: 64, nv: 18, skin, heat: .7, tint: (u, v, p) => blend(tint, brown, clamp(noise(p[0] * 60 + s, p[2] * 60, 1) * patch)), f: (u, v) => { const A = u * TAU, q = Math.sin(A), half = v * 2 - 1, R = r * Math.sqrt(Math.max(0, 1 - Math.abs(half) ** 3)) + .0001, x = Math.cos(A) * R, z = q * R * (q > 0 ? .92 * (1 + crimp * Math.sin(A * n) * (1 - Math.abs(half))) : .24); return [x, h / 2 + half * h / 2 * (1 - Math.min(1, (z / (r * 1.06)) ** 2) * .72), z - r * .37] } }) }
export const mussel = (m, s = 1, meat = 0xe58a2c) => { for (const e of [-1, 1]) m.at([0, .003 * s, 0], { rx: e * .55 }, () => m.sheet({ nu: 26, nv: 8, skin: 'berry', tint: 0x1c2030, f: (u, v) => { const a = u * TAU, c = Math.cos(a); return [c * .021 * v * s, .009 * (1 - v * v) * s, Math.sin(a) * .0115 * v * (1 - .35 * c) * s] } })); m.at([.001, .006 * s, 0], () => m.ball([.0125 * s, .0055 * s, .0065 * s], { skin: 'fillet', tint: meat, warp: .2, seg: 16 })) }
export const shrimp = (m, s = 1, tint = 0xd9481c, pale = 0xf5b691) => { m.tube([[-.018, .004, .004], [-.008, .009, -.009], [.01, .009, -.008], [.018, .004, .006], [.008, .003, .013]].map(p => p.map(v => v * s)), v => s * .0082 * (1 - .55 * v) * (1 + .08 * Math.sin(v * 40)), { skin: 'fillet', tint: (u, v) => blend(tint, pale, .5 + .5 * Math.sin(v * 40)), seg: 14 }); m.at([.006 * s, .003 * s, .015 * s], { ry: 2.6 }, () => m.leaf({ skin: 'skin', tint, len: .009 * s, wid: .004 * s, nu: 4, nv: 5, curl: .2 })) }
export const cob = (m, { len = .14, r = .019, tint = 0xf0c13a, husk = false } = {}) => { const s = m.r() * 90
  m.at([0, r, 0], () => m.sheet({ nu: 78, nv: 96, skin: 'boiled', heat: .7, tint: (u, v) => shade(hueAt(tint, Math.floor(u * 13), Math.floor(v * 24), s), .8 + .25 * Math.abs(Math.sin(v * 24 * Math.PI)) * Math.abs(Math.sin(u * 13 * Math.PI))), f: (u, v) => { const a = u * TAU, k = .86 + .16 * Math.sqrt(Math.abs(Math.sin(u * 13 * Math.PI)) * Math.abs(Math.sin(v * 24 * Math.PI))), R = r * k * Math.min(1, Math.sqrt(Math.max(0, 1 - ((v - .42) / .59) ** 6)) * (1 - .3 * v * v)) * (v === 0 || v === 1 ? 0 : 1); return [(v - .5) * len, Math.cos(a) * R, Math.sin(a) * R] } }))
  if (husk) m.item('husk', 'leaf', () => { for (let i = 0; i < 5; i++) m.at([-len * .46, r * .55, 0], { ry: Math.PI + (i - 2) * .32, rz: .05 + .1 * (i & 1) }, () => m.leaf({ tint: 0xb9bf78, len: len * .75, wid: .016, tip: .2, curl: -.15, fold: .3 })) }) }
const hueAt = (t, i, j, s) => Array.isArray(t) ? t[Math.floor(Math.abs(Math.sin(i * 12.9 + j * 78.2 + s) * 43758.5)) % t.length] : t
export const banana = (m, { len = .15, r = .0155, tint = 0xf0c93a } = {}) => m.tube([[-.5, .14, .2], [-.42, .05, .1], [-.2, 0, -.03], [.1, 0, -.08], [.36, 0, .02], [.5, .03, .14]].map(([x, y, z]) => [x * len, r + y * len * .3, z * len]), v => r * (v < .12 ? .34 + .3 * v / .12 : v > .93 ? .5 : 1 - .5 * Math.abs(v - .55) ** 2.2 * 2), { skin: 'peel', seg: 20, steps: 7, section: u => 1 + .035 * Math.cos(u * TAU * 5), tint: (u, v) => v < .05 || v > .965 ? 0x4a3a1c : v < .13 ? blend(0x9fa542, tint, (v - .05) * 12) : tint })
export const coconut = (m, r = .048, whole = false) => {
  if (whole) return m.at([0, r * .95, 0], { rz: .3 }, () => m.ball([r * 1.06, r, r], { skin: 'root', tint: 0x6b4526, warp: .04, seg: 34, grain: [.3, 2, 2] }))
  m.lathe([[0, 0], [r * .45, r * .06], [r * .84, r * .42], [r, r * .95], [r * .955, r * .96]], { skin: 'root', tint: 0x5f3b20, seg: 44, steps: 4 })
  m.lathe([[r * .96, r * .96], [r * .8, r * .93], [r * .66, r * .5], [r * .35, r * .22], [0, r * .17]], { skin: 'white', tint: 0xfaf8f0, seg: 44, steps: 4 })
}
export const mango = (m, { r = .032, tint = 0xe8a52c, blush = 0xb43c26 } = {}) => m.at([0, r * .85, 0], { ry: m.r() * 6 }, () => { const s = m.r() * 9; m.ball([r * 1.4, r * .88, r], { skin: 'peel', seg: 32, warp: .04, tint: (u, v, p) => blend(tint, p[0] > 0 ? blush : 0x7d9238, clamp(Math.abs(p[0]) / r * .7 + noise(p[0] * 40 + s, p[1] * 40, p[2] * 40) * .5 - .1)), shape: q => { q[2] += q[0] * q[0] * 5; return q } }) })
export const teapot = (m, r = .05, look = 'celadon', { lid = true, tall = 1 } = {}) => { const s = typeof look === 'string' ? W.styles[look] : look, H = r * 1.55 * tall; ware(m, () => {
  const body = [[0, .003], [r * .55, .001], [r * .6, .004], [r, H * .42], [r * .86, H * .78], [r * .45, H * .96], [r * .42, H]]
  m.lathe(body, { ...s, seg: 52, steps: 5 }); W.lines(m, s, body, 4, -1, 52)
  if (lid) m.lathe([[r * .5, H * .955], [r * .46, H * .99], [r * .3, H * 1.09], [r * .1, H * 1.13], [r * .07, H * 1.17], [r * .13, H * 1.24], [0, H * 1.29]], { ...s, seg: 40, steps: 4 })
  m.tube([[-r * .8, H * .34, 0], [-r * 1.2, H * .46, 0], [-r * 1.42, H * .8, 0], [-r * 1.68, H * .98, 0]], v => r * (.21 - .12 * v), { ...s, seg: 14 })
  m.tube([[r * .82, H * .8, 0], [r * 1.35, H * .88, 0], [r * 1.5, H * .52, 0], [r * .9, H * .28, 0]], r * .075, { ...s, seg: 10 }) }) }
/** Tentacle, rib, bone: things that recur. */
export const bone = (m, len = .1, r = .008, tint = 0xe3d2ae) => { const X = len / 2 + r * .8, K = Math.min(r * 1.25, X * .6)
  m.at([0, r, 0], () => m.sheet({ nu: 20, nv: 34, skin: 'bone', tint, flip: true, f: (u, v) => { const a = u * TAU, x = -Math.cos(v * Math.PI) * X, d = X - Math.abs(x), k = d < K ? 1.22 * Math.sqrt(Math.max(0, 1 - (1 - d / K) ** 2)) : mix(1.22, .68, smooth(K, K * 2.6, d)), z = Math.sin(a) * r * k * (1 + .16 * smooth(K * 2.4, K, d)); return [x - Math.sign(x) * r * .42 * Math.exp(-((z / (r * .42)) ** 2)) * smooth(K * 1.5, 0, d), Math.cos(a) * r * k * (1 - .06 * smooth(K * 2.4, K, d)), z] } })) }
export const ribs = (m, n, { step = .019, len = .11, h = .026, tint = 0x6e2c12, skin = 'roast' } = {}) => { const w = n * step
  m.block([w, h, len], { skin, tint, round: .16, warp: .05, seg: 52, shape: q => { q[1] *= 1 + .16 * Math.cos((q[0] / step + n / 2 + .5) * TAU); return q } })
  for (let i = 0; i < n; i++) m.at([(i - (n - 1) / 2) * step, h * .36, len * .5], { ry: Math.PI / 2 }, () => bone(m, .036, .0048)) }
export const donut = (m, { r = .03, t = .0145, tint = 0xc98a42, ice } = {}) => { const s = m.r() * 90, at = (u, v, g = 0) => { const a = u * TAU, b = v * TAU; return [Math.cos(a) * (r + Math.cos(b) * (t + g)), t * .88 + Math.sin(b) * (t + g) * .88, Math.sin(a) * (r + Math.cos(b) * (t + g))] }
  m.sheet({ nu: 52, nv: 24, flip: true, skin: 'fried', tint: (u, v) => blend(tint, 0xf0d59a, Math.exp(-((Math.sin(v * TAU) / .2) ** 2)) * .8), f: (u, v) => at(u, v) })
  if (ice !== undefined) { m.item('icing', 'sweet', () => m.sheet({ nu: 60, nv: 16, flip: true, skin: 'icing', tint: ice, f: (u, v) => { const e = .055 + .035 * noise(Math.cos(u * TAU) * 3 + s, Math.sin(u * TAU) * 3, v > .5 ? 1 : 5); return at(u, mix(e, .5 - e, v), .0016 * Math.sin(Math.PI * clamp(v * 1.02)) ** .3 - .0004) } })) } }
export const samosa = (m, a = .03, tint = 0xc98a3a) => m.sheet({ nu: 36, nv: 16, skin: 'fried', tint, f: (u, v) => { const t = u * 3, i = Math.floor(t) % 3, k = t - Math.floor(t), p = [0, 1, 2, 0].map(j => [Math.cos(j * TAU / 3) * a, Math.sin(j * TAU / 3) * a]), R = Math.sin(v * Math.PI) ** .5 * (v < .5 ? 1 : 1); const w = v < .5 ? 2 * v : 2 * (1 - v), h = v < .5 ? a * 1.15 * (1 - 2 * v) : 0; return [mix(p[i][0], p[i + 1][0], k) * w * (1 + .16 * Math.sin(k * Math.PI)), h * (1 - .1 * w), mix(p[i][1], p[i + 1][1], k) * w * (1 + .16 * Math.sin(k * Math.PI))] } })
export { P as parts }
