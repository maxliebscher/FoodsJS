import { TAU, mix, noise } from './math.js'
import { curve } from './mesher.js'

// Vessels. Each returns the resting height and usable radius for its contents.
export const styles = {
  porcelain: { skin: 'glaze', tint: 0xf4f1ea, rim: 0xb08a3a },
  onion: { skin: 'glaze', tint: 0xf3f3f0, rim: 0x2f4b8f },
  plain: { skin: 'glaze', tint: 0xefebe2 },
  pastel: { skin: 'glaze', tint: 0xbfd5c9, rim: 0xf1eee2 },
  slip: { skin: 'glaze', tint: 0x8a4a22, rim: 0xe3b963 },
  stoneware: { skin: 'salt', tint: 0x9da0a0, rim: 0x33488a },
  slate: { skin: 'salt', tint: 0x3a3d40 },
  clay: { skin: 'clay', tint: 0xb06a42 },
  coarse: { skin: 'clay', tint: 0x5b4437 },
  sigillata: { skin: 'sigillata', tint: 0x93381c },
  pewter: { skin: 'pewter', tint: 0x9c9b95 },
  silver: { skin: 'silver', tint: 0xdedbd2 },
  gold: { skin: 'gold', tint: 0xe0aa4a },
  wood: { skin: 'wood', tint: 0x9a6a3c },
  tin: { skin: 'pewter', tint: 0x8d8f8c },
  enamel: { skin: 'glaze', tint: 0xefeee6, rim: 0x24386e },
  iron: { skin: 'iron', tint: 0x2e2b29 },
  copper: { skin: 'copper', tint: 0xd08a5e },
  brass: { skin: 'gold', tint: 0xc9a050 },
  steel: { skin: 'silver', tint: 0xc4c6c8 },
  celadon: { skin: 'glaze', tint: 0xa3bba6 },
  bluewhite: { skin: 'glaze', tint: 0xf0f2f0, rim: 0x2b559c },
  lacquer: { skin: 'glaze', tint: 0x8c1d14, rim: 0x1b1210 },
  black: { skin: 'glaze', tint: 0x1d1816 },
  faience: { skin: 'glaze', tint: 0x2b8f94, rim: 0x14323c },
  iznik: { skin: 'glaze', tint: 0xf1f1ec, rim: 0x1f6f8f },
  bamboo: { skin: 'wood', tint: 0xd0aa66 },
  dark: { skin: 'wood', tint: 0x55351f },
  gourd: { skin: 'wood', tint: 0xb67a3c },
  rock: { skin: 'stone', tint: 0x77706a },
  burnt: { skin: 'clay', tint: 0x2b2422 },
  paper: { skin: 'paper', tint: 0xece2cc },
  // Hotel ware around 1900. `rings` are thin painted or gilt lines: metres in from the lip, width, colour.
  gilt: { skin: 'glaze', tint: 0xf5f2eb, rings: [{ at: .0006, w: .0026, tint: 0xbf8f38 }, { at: .0085, w: .0011, tint: 0x27407f }] },
  cobalt: { skin: 'glaze', tint: 0xf4f2ed, rings: [{ at: .0004, w: .0017, tint: 0xbf8f38 }, { at: .0024, w: .0085, tint: 0x20366f }, { at: .0117, w: .0009, tint: 0xbf8f38 }] },
  blueline: { skin: 'glaze', tint: 0xf1f1ec, rings: [{ at: .001, w: .0042, tint: 0x3a5898 }, { at: .0075, w: .0012, tint: 0x5a78b0 }] },
  redring: { skin: 'glaze', tint: 0xefece2, rings: [{ at: .004, w: .0024, tint: 0x9e2420 }] },
  plated: { skin: 'plated', tint: 0xdedace }
}
const style = s => typeof s === 'string' ? styles[s] : s
const ware = (m, fn) => m.item('ware', 'ware', fn)
const banded = (s, from) => s.rim ? (u, v) => v > from[0] && v < from[1] ? s.rim : s.tint : s.tint
/** The painted lines of a style, laid on a turned `profile`. `lip` is the index of its highest point, `dir` 1 runs inwards, -1 down the outside. */
export const lines = (m, s, profile, lip, dir, seg = 72) => {
  if (!s.rings) return
  const n = 24, C = curve(profile.map(q => [q[0], q[1], 0]), (profile.length - 1) * n)
  for (const { at, w, skin = s.skin, tint } of s.rings) {
    const P = [], steps = Math.max(2, Math.round(w / .0012))
    let i = lip * n, walked = 0
    for (let j = 0; j <= steps; j++) {
      const goal = at + w * j / steps
      let a = C[i], b = C[i + dir], l = Math.hypot(b[0] - a[0], b[1] - a[1])
      while (walked + l < goal && C[i + 2 * dir]) { walked += l; i += dir; a = C[i]; b = C[i + dir]; l = Math.hypot(b[0] - a[0], b[1] - a[1]) }
      const k = (goal - walked) / l, dx = (b[0] - a[0]) / l * dir, dy = (b[1] - a[1]) / l * dir
      P.push([mix(a[0], b[0], k) + dy * .0003, mix(a[1], b[1], k) - dx * .0003])
    }
    m.lathe(dir > 0 ? P : P.reverse(), { hard: true, seg, skin, tint })
  }
}
const clamp01 = x => Math.max(0, Math.min(1, x))

export function plate(m, r = .13, look = 'plain', { deep = .018 } = {}) {
  const s = style(look), t = .0035
  // The well keeps its size, the rim is as narrow as on a working plate.
  const w = r * .64
  r *= .9
  const profile = [[0, .003], [w * .84, .003], [w * .9, 0], [w * .95, .004], [mix(w, r, .4), deep * .75], [r * .99, deep + .002], [r, deep + .004], [r * .985, deep + t + .002], [mix(w, r, .4), deep * .75 + t], [w * 1.03, .008], [w * .92, .006], [0, .006]]
  ware(m, () => { m.lathe(profile, { ...s, seg: 72, steps: 4, tint: banded(s, [.555, .625]) }); lines(m, s, profile, 7, 1) })
  // Broth ends inside the wall of the plate, never outside it.
  return { y: .0062, r: w, fill: y => ({ y, r: mix(w * 1.03, mix(w, r, .4), (y - .008) / (deep * .75 + t - .008)) + .0008 }), floor: (x, z) => .0062 + Math.max(0, Math.hypot(x, z) - w) / (r - w) * deep }
}
export function bowl(m, r = .08, h = .06, look = 'plain', { foot = .45, flare = 1 } = {}) {
  const s = style(look), t = Math.max(.003, r * .045)
  const profile = [[0, .004], [r * foot * .9, .004], [r * foot, 0], [r * foot, h * .1], [r * .82, h * .42], [r * .97 * flare, h * .85], [r * flare, h], [r * flare - t, h], [r * .94 * flare - t, h * .82], [r * .78 - t, h * .4], [r * foot * .7, h * .14], [0, h * .12]]
  ware(m, () => { m.lathe(profile, { ...s, seg: 64, steps: 4, tint: banded(s, [.44, .62]) }); lines(m, s, profile, 6, -1, 64) })
  const inner = y => { const k = y / h; return k < .4 ? r * (.45 + .33 * k / .4) - t : r * (.78 + .16 * (k - .4) / .42 * flare) - t }
  return { y: h * .13, r: r * .8, h, fill: k => ({ y: h * k, r: inner(h * k) + .001 }), floor: (x, z) => { const d = Math.hypot(x, z) / r, P = [[0, .15], [.3, .18], [.55, .33], [.74, .5], [.92, .9], [2, 2]]; let i = 1; while (d > P[i][0]) i++; return h * mix(P[i - 1][1], P[i][1], (d - P[i - 1][0]) / (P[i][0] - P[i - 1][0])) } }
}
export function board(m, w = .3, d = .19, look = 'wood', { h = .018, round = false, handle = false } = {}) {
  const s = style(look)
  ware(m, () => {
    const pow = .24, O = t => { const a = t * TAU, c = Math.cos(a), q = Math.sin(a); return round ? [c * w / 2, q * w / 2] : [Math.sign(c) * Math.abs(c) ** pow * w / 2, Math.sign(q) * Math.abs(q) ** pow * d / 2] }
    m.puck({ outline: O, h, bevel: .22, seg: 88, inner: 14, top: { ...s, grain: [.14, 1, 1.5] }, side: { ...s, grain: [.14, 1, 1.5] } })
    if (handle) m.at([w / 2 + .035, 0, 0], () => m.puck({ outline: t => [Math.cos(t * TAU) * .055, Math.sin(t * TAU) * .017], h: h * .85, top: { ...s, grain: [.14, 1, 1.5] }, side: { ...s, grain: [.14, 1, 1.5] } }))
  })
  return { y: h, r: Math.min(w, d) * .46, w, d, floor: () => h }
}
export function pan(m, r = .13, look = 'iron', { h = .04 } = {}) {
  const s = style(look)
  ware(m, () => {
    m.lathe([[0, 0], [r * .82, 0], [r * .88, .004], [r, h], [r * 1.02, h + .001], [r * .985, h + .002], [r * .85, .008], [r * .8, .005], [0, .005]], { ...s, seg: 64, steps: 3 })
    m.tube([[r * .96, h * .8, 0], [r * 1.3, h * 1.15, 0], [r * 1.85, h * 1.5, 0]], v => .0085 + .004 * v, { ...s, squash: .5, seg: 14 })
    // A rounded end with a hanging ring instead of a cut tube.
    m.at([r * 1.85, h * 1.5, 0], { rz: .12 }, () => { m.ball([.012, .0063, .0125], { ...s, warp: 0, seg: 18 }); m.tube([[.008, 0, -.004], [.02, 0, -.009], [.03, 0, 0], [.02, 0, .009], [.008, 0, .004]], .0028, { ...s, seg: 9, steps: 4 }) })
  })
  return { y: .0055, r: r * .78, floor: () => .0055, fill: k => ({ y: h * k, r: r * (.83 + .15 * k) }) }
}
export function pot(m, r = .11, h = .12, look = 'iron', { legs = false, belly = 1, handles = true, bail = false } = {}) {
  const s = style(look), up = legs ? .035 : 0
  ware(m, () => {
    m.lathe([[0, up], [r * .8, up + .001], [r * .97 * belly, up + h * .22], [r * 1.02 * belly, up + h * .5], [r * .95, up + h * .86], [r * 1.02, up + h], [r * .98, up + h + .002], [r * .91, up + h * .85], [r * .97 * belly, up + h * .5], [r * .9 * belly, up + h * .2], [r * .6, up + .008], [0, up + .007]], { ...s, seg: 64, steps: 4 })
    if (legs) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; m.tube([[Math.cos(a) * r * .72, up + .014, Math.sin(a) * r * .72], [Math.cos(a) * r * .84, up * .5, Math.sin(a) * r * .84], [Math.cos(a) * r * .92, .003, Math.sin(a) * r * .92]], .009, { ...s, seg: 10 }) }
    if (handles) for (const e of [-1, 1]) m.tube([[e * r * .96, up + h * .82, -.022], [e * (r * .96 + .028), up + h * .86, -.016], [e * (r * .96 + .028), up + h * .86, .016], [e * r * .96, up + h * .82, .022]], .0052, { ...s, seg: 10 })
    if (bail) m.tube(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [Math.cos(a) * r, up + h * .92 + Math.sin(a) * r * .95, 0] }), .004, { ...s, seg: 8 })
  })
  return { y: up + h * .1, r: r * .9, h: up + h, fill: k => ({ y: up + h * k, r: r * (k > .8 ? .915 : .95 * belly) }) }
}
export function cup(m, r = .04, h = .06, look = 'porcelain', { saucer = true, liquid = 0x24120a, foam, fill = 1 } = {}) {
  const s = style(look), y0 = saucer ? .008 : 0
  if (saucer) plate(m, r * 1.85, look, { deep: .012 })
  m.at([0, y0, 0], () => {
    ware(m, () => {
      const profile = [[0, .004], [r * .5, .003], [r * .52, 0], [r * .56, h * .08], [r * .84, h * .4], [r * .98, h * .96], [r * .985, h], [r * .94, h], [r * .8, h * .42], [r * .5, h * .1], [0, h * .09]]
      m.lathe(profile, { ...s, seg: 48, steps: 4, tint: banded(s, [.46, .66]) })
      lines(m, s, profile, 6, -1, 48)
      m.tube([[r * .92, h * .8, 0], [r * 1.42, h * .86, 0], [r * 1.5, h * .5, 0], [r * .82, h * .34, 0]], .0032, { ...s, seg: 10 })
    })
    // Never quite dry: the last sip stays in the cup.
    const k = mix(.125, .78, fill ** .7), R = r * (fill >= 1 ? .905 : k < .42 ? .5 + .3 * clamp01((k - .1) / .32) ** .75 + .012 : .8 + .105 * ((k - .42) / .36) ** .8)
    m.item('drink', 'drink', () => m.lathe([[0, h * k], [r * .5 * R / (r * .905), h * k], [R, h * (k + .002)]], { hard: true, skin: foam ? 'foam' : 'drink', tint: foam ?? liquid, seg: 40, flip: false }))
  })
  return { y: 0, r }
}
export function mug(m, r = .042, h = .11, look = 'stoneware', { liquid = 0xc98722, foam = true, lid = false, fill = 1 } = {}) {
  const s = style(look)
  ware(m, () => {
    const profile = [[0, .003], [r * .95, 0], [r, h * .06], [r * .97, h * .5], [r * .94, h * .97], [r * .93, h], [r * .85, h], [r * .85, h * .5], [r * .8, h * .08], [0, h * .07]]
    lines(m, s, profile, 5, -1, 48)
    m.lathe(profile, { ...s, seg: 48, steps: 4, tint: banded(s, [.24, .31]) })
    m.tube([[r * .93, h * .82, 0], [r * 1.65, h * .84, 0], [r * 1.75, h * .4, 0], [r * .95, h * .2, 0]], .0056, { ...s, seg: 12, squash: 1.3 })
  })
  if (fill < 1) {
    // Half drunk, the foam is a ring on the wall.
    const t = fill ** .7, y = h * mix(.1, .86, t), R = r * mix(.82, .85, t) + .0006
    m.item('drink', 'drink', () => { m.lathe([[0, y], [R * .7, y], [R, y + .0006]], { hard: true, skin: 'drink', tint: liquid, seg: 40, flip: false }); if (foam) { m.lathe([[R * .72, y + .0005], [R * .86, y + .0022], [R, y + .003]], { skin: 'foam', tint: 0xf6ecd2, seg: 40, wobble: .08, flip: false }); m.lathe([[R - .0004, y + .003], [R - .0002, h * .8]], { hard: true, skin: 'foam', tint: 0xf6ecd2, seg: 40, wobble: .004, flip: false }) } })
  } else m.item('drink', 'drink', () => m.lathe([[0, h * (foam ? 1.02 : .86)], [r * .6, h * (foam ? 1.03 : .86)], [r * .84, h * (foam ? .98 : .86)]], { hard: !foam, skin: foam ? 'foam' : 'drink', tint: foam ? 0xf6ecd2 : liquid, seg: 40, wobble: foam ? .03 : 0, flip: false }))
  return { y: 0, r }
}
export function jug(m, r = .06, h = .2, look = 'clay') {
  const s = style(look)
  ware(m, () => {
    const spout = [r * .56, h]
    m.lathe([[0, .003], [r * .62, 0], [r * .7, h * .04], [r, h * .34], [r * .84, h * .62], [r * .48, h * .82], [r * .5, h * .94], spout, [r * .5, h], [r * .43, h * .93], [r * .4, h * .82], [r * .7, h * .6], [0, h * .5]], { ...s, seg: 56, steps: 5, tint: banded(s, [.3, .36]) })
    m.tube([[r * .47, h * .9, 0], [r * .74, h * .935, 0], [r * 1.12, h * .93, 0], [r * 1.32, h * .74, 0], [r * 1.12, h * .54, 0], [r * .84, h * .45, 0]], .0065, { ...s, squash: 1.5, seg: 12 })
  })
  return { y: 0, r }
}
// Pale drinks share the clear material and are emitted before their glass.
const pour = (m, profile, tint, seg = 40, solid = false) => {
  const pale = !solid && (tint >> 8 & 255) > 90, o = { skin: 'drink', tint, seg, glass: pale }, [edge, top] = profile.slice(-2)
  m.item('drink', 'drink', () => {
    m.lathe(profile.slice(0, -1), { ...o, steps: 4, heat: pale ? .8 : .5 })
    m.lathe([[0, top[1]], [edge[0] * .5, top[1]], [edge[0] * .94, top[1]], [edge[0], edge[1] + .0008]], { ...o, hard: true, flip: false, heat: pale ? 1 : .5 })
  })
}
/** Lowers a drink. `P` is its outline, bottom to top, without the surface. A last sip remains. */
const lower = (P, fill) => {
  if (fill >= 1) return P
  const y = mix(P[1][1] + .0004, P.at(-1)[1], fill), out = []
  for (let i = 0; i < P.length; i++) { if (P[i][1] < y) { out.push(P[i]); continue } const a = P[i - 1], b = P[i]; out.push([mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])), y]); break }
  return out
}
const surface = P => [...P, [0, P.at(-1)[1] + .0004]]
export function wineglass(m, { liquid = 0xe0b93c, look = 'flute', fill = 1 } = {}) {
  const roemer = look === 'roemer', green = 0x4a7a3a, clear = 0xeef4f0
  if (roemer) {
    pour(m, fill < 1 ? surface(lower([[0, .06], [.027, .0675], [.0362, .086], [.0357, .101]], fill)) : [[0, .06], [.027, .0675], [.0362, .086], [.0357, .101], [0, .1012]], liquid)
    m.item('ware', 'ware', () => {
      m.lathe(Array.from({ length: 23 }, (_, i) => [.032 - .018 * (i / 22) ** .7 + (i % 2 ? .0011 : 0), .001 + i * .0024]), { glass: true, skin: 'glaze', tint: green, heat: .9, seg: 44, steps: 1 })
      m.lathe([[.014, .053], [.03, .064], [.039, .086], [.036, .113], [.0315, .13], [.0305, .13], [.035, .112], [.0375, .086], [.029, .067], [0, .058]], { glass: true, skin: 'glaze', tint: clear, heat: .05, seg: 48 })
    })
  } else {
    pour(m, fill < 1 ? surface(lower([[0, .087], [.017, .0915], [.031, .105], [.0355, .124]], fill)) : [[0, .087], [.017, .0915], [.031, .105], [.0355, .124], [0, .1245]], liquid)
    m.item('ware', 'ware', () => m.lathe([[0, .003], [.033, .001], [.034, .003], [.006, .008], [.0042, .02], [.004, .07], [.012, .083], [.033, .103], [.0375, .13], [.032, .17], [.0312, .17], [.0365, .13], [.032, .106], [0, .085]], { glass: true, skin: 'glaze', tint: clear, heat: .08, seg: 48 }))
  }
  return { y: 0, r: .035 }
}
/** Half a litre, dimpled so that greasy hands can hold it. */
export function dubbe(m, { liquid = 0xe8c94a } = {}) {
  const R = y => .0375 + .0085 * y / .16
  pour(m, [[0, .008], [.03, .008], [.0325, .012], [.0385, .135], [0, .1355]], liquid)
  m.item('ware', 'ware', () => {
    m.sheet({ glass: true, skin: 'glaze', tint: 0xeef4f2, heat: .1, nu: 72, nv: 44, f: (u, v) => {
      const y = .16 * (1 - v), rowN = (y - .022) / .031, row = Math.round(rowN), d = Math.hypot(((u * 10 + (row & 1) * .5) % 1 - .5) * 1.05, (rowN - row) * 1.05)
      const dent = row >= 0 && row < 4 ? Math.max(0, 1 - (d / .43) ** 2) * .0052 : 0, r = R(y) - dent
      return [Math.cos(u * TAU) * r, y, Math.sin(u * TAU) * r]
    } })
    m.lathe([[0, .0042], [.0355, .0042], [.0375, .0045]], { glass: true, skin: 'glaze', tint: 0xeef4f2, heat: .3, hard: true })
  })
  m.item('drink', 'drink', () => { for (let i = 0; i < 26; i++) { const a = m.r() * TAU, y = m.r.range(.03, .134), r = .033 + .005 * y / .135; m.at([Math.cos(a) * r, y, Math.sin(a) * r], () => m.ball(.0009, { seg: 6, warp: 0, skin: 'foam', tint: 0xffffff })) } })
  return { y: 0, r: .045 }
}
export function beaker(m, { r = .034, h = .09, look = 'clay', liquid = 0x3c0a10 } = {}) {
  const s = style(look)
  ware(m, () => m.lathe([[0, .002], [r * .6, 0], [r * .7, h * .08], [r, h * .5], [r * .93, h * .9], [r, h], [r * .93, h], [r * .85, h * .88], [r * .9, h * .5], [0, h * .1]], { ...s, seg: 44, wobble: .012 }))
  m.item('drink', 'drink', () => m.lathe([[0, h * .84], [r * .87, h * .84]], { hard: true, skin: 'drink', tint: liquid, seg: 36, flip: false }))
}
export function goblet(m, look = 'gold', liquid = 0x4a0b14) {
  const s = style(look)
  ware(m, () => m.lathe([[0, .004], [.036, .002], [.037, .005], [.014, .014], [.008, .03], [.015, .04], [.0085, .05], [.012, .062], [.034, .078], [.039, .108], [.041, .135], [.039, .135], [.036, .108], [.03, .082], [0, .07]], { ...s, seg: 48 }))
  m.item('drink', 'drink', () => m.lathe([[0, .12], [.0375, .12]], { hard: true, skin: 'drink', tint: liquid, flip: false }))
}
export function basket(m, r = .12, h = .06) {
  const s = { skin: 'wood', tint: 0xb98a4c, grain: [.5, 2, .5] }
  ware(m, () => {
    m.puck({ r: r * .8, h: .006, top: s, side: s, seg: 28 })
    const rows = Math.round(h / .0085)
    for (let j = 0; j < rows; j++) m.tube(Array.from({ length: 36 }, (_, i) => { const a = i / 36 * TAU, R = r * (.8 + .2 * j / rows) + (i + j & 1 ? .0032 : -.0032); return [Math.cos(a) * R, .009 + j * .0085, Math.sin(a) * R] }), .0045, { ...s, closed: true, seg: 7, steps: 2, tint: j % 3 ? 0xb98a4c : 0x95642f })
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, c = Math.cos(a), q = Math.sin(a); m.tube([[c * r * .8, .004, q * r * .8], [c * r * 1.01, h + .006, q * r * 1.01]], .003, { ...s, seg: 6, steps: 2 }) }
    m.tube(Array.from({ length: 36 }, (_, i) => { const a = i / 36 * TAU; return [Math.cos(a) * r * 1.01, h + .008 + (i & 1) * .003, Math.sin(a) * r * 1.01] }), .0056, { ...s, closed: true, seg: 8, steps: 2 })
  })
  return { y: .008, r: r * .78, floor: (x, z) => .008 + Math.max(0, Math.hypot(x, z) / r - .7) * h * 2 }
}
export function cutlery(m, kind = 'knife', look = 'silver') {
  const s = style(look), g = look === 'iron' ? styles.wood : s
  ware(m, () => {
    if (kind === 'knife') { m.at([-.05, .003, 0], () => m.ball([.05, .0035, .0075], { ...g, pow: 3, warp: 0 })); m.at([.055, .0028, 0], () => m.ball([.062, .0011, .009], { ...s, pow: 2.6, warp: 0 })) }
    if (kind === 'fork') { m.tube([[-.1, .003, 0], [-.02, .005, 0], [.045, .004, 0]], v => .0045 - .002 * v, { ...s, squash: .5 }); for (const z of [-1.5, -.5, .5, 1.5]) m.tube([[.04, .004, 0], [.052, .003, z * .0052], [.075, .004, z * .0056], [.1, .009, z * .005]], .0014, { ...s, seg: 7 }) }
    if (kind === 'spoon') { m.tube([[-.1, .003, 0], [-.02, .006, 0], [.05, .004, 0]], v => .0045 - .002 * v, { ...s, squash: .5 }); m.at([.072, .006, 0], () => m.sheet({ ...s, nu: 26, nv: 8, f: (u, v) => [Math.cos(u * TAU) * .025 * v, -.0055 * (1 - v * v), Math.sin(u * TAU) * .0165 * v] })) }
  })
}
const clear = 0xeef4f2
/** Small straight glass for tea, or a tall one for juice. */
export function tumbler(m, { r = .026, h = .075, liquid = 0xc07a1c, fill = .78, waist = .1, tint = clear } = {}) {
  const R = y => r * (1 - waist * Math.sin(clamp01(y / h) * Math.PI)) * (.9 + .1 * y / h), H = h * fill, steps = Array.from({ length: 8 }, (_, i) => mix(.0065, H, i / 7))
  pour(m, [[0, .0065], ...steps.map(y => [R(y) - .0022, y]), [0, H + .0004]], liquid, 40, true)
  m.item('ware', 'ware', () => m.lathe([[0, .001], [r * .8, 0], ...Array.from({ length: 7 }, (_, i) => [R(i / 6 * h), Math.max(.002, i / 6 * h)]), [R(h) - .0014, h], ...Array.from({ length: 6 }, (_, i) => [R((1 - i / 6) * h) - .0016, Math.max(.006, (1 - i / 6) * h)]), [0, .0055]], { glass: true, skin: 'glaze', tint, heat: .1, seg: 44, steps: 3 }))
  return { y: H, r: R(H) - .002, h }
}
/** Round flask with a narrow neck. */
export function flask(m, { liquid = 0xe0a92c } = {}) {
  pour(m, [[0, .008], [.024, .012], [.037, .036], [.03, .06], [.0125, .078], [0, .0784]], liquid, 40, true)
  m.item('ware', 'ware', () => m.lathe([[0, .002], [.02, 0], [.034, .015], [.0395, .037], [.032, .063], [.014, .08], [.011, .115], [.0155, .13], [.0142, .13], [.0098, .115], [.0125, .08], [.03, .062], [.0378, .037], [.02, .009], [0, .007]], { glass: true, skin: 'glaze', tint: clear, heat: .1, seg: 44 }))
}
/** A cloth that remembers its folds. */
export function napkin(m, w = .2, d = .13, tint = 0xf1ecdf, stripe) {
  const s = m.r() * 90
  ware(m, () => m.sheet({ skin: 'linen', wrap: false, nu: 44, nv: 30, tint: stripe ? (u, v) => Math.abs(v - .12) < .02 || Math.abs(v - .88) < .02 || Math.abs(v - .17) < .008 ? stripe : tint : tint,
    f: (u, v) => { const x = (u - .5) * w, z = (v - .5) * d; return [x + .006 * noise(z * 30, s, 1), .0018 + .0045 * Math.max(0, noise(x * 16 + s, z * 16, 2) + .15), z + .006 * noise(x * 25, s, 5)] } }))
}

// ---- Hotel plate, china and cut glass ---------------------------------------
/** A turned profile stretched to an oval. */
const oval = (m, a, b, profile, o) => m.at([0, 0, 0], { s: [1, 1, b / a] }, () => m.lathe(profile, { seg: 88, steps: 4, ...o }))
/** A beaded edge, a rope of small round lights. */
const beads = (m, a, b, y, s, { r = .0026, n = 96 } = {}) => m.sheet({ ...s, nu: n * 3, nv: 6, f: (u, v) => { const t = u * TAU, q = v * TAU, k = r * (.72 + .4 * Math.abs(Math.cos(u * n * Math.PI))), R = Math.cos(q) * k; return [Math.cos(t) * (a + R), y + Math.sin(q) * k, Math.sin(t) * (b + R)] } })
/** Oval serving dish. */
export function platter(m, w = .4, d = .26, look = 'plated', { deep = .018 } = {}) {
  const s = style(look), a = w / 2, b = d / 2, k = 1 - .034 / b
  const profile = [[0, .004], [a * k * .94, .003], [a * k * .98, 0], [a * k + .003, .003], [a * .97, deep], [a, deep + .002], [a * .985, deep + .0045], [a * k + .002, .0085], [a * k * .97, .0065], [0, .0065]]
  ware(m, () => { oval(m, a, b, profile, s); if (s.rings) m.at([0, 0, 0], { s: [1, 1, b / a] }, () => lines(m, s, profile, 6, 1, 88)); else beads(m, a, b, deep + .0035, s) })
  return { y: .0065, w: w * k, d: d * k, r: b * k, floor: (x, z) => .0065 + clamp01((Math.hypot(x / a, z / b) - k) / (1 - k)) * deep }
}
/** Domed cover with a loop on top. Its rim stands at y = 0. */
export function cloche(m, w = .24, d = w, h = .1, look = 'plated') {
  const s = style(look), a = w / 2
  ware(m, () => {
    oval(m, a, d / 2, [[a, 0], [a * 1.012, .003], [a * .99, .007], [a * .985, h * .2], [a * .93, h * .5], [a * .74, h * .8], [a * .42, h * .96], [a * .16, h], [0, h * 1.002]], s)
    beads(m, a, d / 2, .003, s, { r: .0024, n: 84 })
    oval(m, a, d / 2, [[a * .975, h * .3], [a * .985, h * .325], [a * .955, h * .35]], { ...s, hard: true })
    m.lathe([[.02, h * .985], [.013, h + .004], [.008, h + .009], [.0055, h + .013]], { ...s, seg: 28 })
    m.tube([[-.013, h + .012, 0], [-.017, h + .023, 0], [-.008, h + .034, 0], [.008, h + .034, 0], [.017, h + .023, 0], [.013, h + .012, 0]], .0032, { ...s, seg: 10, closed: true })
  })
}
/** Two-handled soup tureen on an oval foot. */
export function tureen(m, w = .26, d = .185, h = .115, look = 'plated', { ladle = true } = {}) {
  const s = style(look), a = w / 2, k = d / w
  ware(m, () => {
    oval(m, a, d / 2, [[0, .008], [a * .5, .006], [a * .6, 0], [a * .57, .008], [a * .36, h * .15], [a * .52, h * .22], [a * .88, h * .42], [a * .97, h * .66], [a * .9, h * .88], [a, h], [a * .965, h + .001], [a * .86, h * .87], [a * .93, h * .66], [a * .84, h * .44], [a * .4, h * .27], [0, h * .25]], s)
    beads(m, a * .985, d / 2 * .985, h, s)
    for (const e of [-1, 1]) m.tube([[e * a * .93, h * .84, -.02], [e * (a + .02), h * .98, -.016], [e * (a + .027), h * .96, 0], [e * (a + .02), h * .98, .016], [e * a * .93, h * .84, .02]], .0042, { ...s, seg: 10 })
    if (ladle) { m.at([-a * .3, h * .5, 0], () => m.lathe([[0, 0], [.02, .005], [.03, .02], [.0285, .02], [.019, .0066], [0, .0016]], { ...s, seg: 30 })); m.tube([[-a * .3 + .027, h * .5 + .018, .004], [a * .12, h * .86, .012], [a * .5, h * 1.16, .02], [a * .78, h * 1.42, .026], [a * .98, h * 1.46, .03], [a * 1.06, h * 1.36, .032]], v => .0032 + .002 * v, { ...s, seg: 10, squash: .55 }) }
  })
  return { fill: t => ({ y: h * mix(.3, .8, t), r: a * mix(.52, .925, clamp01(t * 1.6)), k }) }
}
/** Seven bars for six slices. Returns the places between them, along X. */
export function rack(m, look = 'plated') {
  const s = style(look), n = 7, L = .15, w = .042, y = .017
  ware(m, () => {
    m.tube(Array.from({ length: 28 }, (_, i) => { const t = i / 28 * TAU; return [Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** .6 * L / 2, y, Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** .6 * w * .72] }), .0024, { ...s, closed: true, seg: 8, steps: 2 })
    for (let i = 0; i < n; i++) { const x = mix(-L * .44, L * .44, i / (n - 1)), h = .062 + .01 * Math.sin(i / (n - 1) * Math.PI); m.tube([[x, y, -w * .7], [x, y + h * .45, -w * .92], [x, y + h * .85, -w * .5], [x, y + h, 0], [x, y + h * .85, w * .5], [x, y + h * .45, w * .92], [x, y, w * .7]], .0016, { ...s, seg: 8 }) }
    m.tube([[0, y + .07, 0], [0, y + .083, -.011], [0, y + .098, -.008], [0, y + .098, .008], [0, y + .083, .011]], .0024, { ...s, seg: 9, closed: true })
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.at([x * L * .4, .006, z * w * .66], () => { m.ball(.006, { ...s, warp: 0, seg: 14 }); m.tube([[0, .003, 0], [0, y - .006, 0]], .002, { ...s, seg: 7, steps: 1 }) })
  })
  return { y: y + .0015, slots: Array.from({ length: n - 1 }, (_, i) => mix(-L * .44, L * .44, (i + .5) / (n - 1))) }
}
/** Footed bowl in cut glass. */
export function cutbowl(m, r = .1, h = .08, { stem = 0 } = {}) {
  const base = stem ? stem : .006, H = v => base + h * v
  const R = v => r * (.3 + .7 * Math.sin(Math.min(1, v * 1.04) * Math.PI / 2) ** .8)
  m.item('ware', 'ware', () => {
    const o = { glass: true, skin: 'glaze', tint: clear }
    // Crossing cuts leave raised diamonds, a fan of short cuts makes the lip.
    m.sheet({ ...o, heat: .16, nu: 144, nv: 40, f: (u, v) => { const n = 24, tri = t => Math.abs((((t % 1) + 1) % 1) * 2 - 1), k = v > .84 ? .5 + .5 * tri(u * n * 2) : Math.min(tri(u * n + v * 4), tri(u * n - v * 4)), q = R(v) - .0032 * (1 - k) * Math.sin(Math.min(1, v * 5) * Math.PI / 2), a = u * TAU; return [Math.cos(a) * q, H(v) + (v > .97 ? .0035 * tri(u * n) : 0), Math.sin(a) * q] } })
    m.lathe([[r - .0002, H(1)], [r - .003, H(1) - .001], [r * .84, H(.62)], [r * .56, H(.22)], [0, H(.07)]], { ...o, heat: .05 })
    if (stem) m.lathe([[0, .003], [r * .5, .001], [r * .52, .004], [r * .2, .011], [.008, .02], [.0065, stem * .45], [.012, stem * .6], [.007, stem * .75], [.012, stem * .95], [r * .3, stem + .001]], { ...o, heat: .2, seg: 24, steps: 3 })
    else m.lathe([[0, .001], [r * .36, 0], [r * .38, .004], [r * .3, .0065]], { ...o, heat: .2 })
  })
  return { y: H(.09), r: r * .9, h: base + h, floor: (x, z) => { const d = Math.hypot(x, z) / r; return H(.08 + (d < .3 ? 0 : .92 * Math.min(1, (d - .3) / .66) ** 2)) } }
}
/** Shallow champagne glass, and with `silver` a cup for ices. */
export function coupe(m, { liquid = 0xe8cf86, fill = 1 } = {}) {
  pour(m, surface(lower([[0, .1025], [.02, .105], [.036, .1125], [.0425, .1235]], fill)), liquid)
  m.item('ware', 'ware', () => m.lathe([[0, .003], [.031, .001], [.032, .003], [.006, .008], [.0042, .02], [.0038, .08], [.007, .097], [.034, .1085], [.0445, .124], [.0465, .136], [.0457, .136], [.0435, .124], [.033, .1102], [0, .101]], { glass: true, skin: 'glaze', tint: clear, heat: .08, seg: 48 }))
  if (fill > .3) m.item('drink', 'drink', () => { for (let i = 0; i < 22; i++) { const a = m.r() * TAU, d = Math.sqrt(m.r()) * .038 * fill; m.at([Math.cos(a) * d, mix(.106, .1238, fill), Math.sin(a) * d], () => m.ball(.0008, { seg: 6, warp: 0, skin: 'foam', tint: 0xffffff })) } })
  return { y: 0, r: .046 }
}
/** Footed cup in silver plate, for ices and prawns. */
export function icecup(m, r = .045, h = .07, look = 'plated') {
  const s = style(look)
  ware(m, () => { m.lathe([[0, .003], [r * .68, .001], [r * .72, .004], [r * .3, .011], [.007, h * .3], [.01, h * .42], [r * .5, h * .5], [r * .9, h * .72], [r, h], [r * .965, h], [r * .86, h * .74], [r * .45, h * .55], [0, h * .52]], { ...s, seg: 48 }); beads(m, r * .985, r * .985, h, s, { r: .0014, n: 48 }) })
  return { y: h * .56, r: r * .88, h, floor: (x, z) => h * (.54 + .44 * Math.min(1, Math.hypot(x, z) / r) ** 2.4) }
}
/** Three plates on a rod. Returns the height and radius of each. */
export function tiers(m, look = 'gilt', radii = [.115, .092, .068], gap = .095) {
  const out = radii.map((r, i) => ({ y: .012 + i * gap, r: r * .8 })), top = .012 + (radii.length - 1) * gap, s = styles.plated
  out.forEach((t, i) => m.at([0, t.y, 0], () => { plate(m, radii[i] / .9, look, { deep: .009 }) }))
  ware(m, () => {
    m.lathe([[0, 0], [.03, 0], [.031, .004], [.02, .012], [.016, .0135]], { ...s, seg: 40 })
    m.tube([[0, .012, 0], [0, top * .5, 0], [0, top + .055, 0]], .0034, { ...s, seg: 12, steps: 3 })
    for (const t of out) m.at([0, t.y + .005, 0], () => m.lathe([[.012, 0], [.011, .003], [.0036, .007]], { ...s, seg: 20 }))
    m.at([0, top + .052, 0], () => m.tube(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [Math.cos(a) * .017, .018 + Math.sin(a) * .017, 0] }), .0026, { ...s, seg: 9, steps: 2, closed: true }))
  })
  return out.map(t => ({ y: t.y + .0062, r: t.r }))
}
/** Sauce boat on its stand. */
export function sauceboat(m, look = 'gilt') {
  const s = style(look), F = (u, v, inner) => { const a = u * TAU, c = Math.cos(a), k = Math.sin(v * Math.PI / 2) ** .75, lip = Math.max(0, c) ** 5; return [(c * .058 + lip * .022) * k * (inner ? .95 : 1), .006 + .046 * v ** 1.5 + (lip * .012 + Math.max(0, -c) ** 3 * .008) * v ** 3 + (inner ? .002 * (1 - v) : 0), Math.sin(a) * .031 * k * (inner ? .93 : 1) * (1 - .25 * Math.max(0, c) ** 2)] }
  ware(m, () => {
    m.sheet({ ...s, nu: 64, nv: 18, f: (u, v) => F(u, v), flip: true }); m.sheet({ ...s, nu: 64, nv: 18, f: (u, v) => F(u, v, true) })
    oval(m, .034, .022, [[0, .002], [.03, 0], [.034, .002], [.026, .007], [.02, .012]], s)
    m.tube([[-.05, .05, 0], [-.076, .06, 0], [-.086, .04, 0], [-.07, .022, 0], [-.048, .024, 0]], .0034, { ...s, seg: 10 })
    if (s.rings) m.tube(Array.from({ length: 40 }, (_, i) => { const p = F(i / 40, 1); return [p[0], p[1], p[2]] }), .0013, { skin: s.rings[0].skin ?? s.skin, tint: s.rings[0].tint, closed: true, seg: 7, steps: 1 })
  })
  /** The surface of the sauce at the share t. */
  return t => { const v = mix(.25, .8, t); return (u, w) => { const p = F(u, v, true), y = F(.25, v, true)[1]; return [p[0] * w * 1.01, y, p[2] * w * 1.01] } }
}
