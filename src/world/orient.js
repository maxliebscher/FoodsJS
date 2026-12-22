import { TAU, W, P, blend, clamp, dice, dip, dome, menu, noise, orbs, shade, stick, strew, ware } from './kit.js'
import { curve } from '../mesher.js'

// Tools for the two kitchens of this file and africa.js.
/** Heap with a straight flank, so that long things can lean on it. */
export const hill = (r, h, y = 0, p = 1.7) => (x, z) => y + h * Math.max(0, 1 - (Math.hypot(x, z) / r) ** p)
/** A crumbly skin over a height function. */
export const crumble = (m, F, r, { rough = .0011, freq = 330, nu = 84, nv = 34, ragged = .04, ...o }) => { const s = m.r() * 90; m.sheet({ nu, nv, ...o, f: (u, v) => { const a = u * TAU, c = Math.cos(a), q = Math.sin(a), d = r * v * (1 + ragged * v * noise(c * 2 + s, q * 2, 1)), x = c * d, z = q * d; return [x, F(c * r * v, q * r * v) + rough * noise(x * freq + s, z * freq, 1) * Math.min(1, (1 - v) * 12), z] } }) }
/** Scatter over a slope, each piece flush with the surface. */
export const lay = (m, n, r, F, fn, hole = 0) => { for (let i = 0; i < n; i++) { const a = m.r() * TAU, d = r * Math.sqrt(hole + (1 - hole) * m.r()), x = Math.cos(a) * d, z = Math.sin(a) * d, e = .002; m.along([x, F(x, z), z], [F(x - e, z) - F(x + e, z), 2 * e, F(x, z - e) - F(x, z + e)], () => fn(i, x, z), m.r() * TAU) } }
/** Twenty triangles: a grain of rice, a sliver of peel. */
export const grain = (m, len, w, tint, skin = 'boiled') => m.sheet({ nu: 5, nv: 3, skin, tint, f: (u, v) => { const a = u * TAU, q = Math.sin(Math.PI * v) * w; return [-Math.cos(Math.PI * v) * len, Math.cos(a) * q, Math.sin(a) * q] } })
/** A bite of meat with browned ridges. */
export const morsel = (m, size, { tint = 0x8a4e2a, dark = 0x2c1008, burnt = .75, skin = 'roast', pow = 2.7, warp = .3, seg = 22 } = {}) => { const s = m.r() * 90; m.ball(size, { pow, warp, freq: 2, skin, seg, tint: (u, v, p) => blend(tint, dark, clamp(.18 + noise(p[0] * 95 + s, p[1] * 95, p[2] * 95) * 1.3) * burnt) }) }
/** Half a long vegetable along X. The cut face lies at y = 0 and looks up. */
export const split = (m, len, w, h, { skin = 'boiled', tint, flesh = tint, core = flesh, taper = .2, bow = 0 } = {}) => { const s = m.r() * 90; m.sheet({ nu: 28, nv: 18, skin, flip: true, tint: (u, v) => { const c = Math.abs(Math.cos(u * TAU)); return u > .52 && u < .98 || c > .86 ? tint : blend(core, flesh, clamp((c - .25) * 4 + .3 * Math.sin(v * 60 + s))) }, f: (u, v) => { const a = u * TAU, q = Math.sin(a), k = Math.max(.02, 1 - Math.abs(v * 2 - 1) ** 5) ** .5 * (1 - taper * v) * (1 + .07 * noise(v * 3 + s, 1, 1)) * (v === 0 || v === 1 ? 0 : 1); return [(v - .5) * len, (q > 0 ? .0007 * q : q * h) * k + bow * (v * 2 - 1) ** 2, Math.cos(a) * w * k] } }) }
/** A raised or inlaid line around a turned vessel. wave(a) is the height at angle a. */
export const trail = (m, profile, wave, w, { n = 72, out = 0, ...o }) => { const P = curve(profile.map(q => [q[0], q[1], 0]), 160), R = y => { let r = 0, d = 9; for (const q of P) { const e = Math.abs(q[1] - y); if (e < d) { d = e; r = q[0] } } return r }; m.tube(Array.from({ length: n }, (_, i) => { const a = i / n * TAU, y = wave(a), r = R(y) + out; return [Math.cos(a) * r, y, Math.sin(a) * r] }), w, { closed: true, seg: 6, steps: 2, ...o }) }
/** Fresh mint: crossed pairs of leaves, closing to a tuft. */
export const mint = (m, { s = 1, tint = 0x4c9a38, pairs = 3 } = {}) => { const H = s * (.004 + pairs * .0052), l = .0175 * s
  m.tube([[0, 0, 0], [.001 * s, H * .5, 0], [0, H, .001 * s]], .00065 * s, { skin: 'herb', tint: 0x8fb866, seg: 6, steps: 3 })
  const blade = (y, ry, rz, k) => { const c = shade(tint, m.r.range(.85, 1.2)); m.at([0, y, 0], { ry, rz }, () => m.leaf({ skin: 'herb', len: l * k, wid: l * k * .36, tip: .25, curl: -.75, fold: .3, nu: 8, nv: 10, tint: (u, v) => blend(c, 0xb9da8c, Math.abs(u - .5) < .08 ? .55 : .2 * (Math.sin((v - Math.abs(u - .5) * .8) * 44) > .6)) })) }
  for (let j = 0; j < pairs; j++) for (const e of [0, Math.PI]) blade(H * (.2 + .7 * j / pairs), j * Math.PI / 2 + e + m.r.range(-.25, .25), .3 + .14 * j, 1.05 - .13 * j)
  for (let j = 0; j < 5; j++) blade(H, j * 1.35 + .6, .75 + .1 * (j & 1), .56) }
/** Clear glass whose wall takes the colour of what is in it. */
export const filled = (m, R, h, { liquid, deep = shade(liquid, .55), fill = .8, tint = 0xeef4f2, base = .006, seg = 48 } = {}) => { const H = h * fill, rows = 9, wall = Array.from({ length: rows + 1 }, (_, i) => base + (H - base) * i / rows)
  m.item('drink', 'drink', () => { m.lathe([[0, base], ...wall.map(y => [R(y) - .0014, y]), [R(H) - .0014, H]], { hard: true, skin: 'drink', seg, tint: (u, v) => blend(deep, liquid, clamp(v * 1.5)) }); m.lathe([[0, H], [R(H) * .6, H], [R(H) * .92, H], [R(H) - .0012, H + .0008]], { hard: true, flip: false, skin: 'drink', seg, tint: liquid }) })
  ware(m, () => { m.lathe([[0, .0005], [R(0) * .9, 0], ...Array.from({ length: 17 }, (_, i) => [R(h * i / 16), Math.max(.0012, h * i / 16)])], { glass: true, hard: true, skin: 'glaze', heat: .05, seg, tint: (u, v, p) => p[1] > H || p[1] < base ? tint : liquid }); m.lathe([[R(h), h], [R(h) - .0007, h + .0005], [R(h) - .0014, h], ...Array.from({ length: 5 }, (_, i) => { const y = h - (h - H) * (i + 1) / 5; return [R(y) - .0014, y] })], { glass: true, hard: true, skin: 'glaze', heat: .05, seg, tint }) })
  return { y: H, r: R(H) - .0015 } }

const petal = (m, tint) => m.sheet({ nu: 24, nv: 7, skin: 'jelly', tint: (u, v) => blend(0xe9a0ae, tint, clamp(v * 1.3)), f: (u, v) => { const a = u * TAU, c = Math.cos(a), r = .0088 * v * (1 - .14 * Math.exp(-((a > Math.PI ? a - TAU : a) ** 2) * 9)); return [c * r, .0042 * v * v + .0008 * Math.sin(a * 3) * v, Math.sin(a) * r * .92] } })

// Palace kitchens, mezze tables and sweet trays from the Bosporus to the Levant.
export default function orient(D) {
  const dish = menu(D, 'orient')
  dish('jewelpilaf', 'Juwelen-Pilaw', 'Jewelled pilaf', 'main', 1100, m => {
    const b = W.plate(m, .19, 'copper'), r = .112, F = hill(r, .058, b.y - .002, 2)
    const gold = (x, z) => clamp(1.15 - Math.hypot(x, z) / .07 + .45 * noise(x * 38, z * 38, 3))
    m.item('rice', 'cooked', () => { crumble(m, F, r, { skin: 'curd', rough: .0022, tint: (u, v, p) => blend(0xf0dfae, 0xe39a1e, gold(p[0], p[2])) }); lay(m, 1650, r * .985, F, (i, x, z) => m.at([0, .0006, 0], { rz: m.r.range(-.35, .35) }, () => grain(m, .0044, .00115, blend(0xfaf3df, 0xf0ab28, clamp(gold(x, z) + m.r.range(-.3, .3)))))) })
    m.item('carrot', 'cooked', () => lay(m, 170, .096, F, () => m.at([0, .0016, 0], { rz: m.r.range(-.2, .2) }, () => grain(m, .0085, .0011, m.r.pick([0xe0701c, 0xd85a12, 0xee9026])))))
    m.item('fruit', 'dried', () => { lay(m, 150, .092, F, () => m.at([0, .0022, 0], () => m.ball([.0036, .0027, .0029], { skin: 'berry', tint: m.r.pick([0xa80f18, 0xc21c22, 0x7d0c14]), seg: 7, warp: .2 }))); lay(m, 26, .09, F, () => m.at([0, .0026, 0], () => m.ball([.0058, .0032, .0042], { skin: 'nut', tint: 0x5a2c14, seg: 9, warp: .3 }))) })
    m.item('nuts', 'dried', () => { lay(m, 130, .094, F, () => m.at([0, .0018, 0], { rz: m.r.range(-.3, .3) }, () => grain(m, .0052, .0014, m.r.pick([0x86a83a, 0x9dbb4c, 0x6d8f30]), 'seed'))); lay(m, 100, .096, F, () => m.at([0, .0018, 0], { rz: m.r.range(-.3, .3) }, () => grain(m, .0068, .0013, 0xf7ecd2, 'seed'))) })
  }, { size: .19, hot: true })
  dish('shishkebab', 'Schisch Kebab', 'Shish kebab', 'main', 1000, m => {
    ware(m, () => m.at([0, 0, 0], { s: [1, 1, .67] }, () => m.lathe([[0, .003], [.132, .003], [.136, 0], [.142, .003], [.153, .0115], [.156, .0125], [.153, .0135], [.141, .0062], [0, .0055]], { ...W.styles.copper, seg: 80 })))
    m.item('bread', 'flatbread', () => { m.at([.004, .0055, 0], { ry: .04, s: [1.42, 1, .92] }, () => P.flatbread(m, { r: .087, h: .004, tint: 0xe0bd84, blister: .6 })) })
    for (let i = 0; i < 4; i++) m.at([0, .0095 + (i & 1) * .001, -.052 + i * .035], { ry: m.r.range(-.05, .05) }, () => {
      m.piece('meat', 'meat', () => { for (let k = 0; k < 5; k++) m.at([-.068 + k * .034, .0125, 0], { rx: m.r() * 6, ry: m.r.range(-.1, .1) }, () => morsel(m, [.0142, .0128, .0132], { tint: shade(0x9a5a30, m.r.range(.85, 1.15)), burnt: .85, seg: 24 })) })
      m.item('onion', 'root', () => { for (let k = 0; k < 4; k++) m.at([-.051 + k * .034, .0125, 0], { rx: m.r() * 6, ry: m.r.range(-.15, .15) }, () => { const s = m.r() * 9; m.ball([.0034, .0112, .0104], { skin: 'boiled', seg: 22, pow: 2.6, warp: .24, freq: 2, tint: (u, v, p) => blend(blend(0xf3dca8, 0xb98a9a, Math.abs(p[0]) < .0009 ? .75 : 0), 0x6a3010, clamp((Math.hypot(p[1], p[2]) / .0112 - .86) * 3 + .8 * noise(p[1] * 110 + s, p[2] * 110, 1))) }) }) })
      ware(m, () => { m.tube([[-.124, .0125, 0], [0, .0125, 0], [.118, .0125, 0], [.128, .0125, 0]], v => v > .95 ? .0009 : .0021, { ...W.styles.steel, squash: .45, seg: 8, steps: 4 }); m.tube(Array.from({ length: 12 }, (_, j) => [-.131 + Math.cos(j / 12 * TAU) * .007, .0125, Math.sin(j / 12 * TAU) * .007]), .0013, { ...W.styles.steel, closed: true, seg: 6, steps: 2 }) })
    })
    m.item('herbs', 'leaf', () => { P.chopped(m, 90, { r: .08, y: .011, size: .0022, tint: 0x4a7f2a }); for (let i = 0; i < 3; i++) m.at([.086 + i * .009, .0095, .046 - i * .02], { ry: i }, () => P.sprig(m, { s: 1 })) })
  }, { size: .17, hot: true })
  dish('dolma', 'Gefüllte Weinblätter', 'Stuffed vine leaves', 'starter', 400, m => {
    const b = W.plate(m, .13, 'iznik'), roll = () => { const s = m.r() * 90, flap = m.r.range(.12, .3); m.at([0, .0096, 0], () => m.sheet({ nu: 48, nv: 34, skin: 'berry', flip: true, tint: (u, v) => { const w = ((u + v * .3 - flap) % 1 + 1) % 1, d = Math.abs(w - .45), rib = d < .016 || Math.abs((v * 5 - d * 9 + 9) % 1 - .5) < .055; return shade(blend(blend(0x5f6624, 0x827c34, clamp(.5 + noise(u * 5 + s, v * 5, 1))), rib ? 0xb3ac62 : 0x2c300f, rib ? .5 : w < .05 ? .75 : 0), v < .06 || v > .94 ? .72 : 1) }, f: (u, v) => { const x = v * 2 - 1, e = v === 0 || v === 1 ? 0 : (1 - Math.abs(x) ** 16) ** .5, w = ((u + v * .3 - flap) % 1 + 1) % 1, d = Math.abs(w - .45), rib = Math.exp(-((d / .02) ** 2)), k = e * (1 + .13 * (1 - w) + .035 * rib + .04 * noise(u * 5 + s, v * 7, 1)), a = u * TAU; return [x * .034 - Math.sign(x) * .0016 * (1 - e) * 0, Math.sin(a) * .0089 * k, Math.cos(a) * .0095 * k] } })) }
    for (let i = 0; i < 9; i++) m.piece('dolma', 'cooked', () => { const top = i > 4, j = top ? i - 5 : i; m.at([m.r.range(-.002, .002) - .02, b.y + (top ? .0162 : 0), -.054 + (top ? .0101 : 0) + j * .0203], { ry: m.r.range(-.06, .06) }, roll) })
    // One is cut, so that the rice shows.
    for (let i = 0; i < 2; i++) m.piece('dolma', 'cooked', () => m.at([.036 + i * .0225, b.y + .0092, .008 - i * .006], { ry: -1.32 - i * .3 }, () => { const s = m.r() * 90; m.sheet({ nu: 40, nv: 18, skin: 'berry', flip: true, tint: (u, v) => blend(0x5f6624, 0x827c34, clamp(.5 + noise(u * 5 + s, v * 5, 1))), f: (u, v) => { const a = u * TAU, k = v === 0 ? 0 : (1 - (1 - v) ** 12) ** .5; return [-.034 + v * .034, Math.sin(a) * .0089 * k, Math.cos(a) * .0098 * k] } }); m.sheet({ nu: 26, nv: 7, skin: 'curd', tint: (u, v) => v > .9 ? 0x4c5220 : 0xcdb98a, f: (u, v) => { const a = u * TAU; return [.0004 + .0006 * (1 - v), Math.sin(a) * .0089 * v, Math.cos(a) * .0098 * v] } }); for (let k = 0; k < 46; k++) { const a = m.r() * TAU, d = Math.sqrt(m.r()) * .0074; m.at([.0011, Math.sin(a) * d, Math.cos(a) * d], { ry: m.r.range(1.1, 2), rz: m.r() * 6, rx: m.r() * 6 }, () => grain(m, .0024, .0008, k % 9 ? m.r.pick([0xf4ead0, 0xe9dcb8]) : m.r.pick([0x4a7a28, 0x5a2a14]))) } }))
    m.item('yoghurt', 'dairy', () => m.at([.043, b.y - .001, .052], () => P.mound(m, { r: .019, h: .0125, skin: 'cream', tint: 0xfdfbf4, swirl: .0025, lump: .06 })))
    m.item('lemon', 'fruit', () => { for (let i = 0; i < 3; i++) m.at([-.037 + i * .019, b.y + .002 + i * .001, .056 + i * .003], { ry: i, rz: .13 }, () => P.citrusSlice(m, { r: .0155, h: .003 })) })
    m.item('herbs', 'leaf', () => m.at([.043, b.y + .011, .051], () => mint(m, { s: .55, pairs: 2 })))
  }, { size: .135 })
  dish('baklava', 'Baklava', 'Baklava', 'sweet', 1473, m => {
    const b = W.plate(m, .155, 'copper'), C = [[.0126, 0], [0, .0212], [-.0126, 0], [0, -.0212], [.0126, 0]], O = u => { const q = u * 4, e = Math.floor(q) % 4, f = q - Math.floor(q); return [C[e][0] + (C[e + 1][0] - C[e][0]) * f, C[e][1] + (C[e + 1][1] - C[e][1]) * f] }
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = i * .0268 + (j & 1) * .0134, z = j * .0229; if (Math.hypot(x, z) > .0815) continue
      m.piece('baklava', 'rusk', () => m.at([x, b.y, z], { ry: m.r.range(-.03, .03) }, () => { const H = .0245 + m.r.range(-.001, .001), s = m.r() * 90, tone = m.r.range(.93, 1.08)
        m.sheet({ nu: 20, nv: 20, skin: 'flaky', flip: true, grain: [1, 4, 1], heat: .5, tint: (u, v) => v > .4 && v < .64 ? blend(0x7d9638, 0x4f6424, .5 + .5 * noise(u * 30 + s, v * 40, 1)) : shade(blend(0xe2a548, 0xa8621c, v * 20 & 1 ? .85 : .1), tone), f: (u, v) => { const [X, Z] = O(u), k = 1 + (v > .4 && v < .64 ? .03 * noise(u * 26 + s, v * 30, 1) - .01 : (v * 20 & 1 ? -.02 : .012)) - .05 * (v > .96); return [X * k, H * v, Z * k] } })
        m.sheet({ nu: 20, nv: 4, skin: 'flaky', heat: .8, tint: (u, v) => shade(blend(0xe8a83c, 0xb8691c, clamp(v * v * .7 + .4 * noise(u * 6 + s, v * 4, 1))), tone), f: (u, v) => { const [X, Z] = O(u); return [X * v * .96, H + .0014 * (1 - v ** 3), Z * v * .96] } })
        m.at([0, H + .0012, 0], () => { for (let q = 0; q < 13; q++) m.at([m.r.range(-.0042, .0042), m.r.range(0, .001), m.r.range(-.0075, .0075)], { ry: q, rz: m.r.range(-.4, .4) }, () => m.ball([.0014, .0008, .001], { skin: 'seed', tint: m.r.pick([0x8fb03a, 0x74962e, 0xa9c152]), seg: 5, pow: 3 })) }) })) }
    m.item('syrup', 'honey', () => m.at([0, b.y - .0008, 0], () => P.pool(m, { r: .092, h: .0016, skin: 'honey', tint: 0xa8640f, lump: .06 })))
  }, { size: .16 })
  dish('lokum', 'Lokum', 'Turkish delight', 'sweet', 1777, m => {
    const b = W.plate(m, .11, 'silver')
    m.item('lokum', 'sweet', () => m.heap(38, { r: .043, size: .0088, floor: () => b.y, tall: 1.7 }, (i, p) => m.at([p.x, p.y - .0015, p.z], { ry: p.a, rx: m.r.range(-.22, .22), rz: m.r.range(-.22, .22) }, () => { const t = m.r.pick([0xdf6f88, 0xdf6f88, 0xeebb52, 0xf5e6cc, 0xf5e6cc, 0xa9bd68, 0xe79a5c]); m.ball([.0083, .0078, .0083], { skin: 'jelly', tint: t, pow: 5, warp: .06, seg: 16 }) })))
    m.item('sugar', 'sweet', () => { strew(m, 420, { r: .068, floor: b.y }, () => m.ball(m.r.range(.0003, .0009), { skin: 'sugar', tint: 0xffffff, seg: 5 })) })
    m.item('nuts', 'dried', () => strew(m, 26, { r: .068, floor: b.y + .001 }, () => m.ball([.0024, .0013, .0016], { skin: 'seed', tint: m.r.pick([0x8fb03a, 0x74962e]), pow: 3, seg: 8 })))
  }, { size: .115, dust: { lokum: .54 } })
  dish('turkishcoffee', 'Türkischer Mokka', 'Turkish coffee', 'drink', 1540, m => {
    const blue = 0x1f66a0, red = 0xcc3f24, white = 0xf4f3ee, turq = 0x3a9a96, china = { ...W.styles.iznik, warp: 0 }
    // Tulips lie on the glaze as thin drops of colour, so their edges stay crisp.
    const tulip = (len, wid, t) => { const drop = (k, h, tint, lift, x = 0) => m.at([0, lift, x], () => m.ball([len * k, h, wid * k], { skin: 'glaze', tint, seg: 16, warp: 0, shape: q => { q[2] *= 1 - .45 * q[0] / (len * k); return q } })); drop(1, t, blue, 0); drop(.58, t, red, t * .45) }
    ware(m, () => { m.lathe([[0, .0025], [.027, .0025], [.029, 0], [.031, .002], [.048, .0085], [.056, .0125], [.0565, .0135], [.055, .0138], [.047, .0102], [.03, .0048], [.02, .0045], [0, .0045]], { ...china, seg: 80, steps: 7, tint: (u, v, p) => { const d = Math.hypot(p[0], p[2]) * 1000; return p[1] < .004 ? white : d > 53.5 ? blue : d > 29.5 && d < 32 ? turq : white } }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; m.at([Math.cos(a) * .043, .00885, Math.sin(a) * .043], { ry: -a, rz: .3 }, () => tulip(.0068, .0036, .0006)) } })
    m.at([-.004, .0042, -.002], () => {
      ware(m, () => { m.lathe([[0, .003], [.012, 0], [.0135, .003], [.02, .016], [.0258, .034], [.0278, .045], [.0272, .0456], [.0264, .045], [.0242, .034], [.018, .016], [0, .007]], { ...china, seg: 72, steps: 8, tint: (u, v, p) => { const y = p[1] * 1000; return v > .52 ? (y > 41 ? blue : white) : y > 42 ? blue : y > 37.5 && y < 39.5 ? turq : y > 7 && y < 10 ? blue : white } }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; m.at([Math.cos(a) * .02305, .0245, Math.sin(a) * .02305], { ry: -a, rz: Math.PI / 2 - .33 }, () => m.at([0, 0, 0], { rx: Math.PI }, () => tulip(.0092, .0044, .0007))) } })
      m.item('drink', 'drink', () => { m.lathe([[0, .0385], [.005, .0385], [.009, .0385], [.013, .0386], [.017, .0386], [.021, .0386], [.0238, .0387], [.0256, .0392]], { hard: true, flip: false, skin: 'drink', seg: 64, tint: (u, v, p) => blend(0x4a2712, 0xa8713e, clamp(.12 + v ** 4 * .7 + .5 * noise(p[0] * 110, p[2] * 110, 1))) }); for (let i = 0; i < 30; i++) { const a = m.r() * TAU, d = .0245 - .004 * m.r() ** 2; m.at([Math.cos(a) * d, .0389, Math.sin(a) * d], () => m.ball(m.r.range(.0005, .0011), { skin: 'foam', tint: 0xa87a4c, seg: 7, warp: 0 })) } })
    })
    m.item('lokum', 'sweet', () => m.at([.0365, .0066, .012], { ry: .5, rz: .16 }, () => m.at([0, .0052, 0], () => m.ball([.0058, .0054, .0058], { skin: 'jelly', tint: 0xe0607f, pow: 5, seg: 14 }))))
  }, { size: .06, hot: true, needs: ['coffee'], dust: { lokum: .5 } })
  dish('rosesherbet', 'Rosenscherbett', 'Rose sherbet', 'drink', 900, m => { W.goblet(m, 'silver', 0xc8405c); m.item('petals', 'leaf', () => { [[.012, .006], [-.013, -.004], [.002, -.018], [-.006, .017], [.021, -.008]].forEach(([x, z], i) => m.at([x, .1203 + (i & 1) * .0008, z], { ry: i * 1.9, rz: m.r.range(-.12, .12) }, () => petal(m, m.r.pick([0xe2738c, 0xd9506f, 0xeb93a3])))) }) }, { size: .045 })
  dish('hummus', 'Hummus', 'Hummus', 'starter', 1250, m => {
    const b = W.plate(m, .125, 'clay'), R = .076, S = (x, z) => { const v = Math.hypot(x, z) / R, a = Math.atan2(z, x), g = Math.sin(v * 21 - a); return b.y + .001 + (v > 1 ? 0 : .0135 * (1 - Math.max(0, v - .74) ** 2 / .0676) * (1 - .62 * Math.exp(-((v / .42) ** 4))) + .0026 * g * clamp((v - .1) * 6) * clamp((.93 - v) * 6)) }
    m.item('hummus', 'porridge', () => m.sheet({ nu: 110, nv: 52, skin: 'cream', tint: (u, v, p) => blend(0xe8c688, 0xcfa65c, clamp(.4 + noise(p[0] * 40, p[2] * 40, 1) * .7)), f: (u, v) => { const a = u * TAU, d = R * v, x = Math.cos(a) * d, z = Math.sin(a) * d; return [x, S(x, z), z] } }))
    // Oil stands level and finds the furrow the spoon has left.
    m.item('oil', 'honey', () => { for (const [r, y] of [[.055, .0097]]) m.sheet({ nu: 72, nv: 10, skin: 'honey', tint: 0xb4951c, f: (u, v) => { const a = u * TAU, x = Math.cos(a) * r * v, z = Math.sin(a) * r * v; return [x, b.y + y, z] } }) })
    m.item('chickpeas', 'cooked', () => { for (let i = 0; i < 15; i++) { const a = i * 2.4, d = .0052 * Math.sqrt(i); m.at([Math.cos(a) * d, b.y + .0115 - d * .06, Math.sin(a) * d], { ry: a, rx: m.r() }, () => m.ball([.0054, .005, .005], { skin: 'boiled', tint: shade(0xe8bd70, m.r.range(.94, 1.06)), seg: 14, warp: .07, freq: 3 })) } })
    m.item('spice', 'dried', () => strew(m, 260, { r: .062, floor: (x, z) => S(x, z) + .0002 }, () => m.ball(m.r.range(.0004, .0008), { skin: 'seed', tint: m.r.pick([0x8c2f18, 0xa8482a, 0x74301c]), seg: 5, warp: 0 })))
    m.item('herbs', 'leaf', () => { P.chopped(m, 60, { r: .058, floor: S, size: .0021, tint: 0x4f8a2c }); m.at([.03, S(.03, .02), .02], () => P.sprig(m, { s: .8 })) })
  }, { size: .13 })
  dish('falafel', 'Falafel', 'Falafel', 'snack', 1880, m => {
    const b = W.plate(m, .12, 'iznik'), ball = () => m.ball([.0168, .0142, .0168], { skin: 'fried', tint: shade(0x9a5f28, m.r.range(.86, 1.12)), warp: .13, freq: 4, seg: 28 })
    m.item('salad', 'leaf', () => { for (let i = 0; i < 7; i++) m.at([-.004 + m.r.range(-.012, .012), b.y + .001 + i * .0008, -.02], { ry: .25 + i * .47 }, () => m.leaf({ len: m.r.range(.055, .068), wid: .024, curl: .35, tip: .3, ruffle: .005, waves: 3, nu: 14, nv: 20, tint: (u, v) => blend(0x6f9c34, 0xdfe9ae, clamp(.95 - v * 1.4 + (Math.abs(u - .5) < .06 ? .4 : 0))) })) })
    m.item('falafel', 'cooked', () => [[-.026, 0, -.03], [.008, 0, -.036], [-.036, 0, .002], [-.002, 0, -.002], [.031, 0, -.012], [-.018, .021, -.016], [.013, .021, -.018]].forEach(([x, y, z]) => m.at([x, b.y + .0165 + y, z], { ry: m.r() * 6, rx: m.r.range(-.3, .3) }, ball)))
    for (let i = 0; i < 2; i++) m.piece('half', 'cooked', () => m.at([.002 + i * .034, b.y + .0135, .041 - i * .007], { ry: .1 + i * .3, rx: 1.02 }, () => { const s = m.r() * 90; m.sheet({ nu: 34, nv: 12, skin: 'crumb', tint: (u, v, p) => v > .87 ? 0x7a4418 : blend(0xa9bb5c, 0xdccf92, clamp(.45 + noise(p[0] * 190 + s, p[2] * 190, 1) * 1.1)), f: (u, v) => { const a = u * TAU; return [Math.cos(a) * .0166 * v, .0006 * noise(Math.cos(a) * v * 7 + s, Math.sin(a) * v * 7, 1), Math.sin(a) * .0166 * v] } }); m.sheet({ nu: 34, nv: 12, skin: 'fried', tint: 0x9a5f28, flip: true, f: (u, v) => { const a = u * TAU, h = v * Math.PI / 2; return [Math.cos(a) * .0168 * Math.cos(h), -Math.sin(h) * .0125, Math.sin(a) * .0168 * Math.cos(h)] } }) }))
    m.item('pickle', 'pickled', () => { for (let i = 0; i < 6; i++) m.at([.055 + (i % 3) * .0068, b.y + .0028 + (i > 2 ? .0052 : 0), .006 + (i % 3) * -.002], { ry: 1.35 + m.r.range(-.25, .25) }, () => m.ball([.0165, .0028, .0028], { skin: 'kraut', tint: 0xd1457c, pow: 6, warp: .06, seg: 14 })) })
    m.at([0, b.y - .001, 0], () => dip(m, -.038, .045, 0xefe0c0, { r: .021, h: .015, skin: 'cream', stuff: 'dairy', look: 'iznik', k: .8 }))
    m.item('herbs', 'leaf', () => P.chopped(m, 40, { r: .014, size: .0017, y: b.y + .0125 }))
  }, { size: .125, hot: true })
  dish('tabbouleh', 'Taboulé', 'Tabbouleh', 'starter', 1850, m => {
    const b = W.bowl(m, .085, .045, 'iznik'), f = b.fill(.74), F = dome(f.r, .022, f.y - .001)
    m.item('herbs', 'leaf', () => { crumble(m, F, f.r, { skin: 'herb', rough: .003, freq: 160, ragged: 0, tint: (u, v, p) => blend(0x3f6e22, 0x6a9434, clamp(.5 + noise(p[0] * 120, p[2] * 120, 1) * 1.2)) }); lay(m, 1250, f.r * .985, F, () => m.at([0, .001, 0], { rz: m.r.range(-.3, .3) }, () => m.leaf({ skin: 'herb', tint: shade(m.r.pick([0x3f7a24, 0x4f8f2c, 0x5f9d38]), m.r.range(.85, 1.2)), len: m.r.range(.0045, .0075), wid: .0019, nu: 2, nv: 3, curl: .7 }))) })
    m.item('tomato', 'fruit', () => lay(m, 74, f.r * .93, F, () => m.at([0, .0012, 0], { rx: m.r(), rz: m.r() }, () => m.ball([.0029, .0025, .0027], { skin: 'pulp', tint: m.r.pick([0xd23a20, 0xc42a16, 0xdf5a36]), pow: 4, warp: .15, seg: 10 }))))
    m.item('bulgur', 'cooked', () => lay(m, 210, f.r * .95, F, () => m.at([0, .0022, 0], () => m.ball([.0017, .0012, .0013], { skin: 'boiled', tint: m.r.pick([0xe6c78c, 0xd9b26c]), seg: 5, warp: .1 }))))
    m.item('onion', 'root', () => lay(m, 60, f.r * .9, F, () => m.at([0, .002, 0], () => m.ball([.0019, .0012, .0016], { skin: 'kraut', tint: 0xf3efdc, pow: 4, seg: 6 }))))
    m.item('lemon', 'fruit', () => { for (let i = 0; i < 2; i++) m.at([.041 - i * .017, F(.041, .04) + .0065 + i * .0022, .036 + i * .012], { ry: -.85 - i * .25, rz: -.24 }, () => P.citrusSlice(m, { r: .0165, h: .0032 })) })
  }, { size: .09, needs: ['tomato'] })
  dish('pita', 'Pita', 'Pita bread', 'bread', -2000, m => {
    const b = W.basket(m, .115, .035)
    for (let i = 0; i < 5; i++) m.piece('bread', 'flatbread', () => m.at([[-.02, .024, 0, -.012, .012][i], b.y + .002 + i * .0125, [.012, -.01, .008, -.008, .004][i]], { ry: i * 1.3, rz: m.r.range(-.08, .08) }, () => m.puck({ r: .068, h: .012, dome: .011, bevel: .5, rough: .0026, inner: 14, seg: 48, top: { skin: 'crust', tint: (u, v, p) => blend(0xe0b87a, 0x7a4218, clamp(noise(p[0] * 50 + i * 9, p[2] * 50, 1) * 2 - .3)) }, side: { skin: 'crust', tint: 0xdcb274 } })))
  }, { size: .12, hot: true })
}
