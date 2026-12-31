import { TAU, blend, clamp, menu, mix, noise, shade, smooth, P } from './kit.js'
import { curve } from '../mesher.js'

// Stores and market goods: they stand, lie or hang without a plate.
const straw = 0xd2ab5c, twine = { skin: 'linen', tint: 0x9c8258 }
const sub = (a, b) => a.map((v, i) => v - b[i])
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }
/** Soft things flatten where they meet the ground. */
const rest = (m, fn, y = .0006) => {
  const { position: p, food } = m.body, i0 = p.length, lifted = new Set()
  fn()
  for (let i = i0 + 1; i < p.length; i += 3) if (p[i] < y) { p[i] = y + (y - p[i]) * .02; lifted.add(food[i - 1]) }
  // A part wilts towards its lowest point, which has moved up with the flattened side.
  for (const part of lifted) {
    let low = Infinity
    for (let i = 1; i < p.length; i += 3) if (food[i - 1] === part && p[i] < low) low = p[i]
    m.items[part].lo[1] = low
  }
}
/** Three strands along a path. */
const plait = (m, path, { w = .011, n = 5, r = .0082, tint = 0xcdb27c } = {}) => {
  const Q = curve(path, 40)
  for (let k = 0; k < 3; k++) m.tube(Q.map((q, i) => { const t = i / 40, a = t * n * TAU + k * TAU / 3, d = unit(sub(Q[Math.min(40, i + 1)], Q[Math.max(0, i - 1)])), upright = Math.abs(d[1]) > .7, side = upright ? [1, 0, 0] : unit([-d[2], 0, d[0]]), up = upright ? [0, 0, 1] : [0, 1, 0], s = w * Math.sin(a), h = w * .5 * Math.sin(a * 2); return q.map((v, j) => v + side[j] * s + up[j] * h) }),
    v => r * (1 - .3 * v), { skin: 'seed', grain: 2, seg: 10, steps: 2, squash: .8, tint: (u, v) => shade(blend(tint, 0x9c7f48, .5 + .5 * Math.sin(u * TAU * 4 + k)), .92 + .12 * Math.sin(v * 60 + k)) })
}
const wrap = (m, r, { n = 4, step = .0022, w = .0012, tie = true } = {}) => { for (let i = 0; i < n; i++) m.tube(Array.from({ length: 12 }, (_, j) => [Math.cos(j / 12 * TAU) * r, (i - n / 2) * step + .0008 * Math.sin(j + i), Math.sin(j / 12 * TAU) * r]), w, { ...twine, closed: true, seg: 6, steps: 3 }); if (tie) for (const e of [-1, 1]) m.tube([[r, 0, 0], [r + .006, -.004, e * .006], [r + .004, -.016, e * .012]], w, { ...twine, seg: 6, steps: 4 }) }
const loop = (m, y0, y1) => { const h = y1 - y0; m.tube([[-.0025, y0, 0], [-.006, y0 + h * .45, .001], [-.007, y1 - .008, 0], [0, y1, 0], [.007, y1 - .008, 0], [.006, y0 + h * .45, -.001], [.0025, y0, 0]], .0014, { ...twine, seg: 7, steps: 5 }) }

/** Dry bulb, neck along +Y, centre at the origin. */
const bulb = (m, r, tint) => { const s = m.r() * 90, flat = m.r.range(.86, 1), split = m.r() * TAU
  m.sheet({ nu: 30, nv: 22, flip: true, skin: 'boiled', grain: [1, .15, 1], heat: .5,
    tint: (u, v) => { const a = u * TAU, vein = Math.abs(Math.sin(a * 9 + .5 * noise(v * 4 + s, u * 3, 1))) ** 14, patch = noise(Math.cos(a) * 2 + s, v * 2.6, Math.sin(a) * 2); return blend(blend(tint, 0x7c3c16, clamp(.2 + patch * .7) * .6 + vein * .35), 0xdcb878, smooth(.86, .99, v) * .8 + .25 * smooth(.3, .6, patch)) },
    f: (u, v) => { const a = u * TAU, h = (1 - v) * Math.PI, c = -Math.cos(v * Math.PI), q = Math.sin(h), top = smooth(.8, 1, v), rib = 1 + .012 * Math.sin(a * 9) + .03 * noise(Math.cos(a) * 1.5 + s, c, Math.sin(a) * 1.5) - .012 * Math.exp(-((Math.sin((a - split) / 2) / .03) ** 2)); const R = r * (Math.max(0, q) ** .92 * rib * (1 - top) + top * .2 * (v === 1 ? 0 : 1)), y = r * flat * (c * .92 + top * .55); return [Math.cos(a) * R, y + (v < .1 ? r * .05 * (1 - v / .1) : 0), Math.sin(a) * R] } })
  for (let i = 0; i < 7; i++) { const a = i * 2.4, k = m.r.range(.1, .24) * r; m.tube([[Math.cos(a) * r * .06, -r * flat * .86, Math.sin(a) * r * .06], [Math.cos(a) * k * .8, -r * flat * .95, Math.sin(a) * k * .8], [Math.cos(a) * k * 1.6, -r * flat * m.r.range(.94, 1.04), Math.sin(a) * k * 1.6]], .0004, { skin: 'seed', tint: 0xc8ad78, seg: 5, steps: 2, caps: false }) }
}
const gold = m => m.r.pick([0xb8712c, 0xad6326, 0xc58438, 0xa45a28])
/** One onion at p whose dry neck runs to q. */
const tied = (m, p, q, r) => m.piece('onion', 'bulb', () => { const d = unit(sub(q, p)), s = p.map((v, i) => v + d[i] * r * 1.25); m.along(p, d, () => bulb(m, r, gold(m)), m.r() * 6); m.tube([s, s.map((v, i) => mix(v, q[i], .5)), q], v => r * (.2 - .04 * v), { skin: 'seed', tint: (u) => blend(0xc8a468, 0x8a6230, .5 + .5 * Math.sin(u * TAU * 5)), seg: 9, steps: 4, squash: .7 }) })
/** Brittle leaf ends. */
const tuft = (m, n, p, dir, len) => { for (let i = 0; i < n; i++) m.along(p, [dir[0] + m.r.range(-.3, .3), dir[1] + m.r.range(-.12, .3), dir[2] + m.r.range(-.35, .35)], () => m.at([0, 0, 0], { ry: m.r() * 6, rz: Math.PI / 2 }, () => m.leaf({ skin: 'seed', len: len * m.r.range(.6, 1.1), wid: .0055, curl: m.r.range(-.5, .5), fold: .6, tip: .3, tint: shade(0xc9ab70, m.r.range(.7, 1.1)), nu: 4, nv: 9 }))) }

/** Ear along +Y from the origin. fine draws every spikelet. */
const ear = (m, { len = .078, r = .0056, fine = false, tint = straw, awn = .05, awns = 14 } = {}) => {
  const rows = 11, s = m.r() * 9
  if (fine) for (let i = 0; i < rows * 2; i++) { const t = i / (rows * 2), k = Math.sin(Math.PI * (.16 + .74 * t)) ** .5, e = i & 1 ? 1 : -1; for (const q of [-1, 1]) m.at([e * r * .5 * k, len * (.03 + t * .9), q * r * .34 * k], { rz: -e * .3, rx: q * .26 }, () => m.ball([r * .42 * k, len * .062, r * .4 * k], { skin: 'seed', tint: (u, v) => shade(blend(tint, 0xf0d692, .6 * v), .86 + .2 * m.r()), seg: 9, warp: .04, shape: p => { const v = p[1] / (len * .062); p[0] *= 1 - .45 * Math.max(0, v); p[2] *= 1 - .45 * Math.max(0, v); return p } })) }
  else m.sheet({ nu: 8, nv: 22, flip: true, skin: 'seed', tint: (u, v) => shade(tint, .72 + .4 * Math.abs(Math.sin(v * rows * Math.PI + (Math.cos(u * TAU) > 0 ? 0 : 1.57)))), f: (u, v) => { const a = u * TAU, c = Math.cos(a), R = r * Math.sin(Math.PI * (.08 + .88 * v)) ** .5 * (.62 + .5 * Math.abs(Math.sin(v * rows * Math.PI + (c > 0 ? 0 : 1.57)))) * (v === 0 || v === 1 ? 0 : 1); return [c * R, v * len, Math.sin(a) * R * .78] } })
  for (let i = 0; i < awns; i++) { const t = (i + .5) / awns, e = i & 1 ? 1 : -1; m.at([e * r * .6, len * (.12 + t * .84), 0], { ry: m.r.range(-.7, .7) + s * 0 }, () => m.at([0, 0, 0], { rz: Math.PI / 2 - e * m.r.range(.1, .3) }, () => m.leaf({ skin: 'seed', len: awn * m.r.range(.8, 1.15), wid: .00036, fold: 0, curl: -e * .1, tip: .1, tint: shade(tint, 1.12), nu: 1, nv: 3 }))) }
}
/** Straw through the given points with an ear at its end. */
const stalk = (m, path, o = {}) => { const a = path.at(-2), b = path.at(-1), tint = shade(straw, m.r.range(.82, 1.12)); m.tube(path, v => .0017 - .0007 * v, { skin: 'seed', tint: (u, v) => Math.abs((v * 3.2) % 1 - .5) < .012 ? 0x8f6c34 : tint, seg: 5, steps: o.steps ?? 3, caps: !!o.fine }); m.along(b, sub(b, a), () => ear(m, { ...o, tint, len: (o.len ?? .078) * m.r.range(.85, 1.12) }), m.r() * 6) }

// ---- Herbs ------------------------------------------------------------------
const herbs = {
  sage: { leaves: 15, len: .038, wid: .0085, up: .75, tint: [0x7f9468, 0x8a9e74, 0x728a5e], dry: [0x9a9c78, 0x8a8e6a, 0xa6a282] },
  rosemary: { leaves: 44, len: .019, wid: .0011, up: .8, tint: [0x44663a, 0x52744a, 0x3a5a34], dry: [0x6a6c48, 0x5c5f3e, 0x787550] },
  oregano: { leaves: 32, len: .016, wid: .006, up: .55, tint: [0x5b8a34, 0x6b9a3e, 0x4c7a2c], dry: [0x7e8648, 0x8c8c54, 0x707640], bloom: [0xc49ab4, 0x86665c] },
  lavender: { leaves: 10, len: .03, wid: .0013, up: 1.1, tint: [0x7f9a74, 0x8ca684, 0x728c68], dry: [0x8c8e6c, 0x7c7e60, 0x989674], bloom: [0x7a62a8, 0x6e5c86] }
}
function branch(m, path, kind, dry) {
  const h = herbs[kind], tints = dry ? h.dry : h.tint, N = 24, Q = curve(path, N), stem = dry ? 0x74603c : kind === 'rosemary' ? 0x6e5a3a : 0x6f8646, k = dry ? .92 : 1
  m.tube(path, v => .0011 - .0006 * v, { skin: 'herb', tint: stem, seg: 5, steps: 3 })
  for (let i = 0; i < h.leaves; i++) {
    const t = mix(dry ? .4 : .36, 1, (i + .6) / h.leaves), j = Math.min(N - 1, Math.floor(t * N)), d = unit(sub(Q[j + 1], Q[j])), roll = (i >> 1) * 1.57 + (i & 1) * Math.PI + m.r.range(-.35, .35), size = k * m.r.range(.75, 1.15) * (1.15 - .55 * smooth(.55, 1, t))
    if (kind === 'lavender' && t > .62) continue
    m.along(Q[j], d, () => m.at([.0006, 0, 0], { rz: h.up * m.r.range(.75, 1.2) - (dry ? .1 : 0) }, () => m.leaf({ skin: 'herb', len: h.len * size, wid: h.wid * size * (dry ? .8 : 1), curl: dry ? m.r.range(-.7, .5) : m.r.range(-.5, .15), fold: dry ? .7 : .22, tip: .45, ruffle: dry && h.wid > .007 ? .0011 : 0, waves: 2, nu: h.wid > .007 ? 4 : h.wid > .004 ? 3 : 1, nv: h.wid > .007 ? 8 : h.wid > .004 ? 6 : 3, tint: h.wid > .004 ? (c => (u, v) => blend(c, dry ? 0xb4a67c : 0xc4d09c, Math.abs(u - .5) < .1 ? .4 : 0))(shade(m.r.pick(tints), m.r.range(.85, 1.15))) : shade(m.r.pick(tints), m.r.range(.85, 1.15)) })), roll)
  }
  if (h.bloom) { const n = kind === 'lavender' ? 20 : 9, from = kind === 'lavender' ? .78 : .92; for (let i = 0; i < n; i++) { const t = mix(from, 1, i / n), j = Math.min(N - 1, Math.floor(t * N)), f = t * N - j, p = Q[j].map((v, a) => mix(v, Q[j + 1][a], f)), a = i * 2.4; m.along(p, sub(Q[j + 1], Q[j]), () => m.at([Math.cos(a) * .0026, 0, Math.sin(a) * .0026], { rz: -.5 * Math.cos(a), rx: .5 * Math.sin(a) }, () => m.ball([.0014, .0028, .0014], { skin: 'herb', tint: shade(h.bloom[dry ? 1 : 0], m.r.range(.75, 1.25)), seg: 5, warp: .1 }))) } }
}

// ---- Hazelnuts ----------------------------------------------------------------
/** Nut in its ragged green cup, opening along +Y. */
const cobnut = (m, r) => { const s = m.r() * 90, lobes = m.r.int(6, 8), c = m.r.pick([0x8fa84a, 0xa2b45a, 0x7f9a40, 0xb0ac5c])
  m.item('nuts', 'dried', () => m.at([0, r * .95, 0], () => m.sheet({ nu: 16, nv: 11, flip: true, skin: 'nut', grain: [1, .2, 1], tint: (u, v) => blend(blend(0xb9854a, 0x8e5a2c, .5 + .5 * Math.sin(u * TAU * 8 + s)), 0xe2cba0, smooth(.8, .98, v)), f: (u, v) => { const a = u * TAU, q = -Math.cos(v * Math.PI); return [Math.cos(a) * r * Math.sin(v * Math.PI) ** .9, r * q * (q > 0 ? 1.16 : .9), Math.sin(a) * r * Math.sin(v * Math.PI) ** .9] } })))
  m.piece('husk', 'leaf', () => m.sheet({ nu: 42, nv: 9, flip: true, skin: 'leaf', tint: (u, v) => shade(blend(blend(0xc3cf8c, c, smooth(0, .4, v)), 0x9a7a3c, smooth(.84, 1, v) * .7), .9 + .14 * Math.sin(u * TAU * lobes * 2)), f: (u, v) => { const a = u * TAU, cut = Math.abs(Math.sin(a * lobes / 2 + .5 * noise(Math.cos(a) * 2 + s, Math.sin(a) * 2, 1))), reach = 1.45 + .75 * cut + .3 * noise(Math.cos(a) * 2 + s, Math.sin(a) * 2, 5), h = v * reach, R = r * (h < 1 ? 1.1 * Math.sqrt(Math.max(0, 1 - (1 - h) ** 2)) : 1.1 + .35 * (h - 1) ** 1.6 + .1 * Math.sin(a * lobes) * (h - 1)); return [Math.cos(a) * R, r * (h - .1), Math.sin(a) * R] } })) }

export default D => {
  const dish = menu(D, 'europe')
  dish('farmloaf', 'Bauernlaib', 'Farmhouse loaf', 'bread', -500, (m, { left }) => {
    const s = m.r() * 90, R = .135, H = .098, open = left < .995, stop = open ? clamp(left, .12, 1) : 1
    // x runs along the loaf, a around it. Basket rings and cracks sit on the crust only.
    const crack = (x, z) => { const q = Math.abs(noise(x * 13 + s, z * 13, 3) + .35 * noise(x * 34, z * 34 + s, 7)); return (1 - smooth(.0, .075, q)) * smooth(.1, .45, noise(x * 9, z * 9 + s, 11) + .4) }
    const at = (t, a) => { const x = -Math.cos(t * Math.PI), e = Math.sqrt(Math.max(0, 1 - x * x)), c = Math.cos(a), q = Math.sin(a), k = 1 + .045 * noise(x * 1.8 + s, c * e * 1.8, q), X = x * R * k, Z = c * e * R * k, dome = Math.max(0, q) ** .82 * e ** .72
      const y = q > 0 ? .026 * e ** .4 + (H - .026) * dome * k : .026 * e ** .4 * (1 - (-q) ** .5); return [X, Math.max(0, y - (q > .12 ? .0042 * crack(X, Z) * smooth(.12, .4, q) : 0)), Z * (q < 0 ? 1 - .1 * q * q : 1)] }
    const end = Math.acos(1 - 2 * stop) / Math.PI
    m.item('bread', 'bread', () => {
      m.sheet({ nu: 110, nv: Math.round(96 * end) + 6, flip: true, skin: 'darkcrust', heat: (u, v, p) => clamp(p[1] / H * 1.1), f: (u, v) => at(v * end, u * TAU),
        tint: (u, v, p) => { const d = Math.hypot(p[0], p[2]), up = smooth(.02, .06, p[1]), ring = smooth(-.15, .75, Math.sin(d * 410 + .8 * noise(p[0] * 20, p[2] * 20, s))), flour = up * clamp(ring * .75 + noise(p[0] * 26 + s, p[2] * 26, 2) * .7), cr = crack(p[0], p[2]) * up; return blend(blend(blend(0xa8713a, 0x7a4720, clamp(.4 + noise(p[0] * 15, p[2] * 15, s))), 0xefe4cc, flour * .7), 0xd6a868, cr * .85) } })
      if (open) { const face = at(end, 0)[0], cy = H * .42; m.sheet({ nu: 96, nv: 30, flip: true, skin: 'crumb', ...P.crumb((u, v, p) => shade(0xf2e2c4, 1 + .07 * noise(p[1] * 60, p[2] * 60, s)), (u, v) => 1 - v, 0x7a4a22), f: (u, v) => { const p = at(end, u * TAU), k = 1 - v; return [face + (p[0] - face) * k + .0012 * (1 - k * k), mix(cy, p[1], k), p[2] * k] } }) }
    })
  }, { size: .15 })
  dish('onionbraid', 'Zwiebelzopf, liegend', 'Onion braid', 'store', -2000, m => {
    m.item('braid', 'dried', () => rest(m, () => { plait(m, [[-.16, .024, 0], [.02, .026, 0], [.15, .016, .006], [.25, .0085, -.008], [.31, .0085, -.002]], { n: 6.5 }); tuft(m, 12, [.305, .008, -.002], [1, 0, 0], .07) }))
    m.item('ware', 'ware', () => rest(m, () => m.along([.292, .0085, -.003], [1, 0, .1], () => wrap(m, .0118, { tie: false }))))
    rest(m, () => { for (let i = 0; i < 6; i++) { const x = -.185 + i * .053, k = 1.08 - i * .035; for (const [dx, z, up] of [[0, .042, 0], [.026, -.042, 0], [.014, m.r.range(-.006, .006), 1]]) { const r = k * m.r.range(.0255, .029), y = r * .96 + up * .036; tied(m, [x + dx + m.r.range(-.005, .005), y, z + m.r.range(-.003, .005) * Math.sign(z)], [x + dx + m.r.range(.03, .05), up ? .036 : m.r.range(.018, .03), z * .12], r) } } })
  }, { size: .27 })
  dish('onionrope', 'Zwiebelzopf, hängend', 'Hanging onion braid', 'store', -2000, m => {
    const H = .5
    m.item('braid', 'dried', () => { plait(m, [[0, .06, 0], [0, .2, .002], [.001, .32, -.001], [0, H - .05, 0]], { n: 6.5 }); tuft(m, 9, [0, H - .052, 0], [0, 1, 0], .036) })
    m.item('ware', 'ware', () => { m.at([0, H - .058, 0], () => wrap(m, .0125, { n: 5 })); loop(m, H - .062, H) })
    tied(m, [.004, .03, .002], [0, .078, 0], .029)
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const a = j * TAU / 3 + i * TAU / 6 + m.r.range(-.1, .1), r = (1.06 - i * .035) * m.r.range(.0255, .029), d = .038 - i * .0008, y = .067 + i * .0435 + m.r.range(-.003, .003); tied(m, [Math.cos(a) * d, y, Math.sin(a) * d], [Math.cos(a) * .006, y + .05, Math.sin(a) * .006], r) }
  }, { size: .27, hangs: .5 })
  dish('herbbunch', 'Kräuterbund', 'Bunch of fresh herbs', 'store', -3000, m => {
    m.item('herbs', 'leaf', () => rest(m, () => { const list = ['sage', 'rosemary', 'oregano', 'oregano', 'sage', 'rosemary', 'oregano', 'sage', 'oregano', 'rosemary', 'sage', 'oregano', 'rosemary', 'oregano', 'sage', 'rosemary', 'oregano', 'sage', 'oregano', 'sage', 'rosemary', 'oregano', 'sage', 'oregano']; list.forEach((k, i) => { const a = ((i * .618) % 1 - .5) * 1.05, e = .02 + .3 * (i / list.length) + m.r.range(0, .05), L = m.r.range(.14, .19), q = [m.r.range(-.007, .007), m.r.range(.006, .017)]; branch(m, [[-.115 + m.r.range(-.012, .012), .004 + m.r() * .012, -a * .035 + q[0]], [-.055, q[1], q[0]], [-.055 + L * .5, q[1] + e * L * .42 + .006, q[0] + a * L * .42], [-.055 + L * Math.cos(a), q[1] + e * L * .62, q[0] + a * L]], k, false) }) }))
    m.item('ware', 'ware', () => rest(m, () => m.along([-.056, .0115, 0], [1, 0, 0], () => wrap(m, .0125, { n: 5 }))))
  }, { size: .15 })
  dish('driedherbs', 'Getrockneter Kräuterbund', 'Dried herbs, hung up', 'store', -3000, m => {
    const H = .31, y = H - .075
    m.item('herbs', 'dried', () => { const n = 26; for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / n), k = ['lavender', 'oregano', 'sage', 'oregano', 'rosemary', 'lavender'][i % 6], L = Math.min(y - .003, m.r.range(.18, .245)), c = Math.cos(a) * d, s = Math.sin(a) * d; branch(m, [[c * .02, y + m.r.range(.028, .044), s * .02], [c * .0095, y, s * .0095], [c * .036, y - L * .5, s * .036], [c * .05, y - L, s * .05]], k, true) } })
    m.item('ware', 'ware', () => { m.at([0, y, 0], () => wrap(m, .0125, { n: 6 })); loop(m, y + .004, H) })
  }, { size: .16, hangs: .31 })
  dish('wheatsheaf', 'Getreidegarbe', 'Sheaf of wheat', 'store', -7000, m => {
    m.item('wheat', 'dried', () => {
      const n = 170; for (let i = 0; i < n; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / n), t = a + .55, u = a - .35 + m.r.range(-.12, .12), top = m.r.range(.5, .575) - .07 * d * d, w = .047 * d, out = d * m.r.range(.105, .135), droop = m.r.range(.012, .034) * (.3 + d)
        stalk(m, [[Math.cos(t) * d * .098, m.r() * .006, Math.sin(t) * d * .098], [Math.cos(a) * w, .27, Math.sin(a) * w], [Math.cos(u) * out * .82, top - .06, Math.sin(u) * out * .82], [Math.cos(u) * (out + droop), top, Math.sin(u) * (out + droop)]], { awns: 7, awn: .046, len: .072, r: .0062, steps: 3 }) }
    })
    m.item('band', 'dried', () => { for (let k = 0; k < 3; k++) m.tube(Array.from({ length: 28 }, (_, j) => { const a = j / 28 * TAU, b = a * 7 + k * TAU / 3; return [Math.cos(a) * (.0525 + .0035 * Math.cos(b)), .27 + .0045 * Math.sin(b), Math.sin(a) * (.0525 + .0035 * Math.cos(b))] }), .0036, { closed: true, skin: 'seed', tint: shade(0xc09848, .9 + k * .1), seg: 7, steps: 2 }); for (let i = 0; i < 9; i++) m.tube([[.004 * (i - 4) * .3, .272, .053], [.006 * (i - 4) * .5, .262 - i * .001, .062], [.006 * (i - 4), .215 - m.r() * .03, .067 + m.r() * .006]], .0014, { skin: 'seed', tint: shade(straw, m.r.range(.8, 1.1)), seg: 5, steps: 4 }) })
  }, { size: .3, tall: .7 })
  dish('wheatears', 'Weizenähren', 'Ears of wheat', 'store', -7000, m => {
    m.item('wheat', 'dried', () => rest(m, () => { for (let i = 0; i < 11; i++) { const a = (i - 5) * .055 + m.r.range(-.03, .03), y = .004 + (i % 3) * .0046, L = m.r.range(.2, .235); stalk(m, [[-.135 + m.r.range(-.015, .015), y * .6, -a * .13], [-.03, y + .002, a * .02], [-.03 + L * .42, y + .004, a * L * .55], [-.03 + L * .62, y + .003, a * L * .95]], { fine: true, awns: 18, awn: .06, len: .082, r: .0068, steps: 5 }) } }))
    m.item('ware', 'ware', () => rest(m, () => m.along([-.03, .0085, 0], [1, 0, 0], () => m.at([0, 0, 0], { s: [.62, 1, 1] }, () => wrap(m, .013, { n: 4 })))))
  }, { size: .19 })
  dish('wheatgrain', 'Loses Korn', 'Loose wheat grain', 'store', -7000, m => {
    m.item('grain', 'dried', () => { const s = m.r() * 90, r = .085, h = .036, floor = (x, z) => { const d = Math.hypot(x, z) / (r * (1 + .1 * noise(x * 14 + s, z * 14, 1))); return Math.max(.0004, h * (d < 1 ? (1 - d) ** 1.05 * (1 + .25 * d) : 0)) }
      m.sheet({ nu: 60, nv: 22, flip: true, skin: 'seed', tint: (u, v, p) => shade(0xb98644, 1 + .5 * noise(p[0] * 420, p[2] * 420, 1)), f: (u, v) => { const a = u * TAU, x = Math.cos(a) * r * v, z = Math.sin(a) * r * v; return [x, floor(x, z) - (v === 1 ? .0004 : 0), z] } })
      const kernel = (x, z, y) => m.at([x, y, z], { ry: m.r() * 6, rz: m.r.range(-.5, .5), rx: m.r() * 6 }, () => m.ball([.0036, .0017, .0019], { skin: 'seed', tint: shade(m.r.pick([0xcf9a50, 0xbd8640, 0xdcae66, 0xc48c48]), m.r.range(.85, 1.12)), seg: 6, warp: .05, shape: q => { if (q[1] > .0009) q[1] -= .0005 * Math.exp(-((q[2] / .0005) ** 2)); return q } }))
      for (let i = 0; i < 2300; i++) { const a = m.r() * TAU, d = Math.sqrt(m.r()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d; kernel(x, z, floor(x, z) + .0011) }
      for (let i = 0; i < 90; i++) { const a = m.r() * TAU, d = r * (1 + .5 * m.r() ** 2.2); kernel(Math.cos(a) * d, Math.sin(a) * d, .0014) } })
  }, { size: .12 })
  dish('hazelnutpile', 'Lose Haselnüsse', 'Loose hazelnuts', 'store', -9000, m => {
    m.item('nuts', 'dried', () => { m.heap(105, { r: .068, size: .0086, tall: 1.5 }, (i, p) => m.at([p.x, Math.max(0, p.y - .0086), p.z], () => P.hazelnut(m))); for (let i = 0; i < 7; i++) { const a = i * .9 + m.r(), d = m.r.range(.082, .108); m.at([Math.cos(a) * d, 0, Math.sin(a) * d], () => P.hazelnut(m)) } })
  }, { size: .11 })
  dish('cobnuts', 'Haselnüsse in der Hülle', 'Cobnuts in their husks', 'store', -9000, m => {
    rest(m, () => m.heap(17, { r: .062, size: .0165, tall: 1.3 }, (i, p) => m.at([p.x, p.y + .001, p.z], { ry: p.a, rz: m.r.range(.5, 1.9), rx: m.r.range(-.4, .4) }, () => { const n = m.r.int(1, 3); for (let k = 0; k < n; k++) m.at([0, 0, 0], { ry: k / n * TAU, rz: n > 1 ? .72 : 0 }, () => m.at([0, .002, 0], () => cobnut(m, m.r.range(.0084, .0095)))); m.item('stalk', 'leaf', () => m.tube([[0, .002, 0], [.001, -.007, 0], [.003, -.014, .001]], .0011, { skin: 'herb', tint: 0x8c9450, seg: 6, steps: 3 })) })))
  }, { size: .11 })
}
