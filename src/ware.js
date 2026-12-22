import { TAU, mix, noise } from './math.js'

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
  paper: { skin: 'paper', tint: 0xece2cc }
}
const style = s => typeof s === 'string' ? styles[s] : s
const ware = (m, fn) => m.item('ware', 'ware', fn)
const banded = (s, from) => s.rim ? (u, v) => v > from[0] && v < from[1] ? s.rim : s.tint : s.tint

export function plate(m, r = .13, look = 'plain', { deep = .018 } = {}) {
  const s = style(look), t = .0035
  // The well keeps its size, the rim is as narrow as on a working plate.
  const w = r * .64
  r *= .9
  ware(m, () => m.lathe([[0, .003], [w * .84, .003], [w * .9, 0], [w * .95, .004], [mix(w, r, .4), deep * .75], [r * .99, deep + .002], [r, deep + .004], [r * .985, deep + t + .002], [mix(w, r, .4), deep * .75 + t], [w * 1.03, .008], [w * .92, .006], [0, .006]],
    { ...s, seg: 72, steps: 4, tint: banded(s, [.555, .625]) }))
  // Broth ends inside the wall of the plate, never outside it.
  return { y: .0062, r: w, fill: y => ({ y, r: mix(w * 1.03, mix(w, r, .4), (y - .008) / (deep * .75 + t - .008)) + .0008 }), floor: (x, z) => .0062 + Math.max(0, Math.hypot(x, z) - w) / (r - w) * deep }
}
export function bowl(m, r = .08, h = .06, look = 'plain', { foot = .45, flare = 1 } = {}) {
  const s = style(look), t = Math.max(.003, r * .045)
  ware(m, () => m.lathe([[0, .004], [r * foot * .9, .004], [r * foot, 0], [r * foot, h * .1], [r * .82, h * .42], [r * .97 * flare, h * .85], [r * flare, h], [r * flare - t, h], [r * .94 * flare - t, h * .82], [r * .78 - t, h * .4], [r * foot * .7, h * .14], [0, h * .12]],
    { ...s, seg: 64, steps: 4, tint: banded(s, [.44, .62]) }))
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
export function cup(m, r = .04, h = .06, look = 'porcelain', { saucer = true, liquid = 0x24120a, foam } = {}) {
  const s = style(look), y0 = saucer ? .008 : 0
  if (saucer) plate(m, r * 1.85, look, { deep: .012 })
  m.at([0, y0, 0], () => {
    ware(m, () => {
      m.lathe([[0, .004], [r * .5, .003], [r * .52, 0], [r * .56, h * .08], [r * .84, h * .4], [r * .98, h * .96], [r * .985, h], [r * .94, h], [r * .8, h * .42], [r * .5, h * .1], [0, h * .09]], { ...s, seg: 48, steps: 4, tint: banded(s, [.46, .66]) })
      m.tube([[r * .92, h * .8, 0], [r * 1.42, h * .86, 0], [r * 1.5, h * .5, 0], [r * .82, h * .34, 0]], .0032, { ...s, seg: 10 })
    })
    m.item('drink', 'drink', () => m.lathe([[0, h * .78], [r * .5, h * .78], [r * .905, h * .782]], { hard: true, skin: foam ? 'foam' : 'drink', tint: foam ?? liquid, seg: 40, flip: false }))
  })
  return { y: 0, r }
}
export function mug(m, r = .042, h = .11, look = 'stoneware', { liquid = 0xc98722, foam = true, lid = false } = {}) {
  const s = style(look)
  ware(m, () => {
    m.lathe([[0, .003], [r * .95, 0], [r, h * .06], [r * .97, h * .5], [r * .94, h * .97], [r * .93, h], [r * .85, h], [r * .85, h * .5], [r * .8, h * .08], [0, h * .07]], { ...s, seg: 48, steps: 4, tint: banded(s, [.24, .31]) })
    m.tube([[r * .93, h * .82, 0], [r * 1.65, h * .84, 0], [r * 1.75, h * .4, 0], [r * .95, h * .2, 0]], .0056, { ...s, seg: 12, squash: 1.3 })
  })
  m.item('drink', 'drink', () => m.lathe([[0, h * (foam ? 1.02 : .86)], [r * .6, h * (foam ? 1.03 : .86)], [r * .84, h * (foam ? .98 : .86)]], { hard: !foam, skin: foam ? 'foam' : 'drink', tint: foam ? 0xf6ecd2 : liquid, seg: 40, wobble: foam ? .03 : 0, flip: false }))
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
export function wineglass(m, { liquid = 0xe0b93c, look = 'flute' } = {}) {
  const roemer = look === 'roemer', green = 0x4a7a3a, clear = 0xeef4f0
  if (roemer) {
    pour(m, [[0, .06], [.027, .0675], [.0362, .086], [.0357, .101], [0, .1012]], liquid)
    m.item('ware', 'ware', () => {
      m.lathe(Array.from({ length: 23 }, (_, i) => [.032 - .018 * (i / 22) ** .7 + (i % 2 ? .0011 : 0), .001 + i * .0024]), { glass: true, skin: 'glaze', tint: green, heat: .9, seg: 44, steps: 1 })
      m.lathe([[.014, .053], [.03, .064], [.039, .086], [.036, .113], [.0315, .13], [.0305, .13], [.035, .112], [.0375, .086], [.029, .067], [0, .058]], { glass: true, skin: 'glaze', tint: clear, heat: .05, seg: 48 })
    })
  } else {
    pour(m, [[0, .087], [.017, .0915], [.031, .105], [.0355, .124], [0, .1245]], liquid)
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
const clamp01 = x => Math.max(0, Math.min(1, x))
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
