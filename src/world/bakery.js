import { TAU, blend, clamp, menu, mix, noise, shade, smooth, P } from './kit.js'
import { curve } from '../mesher.js'

// The bakery. A few tools make every bread: a loaf, a strand, a braid, cuts
// that burst open in the oven, and seeds that follow whatever they fall on.
const sub = (a, b) => a.map((v, i) => v - b[i])
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }
const pw = (x, e) => Math.sign(x) * Math.abs(x) ** e
/** How far a superellipse reaches in a direction. Even steps in angle, so flat sides keep their points. */
const reach = (c, s, n) => (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n)

// ---- Crusts -------------------------------------------------------------------
const wheat = { skin: 'crust', tint: 0xdca858, dark: 0xb06c2c, open: 0xf0d9a8 }
const rustic = { skin: 'darkcrust', tint: 0xa8703a, dark: 0x6a3a1a, open: 0xdcb880 }
const rye = { skin: 'darkcrust', tint: 0x9a6438, dark: 0x64391c, open: 0xb88a58 }
const lye = { skin: 'lye', tint: 0x9c6230, dark: 0x623a18, gold: .75, open: 0xf2dcae }
const washed = { skin: 'glazed', tint: 0xcc7e2c, dark: 0x9a5018, open: 0xeec67c }
const white = { skin: 'crumb', tint: 0xf4e6c6 }, grey = { skin: 'crumb', tint: 0xcdb084 }, brown = { skin: 'ryecrumb', tint: 0xa67e50 }, yellow = { skin: 'crumb', tint: 0xf4dc98 }

/** Cut from a to b through optional points. w half width, d depth, lip a raised edge, pale how far it burst. */
const slash = (p, w = .008, d = .005, o = {}) => ({ line: curve(p, 14), w, d, lip: 0, pale: 1, even: false, ...o })
function cutAt(cuts, x, z) {
  let best = 0, dy = 0, edge = 0
  for (const c of cuts) {
    let D = 1e9, s = 0, side = 1
    for (let i = 0; i < 14; i++) {
      const [ax, , az] = c.line[i], [bx, , bz] = c.line[i + 1], ex = bx - ax, ez = bz - az, k = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez + 1e-12)), px = x - ax - ex * k, pz = z - az - ez * k, q = px * px + pz * pz
      if (q < D) { D = q; s = (i + k) / 14; side = ex * pz - ez * px > 0 ? 1 : -1 }
    }
    const w = c.w * (c.even ? 1 : Math.max(.12, Math.sin(Math.PI * clamp(s, .02, .98)) ** .6)), q = Math.sqrt(D) / w
    if (q > 2.8) continue
    const inside = smooth(1.3, .5, q)
    // The inside swells back up between two furrows.
    dy += c.d * inside * (-1 + (c.pale ? .85 : .1) * Math.max(0, 1 - q * q))
    dy += c.lip * smooth(0, .3, s) * smooth(1, .85, s) * Math.exp(-(((q - 1.3) / .5) ** 2)) * (side > 0 ? 1 : .15)
    best = Math.max(best, inside * c.pale); edge = Math.max(edge, Math.exp(-(((q - 1.05) / .3) ** 2)) * (c.pale ? 1 : .6))
  }
  return [best, dy, edge]
}

/** Colour shared by loaves and strands. q[4] is how open a cut is, q[5] its burnt edge, q[6] the height share. */
const crustTint = (o, s) => (u, v, q) => {
  const n = noise(q[0] * 24 + s, q[2] * 24, q[1] * 24), fine = noise(q[0] * 95, q[2] * 95 + s, 3)
  let c = blend(o.tint, o.dark, clamp(.34 + n * .75 + .16 * fine + (o.bake ?? 0)))
  // Lye browns deepest on the back; low and thin places stay golden.
  if (o.gold) c = blend(c, 0xcf9446, clamp(o.gold * smooth(.62, .12, q[6]) + .5 * smooth(.1, .5, n) + (o.thin ? o.thin(v) : 0)))
  if (o.pan) c = blend(c, o.panTint ?? 0xc88c44, smooth(.75, .35, q[6]) * o.pan)
  if (o.flour) c = blend(c, 0xf1e8d6, clamp(o.flour * smooth(.25, .6, q[6]) * (.55 + (o.rings ? .75 * Math.sin(Math.hypot(q[0], q[2]) * o.rings) : 0) + 1.1 * noise(q[0] * 38 + s, q[2] * 38, 5))))
  c = blend(c, shade(o.dark, .7), (q[5] ?? 0) * .6)
  return q[4] ? blend(c, blend(o.open, o.tint, clamp(.18 + .6 * fine)), q[4]) : c
}

/**
 * A body along x, made of superellipses: plan seen from above, dome over it, base below.
 * left cuts it open at the +x end.
 */
function loaf(m, { len = .28, wid = .13, h = .08, plan = 2.2, dome = 2.1, base = 3.4, foot = .34, rise = .8, warp = .05, waist = 0, mounds = 0, bow = 0, tips = 0, dents = [], wrinkle = 0, cracks = 0, cuts = [], nu = 76, nv = 92, left = 1, cut = white, grain = 1, pinch, ...look }) {
  const s = m.r() * 90, L = len / 2, W = wid / 2, y0 = h * foot
  const crackAt = (x, z) => { const q = Math.abs(noise(x * 17 + s, z * 17, 3) + .4 * noise(x * 44, z * 44 + s, 7)); return cracks * (1 - smooth(0, .085, q)) * smooth(.1, .5, noise(x * 11, z * 11 + s, 11) + .45) }
  const at = (t, a) => {
    const c0 = -Math.cos(t * Math.PI), e0 = Math.abs(Math.sin(t * Math.PI)), g = reach(c0, e0, plan), X = c0 * g, e = e0 * g, c = Math.cos(a), q = Math.sin(a), n = q < 0 ? base : dome, l = reach(c, q, n), k = 1 + warp * noise(X * 1.7 + s, c * e * 1.5, q)
    const w = W * e * k * (1 - waist * Math.exp(-((X / .2) ** 2))) * (pinch ? pinch(X) : 1), x = X * L * (1 + warp * noise(X * 1.7 + s, 9, 5)), z = c * l * w, up = Math.abs(q) * l
    let y = y0, o = 0, edge = 0
    if (q < 0) y *= 1 - up * e ** .45; else {
      y += (h - y0) * up * e ** rise * k * (1 - .55 * waist * Math.exp(-((X / .16) ** 2))) * (mounds ? .8 + .2 * Math.abs(Math.sin((X + 1) / 2 * Math.PI * mounds)) ** .6 : 1)
      const over = smooth(.02, .3, q)
      if (cuts.length) { const r = cutAt(cuts, x, z); o = r[0] * over; y += r[1] * over; edge = r[2] * over }
      if (cracks) { const r = crackAt(x, z) * over; y -= .0035 * r; o = Math.max(o, r * .8) }
      for (const [dx, dz, r, d] of dents) y -= d * Math.exp(-(((x - dx) ** 2 + (z - dz) ** 2) / (r * r))) * over
      if (wrinkle) y += wrinkle * noise(x * 60 + s, z * 38, 2) * over
    }
    if (tips) y += tips * Math.abs(X) ** 3
    return [x, Math.max(0, y), z + bow * (1 - X * X), undefined, o, edge, clamp(y / h)]
  }
  const X = clamp(left * 2 - 1, -.8, 1), stop = left > .995 ? 1 : Math.atan2((1 - Math.abs(X) ** plan) ** (1 / plan), -X) / Math.PI
  const heat = q => clamp(.25 + .8 * q[6]) * (1 - .55 * (q[4] ?? 0))
  m.sheet({ nu, nv: Math.round(nv * stop) + 4, flip: true, skin: look.skin, grain, tint: crustTint(look, s), f: (u, v) => { const q = at(v * stop, u * TAU); q[3] = heat(q); return q } })
  if (stop < 1) {
    const face = at(stop, 0)[0], cy = h * .45, bz = bow * (1 - X * X)
    m.sheet({ nu, nv: 24, flip: true, skin: cut.skin, ...P.crumb(cut.tint, (u, v) => 1 - v, shade(look.dark, .95)), f: (u, v) => { const q = at(stop, u * TAU), k = 1 - v; return [face + (q[0] - face) * k + .0012 * (1 - k * k), mix(cy, q[1], k), mix(bz, q[2], k)] } })
  }
  return { at: (t, a) => at(t * stop, a), weight: t => Math.abs(Math.sin(t * stop * Math.PI)), top: Math.PI }
}

/** A roll of dough along a path. r is a radius or (v, a) => radius, split (v, a) => 0..1 opens the skin. */
function strand(m, path, r, { closed = false, squash = .92, seg = 24, rows, split, depth = .003, lay = true, grain = 1, cap = 1, ...look } = {}) {
  const s = m.r() * 90, N = Math.max(24, (path.length - 1) * 6), Q = curve(path, N, closed), R = typeof r === 'function' ? r : () => r
  const F = Q.map((q, i) => { const d = unit(sub(Q[closed ? (i + 1) % N : Math.min(N, i + 1)], Q[closed ? (i - 1 + N) % N : Math.max(0, i - 1)])), side = unit([-d[2], 0, d[0]]); return [side, cross(d, side).map(v => -v), d] })
  let arc = 0; for (let i = 0; i < N; i++) arc += Math.hypot(...sub(Q[i + 1], Q[i]))
  const at = (t, a) => {
    // Rows crowd towards the ends, where the tip rounds off.
    const v = closed ? t : mix(t, .5 - .5 * Math.cos(t * Math.PI), .55), f = v * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, c = Math.cos(a), q = Math.sin(a), [S, U, D] = F[i], [S2, U2] = F[i + 1]
    let rad = R(v, a), push = 0
    if (!closed) { const e = Math.min(v, 1 - v) * arc, w = rad * cap; if (e < w) rad *= Math.sqrt(Math.max(0, 1 - (1 - e / w) ** 2)) }
    const o = split ? split(v, a) : 0
    if (o) push = -depth * o * .7
    const g = rad * (1 + .03 * noise(v * arc * 40 + s, c, q)) + push, out = [0, 1, 2].map(j => mix(Q[i][j], Q[i + 1][j], k) + mix(S[j], S2[j], k) * c * Math.max(0, g) + mix(U[j], U2[j], k) * q * Math.max(0, g) * squash)
    if (lay && out[1] < .0006) out[1] = .0006 + (.0006 - out[1]) * .02
    return [...out, undefined, o, o > .05 && o < .6 ? .8 : 0, clamp(.5 + .5 * q)]
  }
  m.sheet({ nu: seg, nv: rows ?? Math.round(clamp(arc / .0032, 26, 190)), flip: true, skin: look.skin, grain, tint: crustTint(look, s), f: (u, v) => { const q = at(v, u * TAU); q[3] = clamp(.3 + .6 * q[6]) * (1 - .55 * q[4]); return q } })
  return { at, weight: () => 1, top: Math.PI }
}

/** Strands woven along x, or around a ring of the given radius. */
function braid(m, { len = .3, n = 3, turns = 4, w = .03, h = .013, r = .024, taper = 1, ring = 0, y = 0, ...o }) {
  const N = Math.round(turns * 10), out = []
  for (let k = 0; k < n; k++) {
    const path = Array.from({ length: ring ? N : N + 1 }, (_, i) => {
      const t = i / N, a = t * turns * TAU + k * TAU / n, e = ring ? 1 : mix(1, Math.sin(Math.PI * mix(.1, .9, t)) ** .8, taper), z = w * e * Math.sin(a), Y = y + r * e * .9 + h * e * (1 + Math.sin(a * 2)), T = t * TAU
      return ring ? [Math.cos(T) * (ring + z), Y, Math.sin(T) * (ring + z)] : [(t - .5) * len, Y, z]
    })
    out.push(strand(m, path, ring ? r : v => r * mix(1, Math.sin(Math.PI * mix(.1, .9, v)) ** .8, taper), { closed: !!ring, squash: .84, seg: 22, ...o }))
  }
  return out
}

// ---- Toppings -------------------------------------------------------------------
const seedOf = {
  poppy: (m, k) => m.ball([.00095 * k, .0007 * k, .0008 * k], { skin: 'seed', tint: m.r.pick([0x23262f, 0x2e313c, 0x1b1d24]), seg: 5, warp: 0 }),
  sesame: (m, k) => m.ball([.0018 * k, .0006 * k, .001 * k], { skin: 'seed', tint: m.r.pick([0xf0dcae, 0xe8cd94, 0xf6e8c6]), seg: 6, warp: 0 }),
  nigella: (m, k) => m.ball([.0013 * k, .0007 * k, .0008 * k], { skin: 'seed', tint: 0x1a1a1c, seg: 5, warp: 0 }),
  linseed: (m, k) => m.ball([.0022 * k, .0006 * k, .0011 * k], { skin: 'nut', tint: m.r.pick([0x7a4520, 0x8e5428]), seg: 6, warp: 0 }),
  pumpkin: (m, k) => m.ball([.0062 * k, .0012 * k, .0033 * k], { skin: 'seed', tint: m.r.pick([0x7e7c4a, 0x6e7044, 0x93905c]), seg: 11, warp: .04, shape: q => { q[2] *= 1 - q[0] * 45; return q } }),
  sunflower: (m, k) => m.ball([.0048 * k, .0014 * k, .0022 * k], { skin: 'seed', tint: m.r.pick([0xd8c8a0, 0xc8b488, 0xb8a47c]), seg: 9, warp: .04 }),
  oat: (m, k) => m.ball([.0042 * k, .0005 * k, .0029 * k], { skin: 'seed', tint: m.r.pick([0xe8d6aa, 0xdcc592]), seg: 9, warp: .1 }),
  salt: (m, k) => m.ball(m.r.range(.0009, .0017) * k, { pow: 5, skin: 'sugar', tint: 0xffffff, seg: 6, warp: .1 }),
  pearl: (m, k) => m.ball(m.r.range(.0016, .0026) * k, { pow: 3, skin: 'sugar', tint: 0xffffff, seg: 7, warp: .15 }),
  almond: (m, k) => m.ball([.0072 * k, .0005 * k, .0042 * k], { skin: 'nut', tint: m.r.pick([0xf0dcb4, 0xe2c48e]), seg: 11, warp: .06 }),
  rosemary: (m, k) => m.leaf({ skin: 'herb', len: .013 * k, wid: .0009, curl: m.r.range(-.3, .3), tint: 0x4c6638, nu: 2, nv: 4 })
}
/** Seeds pressed into a body from tools above. from and to bound the angle over the back. */
const top = (m, body, n, kind, { from = .14, to = .86, ends = .06, k = 1, sink = .0002, keep } = {}) => m.item(kind, kind === 'salt' || kind === 'pearl' ? 'sweet' : kind === 'rosemary' ? 'leaf' : 'dried', () => {
  for (const b of Array.isArray(body) ? body : [body]) for (let i = 0, tries = 0; i < n && tries < n * 8; tries++) {
    const t = m.r.range(ends, 1 - ends), a = m.r.range(from, to) * Math.PI, p = b.at(t, a)
    if (m.r() > b.weight(t) || p[4] > .4 || p[5] > .35 || keep && !keep(p, t, a)) continue
    const N = unit(cross(sub(b.at(t + .004, a).slice(0, 3), p.slice(0, 3)), sub(b.at(t, a + .03).slice(0, 3), p.slice(0, 3)))), d = N[1] < 0 ? N.map(v => -v) : N
    m.along([0, 1, 2].map(j => p[j] + d[j] * sink), d, () => seedOf[kind](m, k), m.r() * TAU); i++
  }
})
const ringPath = (r, y, n = 16) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * r])
const bread = (m, fn, stuff = 'bread') => { let b; m.item('bread', stuff, () => { b = fn() }); return b }
/** Slanted cuts in a row, as on a baguette. */
const row = (n, len, reach, w, d, o = {}) => Array.from({ length: n }, (_, i) => { const x = ((i + .5) / n - .5) * len, l = len / n * (o.long ?? .62); return slash([[x - l, 0, reach], [x, 0, 0], [x + l, 0, -reach]], w, d, o) })

export default D => {
  const dish = (place => (id, de, en, from, build, more) => menu(D, place)(id, de, en, 'bread', from, build, more)), eu = dish('europe'), or = dish('orient'), am = dish('americas'), as = dish('asia')

  // ---- Lye breads ---------------------------------------------------------------
  eu('pretzel', 'Laugenbrezel', 'Lye pretzel', 1477, m => {
    const r = .066, path = [[.6, .83], [.3, .36], [-.02, .02], [-.42, -.42], [-.98, -.38], [-1.02, .36], [-.5, .84], [0, .96], [.5, .84], [1.02, .36], [.98, -.38], [.42, -.42], [.02, .02], [-.3, .36], [-.6, .83]].map(([x, z], i) => [x * r, [.0225, .014, .0065][i] ?? [.0165, .017, .0225][i - 12] ?? .0115, z * r])
    const b = bread(m, () => strand(m, path, v => r * (.075 + .135 * Math.exp(-(((v - .5) / .2) ** 2))), { ...lye, thin: v => .42 * smooth(.26, .46, Math.abs(v - .5)), seg: 26, rows: 170, depth: .003, split: (v, a) => smooth(.16, .1, Math.abs(v - .5)) * smooth(.62, .4, Math.abs(a - 1.75 - .1 * Math.sin(v * 70))) }), 'flatbread')
    top(m, b, 46, 'salt', { ends: .16 })
  }, { size: .08 })
  eu('lyestick', 'Laugenstange', 'Lye stick', 1900, m => {
    const b = bread(m, () => loaf(m, { len: .2, wid: .052, h: .04, plan: 3, foot: .42, ...lye, cuts: row(3, .15, .009, .0062, .005, { long: .5 }), nu: 120, nv: 150 }))
    top(m, b, 60, 'salt', { from: .25, to: .75, ends: .12 })
  }, { size: .11 })
  eu('lyebaguette', 'Laugenbaguette', 'Lye baguette', 1985, (m, { left }) => {
    const b = bread(m, () => loaf(m, { len: .34, wid: .066, h: .05, plan: 2.8, foot: .4, left, ...lye, cuts: row(5, .28, .012, .0085, .007), nu: 120, nv: 210 }))
    top(m, b, 90, 'salt', { from: .22, to: .78, ends: .08 })
  }, { size: .19 })
  eu('lyeroll', 'Laugenbrötchen', 'Lye roll', 1900, (m, { left }) => {
    const b = bread(m, () => loaf(m, { len: .092, wid: .088, h: .046, plan: 2, foot: .42, base: 2.5, left, nu: 130, nv: 116, ...lye, cuts: [slash([[-.03, 0, 0], [0, 0, 0], [.03, 0, 0]], .0085, .007), slash([[0, 0, -.03], [0, 0, 0], [0, 0, .03]], .0085, .007)] }))
    top(m, b, 34, 'salt', { from: .2, to: .8 })
  }, { size: .06 })
  eu('lyeknot', 'Laugenknoten', 'Lye knot', 1950, m => {
    const b = bread(m, () => strand(m, [[-.052, .012, .018], [-.028, .013, -.022], [.012, .014, -.032], [.038, .016, -.006], [.016, .022, .026], [-.018, .028, .014], [-.016, .029, -.012], [.012, .025, -.01], [.03, .014, .022], [.052, .011, .034]], v => .0165 * (.74 + .4 * Math.sin(Math.PI * v)), { ...lye, seg: 24, rows: 130, lay: true }))
    top(m, b, 50, 'salt', {})
  }, { size: .07 })

  // ---- Rolls --------------------------------------------------------------------
  const five = (r, o) => Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU; return slash([[0, 0, 0], [Math.cos(a) * r * .42, 0, Math.sin(a) * r * .42], [Math.cos(a + .55) * r * .95, 0, Math.sin(a + .55) * r * .95]], .0048, .0065, { pale: 0, even: true, lip: .0034, ...o }) })
  const kaiser = (m, left = 1) => bread(m, () => loaf(m, { len: .1, wid: .1, h: .045, plan: 2, foot: .42, base: 2.5, warp: .025, left, ...wheat, cuts: five(.048), nu: 176, nv: 150 }))
  eu('kaiserroll', 'Kaiserbrötchen', 'Kaiser roll', 1750, (m, { left }) => { kaiser(m, left) }, { size: .065 })
  eu('poppyroll', 'Mohnbrötchen', 'Poppy seed roll', 1750, (m, { left }) => { top(m, kaiser(m, left), 1100, 'poppy', { from: .1, to: .9, ends: .04 }) }, { size: .065 })
  const oval = (m, o) => bread(m, () => loaf(m, { len: .108, wid: .076, h: .046, plan: 2.1, foot: .42, base: 2.5, nu: 110, ...wheat, ...o }))
  eu('cutroll', 'Schnittbrötchen', 'Split roll', 1800, (m, { left }) => { oval(m, { left, cuts: [slash([[-.045, 0, .002], [0, 0, -.002], [.045, 0, .002]], .0135, .009, { lip: .003 })] }) }, { size: .068 })
  eu('doubleroll', 'Doppelbrötchen', 'Double roll', 1800, m => { oval(m, { len: .13, wid: .078, waist: .34, plan: 2.4, cuts: [slash([[0, 0, -.036], [0, 0, 0], [0, 0, .036]], .0045, .009, { pale: .5, even: true })] }) }, { size: .08 })
  eu('sesameroll', 'Sesambrötchen', 'Sesame roll', 1900, (m, { left }) => { top(m, oval(m, { len: .1, wid: .096, h: .046, left }), 560, 'sesame', { from: .1, to: .9, ends: .03 }) }, { size: .065 })
  eu('pumpkinroll', 'Kürbiskernbrötchen', 'Pumpkin seed roll', 1985, (m, { left }) => { top(m, oval(m, { len: .108, wid: .088, h: .046, left, cut: grey, ...rustic, tint: 0xc48c4e }), 130, 'pumpkin', { from: .08, to: .92, ends: .03, sink: .0004 }) }, { size: .068 })
  eu('ryeroll', 'Roggenbrötchen', 'Rye roll', 1700, (m, { left }) => { oval(m, { len: .092, wid: .088, h: .046, left, cut: brown, ...rye, tint: 0xa87440, flour: .85, cracks: 1.5, warp: .09, nu: 100, nv: 100 }) }, { size: .062 })
  eu('milkroll', 'Milchbrötchen', 'Milk roll', 1880, (m, { left }) => { oval(m, { len: .124, wid: .064, h: .046, plan: 2.4, warp: .03, left, cut: yellow, ...washed, tint: 0xd48c38, cuts: Array.from({ length: 5 }, (_, i) => slash([[-.036 + i * .018, 0, -.013], [-.03 + i * .018, 0, 0], [-.036 + i * .018, 0, .013]], .0042, .0055, { pale: .55, lip: .004 })) }) }, { size: .075 })
  eu('hornroll', 'Hörnchen', 'Crescent roll', 1700, m => { bread(m, () => strand(m, [[-.062, .011, .034], [-.046, .014, .004], [-.02, .018, -.014], [0, .019, -.018], [.02, .018, -.014], [.046, .014, .004], [.062, .011, .034]], (v, a) => { const k = Math.abs(v * 2 - 1), q = (k * 3.6 + .1 * Math.cos(a)) % 1; return .0225 * (1 - .68 * k ** 1.25) * (1.09 - .15 * smooth(.7, 1, q) - .05 * q) }, { ...washed, tint: 0xdc9c48, seg: 30, rows: 130 })) }, { size: .075 })

  // ---- Loaves -------------------------------------------------------------------
  eu('ryemix', 'Roggenmischbrot', 'Mixed rye loaf', 1700, (m, { left }) => { bread(m, () => loaf(m, { len: .29, wid: .135, h: .088, plan: 2.3, left, cut: brown, ...rye, flour: .35, cuts: row(4, .2, .038, .0065, .005, { long: .12 }), nu: 90, nv: 120 })) }, { size: .16 })
  eu('tinloaf', 'Kastenbrot', 'Tin loaf', 1850, (m, { left }) => { bread(m, () => loaf(m, { len: .25, wid: .108, h: .105, plan: 7, dome: 2.5, base: 12, foot: .64, rise: .5, warp: .02, left, cut: grey, ...rustic, pan: .6, panTint: 0xb87c42, cuts: [slash([[-.105, 0, 0], [0, 0, .003], [.105, 0, 0]], .012, .009, { lip: .003 })], nu: 96, nv: 104 })) }, { size: .14 })
  eu('seedloaf', 'Körnerbrot', 'Seeded loaf', 1975, (m, { left }) => {
    const b = bread(m, () => loaf(m, { len: .24, wid: .11, h: .098, plan: 6, dome: 2.4, base: 10, foot: .6, rise: .5, warp: .03, left, cut: { skin: 'ryecrumb', tint: (u, v, p) => blend(0xa88455, noise(p[2] * 300, p[1] * 300, 9) > .32 ? 0x6e7a3a : 0xe0cc9c, smooth(.24, .4, Math.abs(noise(p[1] * 260, p[2] * 260, 2)))) }, ...rye, tint: 0xa06c3c })), o = { from: .06, to: .94, ends: .03, sink: .0004 }
    top(m, b, 150, 'pumpkin', o); top(m, b, 330, 'sunflower', o); top(m, b, 420, 'linseed', o)
  }, { size: .14 })
  eu('pumpernickel', 'Pumpernickel', 'Pumpernickel', 1570, (m, { left }) => {
    const kernel = (u, v, p) => { const q = noise(p[2] * 210, p[1] * 210 + p[0] * 210, 4); return blend(blend(0x5c3a20, 0x3e2413, clamp(.5 + noise(p[2] * 50, p[1] * 50 + p[0] * 50, 1))), 0x9a7040, smooth(.2, .42, q) * .8) }, cut = { skin: 'ryecrumb', tint: kernel }
    m.at([0, 0, -.022], () => bread(m, () => loaf(m, { len: .17, wid: .085, h: .078, plan: 14, dome: 11, base: 13, foot: .5, rise: .2, warp: .008, left: Math.min(left, .9), cut, skin: 'darkcrust', tint: 0x64401f, dark: 0x3c2412, open: 0x5a3a20, nv: 70 })))
    for (let i = 0; i < 2; i++) m.piece('slice', 'bread', () => m.at([.012 - i * .012, .0002 + i * .0088, .068 + i * .006], { ry: .1 + i * .16 }, () => m.puck({ outline: t => { const c = Math.cos(t * TAU), q = Math.sin(t * TAU), k = reach(c, q, 12); return [c * k * .042, q * k * .038] }, h: .0082, bevel: .12, seg: 160, inner: 26, top: { ...cut, heat: .1 }, side: { ...cut, heat: .3 }, bottom: { ...cut, heat: .1, tint: 0x38200f } })))
  }, { size: .12 })
  eu('sourdough', 'Sauerteigbrot mit Einschnitt', 'Scored sourdough', 1700, (m, { left }) => {
    const leaves = Array.from({ length: 8 }, (_, i) => { const e = i & 1 ? 1 : -1, x = -.062 + (i >> 1) * .036; return slash([[x, 0, -.028 + e * .012], [x + .012, 0, -.028 + e * .021], [x + .027, 0, -.028 + e * .026]].map(q => [q[0], 0, q[2] - .008]), .0034, .0024, { pale: .9 }) })
    bread(m, () => loaf(m, { len: .25, wid: .165, h: .098, plan: 2.2, left, cut: white, ...rustic, tint: 0xb06f34, dark: 0x6c3614, flour: .62, cuts: [slash([[-.1, 0, .016], [0, 0, .034], [.1, 0, .016]], .0175, .011, { lip: .0085 }), ...leaves], nu: 130, nv: 130 }))
  }, { size: .15 })
  eu('woodfired', 'Holzofenbrot', 'Wood-fired loaf', 1300, (m, { left }) => { bread(m, () => loaf(m, { len: .29, wid: .27, h: .105, plan: 2, dome: 1.9, left, cut: brown, ...rye, tint: 0x85532c, dark: 0x40230f, bake: .1, open: 0xc09868, flour: .6, cracks: 1.7, warp: .07, nu: 140, nv: 130 })) }, { size: .17 })
  eu('toastloaf', 'Toastbrot', 'Sandwich loaf', 1930, (m, { left }) => { bread(m, () => loaf(m, { len: .25, wid: .1, h: .1, plan: 12, dome: 9, base: 12, foot: .5, rise: .3, warp: .012, left, cut: white, ...wheat, tint: 0xcc9048, dark: 0xa8662a, nu: 88, nv: 76 })) }, { size: .14 })
  eu('wreathloaf', 'Kranzbrot', 'Wreath loaf', 1800, m => { bread(m, () => braid(m, { ring: .095, turns: 6, w: .02, h: .009, r: .021, ...rustic, tint: 0xbc8040, flour: .4 })) }, { size: .15 })
  or('pide', 'Fladenbrot', 'Ramadan pide', 1500, m => {
    const dents = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = (i + j) * .0145, z = (i - j) * .0145; if (Math.hypot(x, z) < .092) dents.push([x, z, .0072, .0085]) }
    const b = bread(m, () => loaf(m, { len: .27, wid: .255, h: .03, plan: 2, dome: 3.4, foot: .5, warp: .02, dents, ...wheat, tint: 0xd8a050, dark: 0xa35c1e, nu: 130, nv: 120 }), 'flatbread')
    top(m, b, 420, 'sesame', { from: .04, to: .96 }); top(m, b, 260, 'nigella', { from: .04, to: .96 })
  }, { size: .16 })
  eu('crispbread', 'Knäckebrot', 'Crispbread rounds', 500, m => {
    for (let i = 0; i < 3; i++) m.piece('bread', 'rusk', () => m.at([i * .004, .0002 + i * .0085, i * -.003], { ry: i * 1.1, rz: i === 2 ? .025 : 0 }, () => { const s = m.r() * 90
      m.sheet({ nu: 256, nv: 48, flip: true, skin: 'crumb', heat: .55, tint: (u, v, q) => { const n = noise(q[0] * 34 + s, q[2] * 34, 1); return blend(blend(0xc89a62, 0x93602e, clamp(.35 + n)), 0x6e4220, (q[4] ?? 0) * .55) }, f: (u, v) => { const a = u * TAU, T = (.25 - v) * TAU, C = Math.cos(T), S = Math.sin(T), g = reach(C, S, 8), c = C * g, y = S * g, R = mix(.017, .112, .5 + .5 * c) * (1 + .012 * noise(Math.cos(a) * 3 + s, Math.sin(a) * 3, 1) * (c > 0 ? 1 : 0)), x = Math.cos(a) * R, z = Math.sin(a) * R, d = Math.max(0, Math.sin(a * 64) * Math.sin(R * 400)) ** 1.5; return [x, .0042 + y * .0032 - Math.sign(y) * .0016 * d + .0012 * noise(x * 26 + s, z * 26, 3), z, undefined, d] } }) }))
  }, { size: .13 })

  // ---- France and Italy -------------------------------------------------------------
  const stick = (m, o) => bread(m, () => loaf(m, { plan: 2.6, foot: .4, rise: .7, warp: .035, ...wheat, tint: 0xc88842, dark: 0x8a4a1a, nu: 116, nv: 270, ...o }))
  eu('baguetteloaf', 'Baguette, einzeln', 'Baguette loaf', 1920, (m, { left }) => { stick(m, { len: .58, wid: .07, h: .056, left, cuts: row(6, .5, .013, .0098, .008, { lip: .0034, long: .66 }) }) }, { size: .3 })
  eu('ficelle', 'Ficelle', 'Ficelle', 1920, (m, { left }) => { stick(m, { len: .5, wid: .04, h: .034, left, cuts: row(6, .43, .007, .0055, .005, { lip: .002, long: .66 }) }) }, { size: .26 })
  eu('epi', 'Pain d’épi, Ährenbrot', 'Pain d’épi', 1920, m => {
    for (let i = 0; i < 9; i++) { const e = i & 1 ? 1 : -1, x = -.205 + i * .051, last = i === 8; m.at([x, 0, last ? 0 : e * .014], { ry: last ? 0 : -e * .5, rz: .05 }, () => bread(m, () => loaf(m, { len: .096, wid: .048, h: .038, plan: 1.55, foot: .4, pinch: X => 1.2 - .3 * X, warp: .05, ...wheat, tint: 0xc88842, dark: 0x8a4a1a, bake: .05, cuts: [slash([[-.03, 0, 0], [0, 0, 0], [.036, 0, 0]], .0065, .005, { lip: .002, pale: .8 })], nu: 64, nv: 70 }))) }
  }, { size: .26 })
  eu('fougasse', 'Fougasse', 'Fougasse', 1600, m => {
    const o = { ...wheat, tint: 0xcf9a50, flour: .32, squash: .8, seg: 22 }, r = .0155
    bread(m, () => { const all = [strand(m, [[-.125, .011, 0], [-.1, .011, .05], [-.03, .011, .078], [.05, .011, .058], [.13, .011, 0], [.05, .011, -.058], [-.03, .011, -.078], [-.1, .011, -.05]], r * 1.08, { ...o, closed: true, rows: 130 }), strand(m, [[-.12, .012, 0], [0, .013, .002], [.125, .012, 0]], r * 1.05, o)]
      for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const x = -.075 + i * .056; all.push(strand(m, [[x, .012, 0], [x + .02, .0125, e * .032], [x + .034, .011, e * [.078, .074, .056][i]]], r * .8, { ...o, rows: 30 })) } return all }, 'flatbread')
  }, { size: .15 })
  eu('brioche', 'Brioche à tête', 'Brioche à tête', 1600, m => {
    bread(m, () => {
      const o = { ...washed, tint: 0xd68a34, dark: 0xa8601e }, s = m.r() * 90
      m.sheet({ nu: 168, nv: 40, flip: true, skin: 'glazed', heat: .6, tint: (u, v, q) => blend(crustTint(o, s)(u, v, q), 0xe8b860, .5 * smooth(.03, .012, q[1])), f: (u, v) => { const a = u * TAU, t = v < .55 ? v / .55 : 1, k = v < .55 ? 0 : (v - .55) / .45, y = v < .55 ? .046 * Math.max(0, (t - .14) / .86) : .046 + .02 * Math.sin(k * Math.PI / 2), R = v < .16 * .55 ? .031 * t / .14 * .98 : v < .55 ? mix(.031, .052, (t - .14) / .86) : .0535 * Math.cos(k * Math.PI / 2) ** .8, flute = 1 + .035 * Math.cos(a * 14) * smooth(0, .1, v) * (1 - k) ** .7; return [Math.cos(a) * R * flute, Math.max(0, y), Math.sin(a) * R * flute, undefined, 0, 0, .8] } })
      m.at([.002, .074, 0], () => m.ball([.0275, .0245, .0275], { skin: 'glazed', tint: (u, v, q) => blend(0xc87628, 0x92501a, clamp(.35 + 12 * q[1] + noise(q[0] * 60, q[2] * 60, 1) * .5)), warp: .04, seg: 34, heat: .8 }))
    }, 'cake')
  }, { size: .07 })
  eu('ciabatta', 'Ciabatta', 'Ciabatta', 1982, (m, { left }) => { bread(m, () => loaf(m, { len: .26, wid: .115, h: .044, plan: 3.6, dome: 3, foot: .46, warp: .13, wrinkle: .0032, left, cut: white, ...wheat, tint: 0xd8aa68, dark: 0xa8703a, flour: .95, nu: 90, nv: 110 })) }, { size: .15 })
  eu('focaccia', 'Focaccia', 'Focaccia', -200, m => {
    const dents = Array.from({ length: 40 }, (_, i) => [(i % 8 - 3.5) * .032 + m.r.range(-.007, .007), (Math.floor(i / 8) - 2) * .034 + m.r.range(-.007, .007), m.r.range(.0065, .009), .0145])
    const b = bread(m, () => loaf(m, { len: .28, wid: .19, h: .032, plan: 6, dome: 6, base: 9, foot: .5, rise: .4, warp: .03, wrinkle: .0018, dents, skin: 'glazed', tint: 0xe0ae58, dark: 0xb87428, open: 0xf4dca0, nu: 150, nv: 130 }), 'flatbread')
    top(m, b, 60, 'rosemary', { from: .1, to: .9, sink: .0008 }); top(m, b, 130, 'salt', { from: .1, to: .9 })
  }, { size: .16 })
  eu('grissini', 'Grissini', 'Grissini', 1679, m => { for (let i = 0; i < 11; i++) { const lay = i < 6 ? 0 : i < 10 ? 1 : 2, n = [6, 4, 1][lay], j = i - [0, 6, 10][lay], z = (j - (n - 1) / 2) * .0115, w = () => m.r.range(-.0025, .0025); m.piece('bread', 'rusk', () => m.at([m.r.range(-.008, .008), .0052 + lay * .0088, z], { ry: m.r.range(-.05, .05) }, () => strand(m, [-.13, -.07, 0, .07, .13].map((x, k) => [x, w() * .2, w()]), (v, a) => .0052 * (1 + .1 * noise(v * 34, i, 1)), { ...wheat, tint: 0xd8a458, dark: 0xb07030, seg: 12, rows: 46, lay: false }))) } }, { size: .15 })

  // ---- Feasts and far places ----------------------------------------------------------
  eu('hefezopf', 'Hefezopf', 'Plaited yeast loaf', 1400, m => { const b = bread(m, () => braid(m, { len: .32, turns: 3, w: .034, h: .014, r: .0275, ...washed, tint: 0xd48c38 }), 'cake'); top(m, b, 44, 'pearl', { from: .2, to: .8, ends: .08 }); top(m, b, 16, 'almond', { from: .25, to: .75, ends: .1, sink: .0006 }) }, { size: .18 })
  or('challah', 'Challa', 'Challah', 1400, m => { const o = { ...washed, tint: 0xbc6e26, dark: 0x844414 }, b = bread(m, () => [...braid(m, { len: .3, turns: 3, w: .038, h: .013, r: .031, ...o }), ...braid(m, { len: .23, turns: 3, w: .017, h: .007, r: .0145, y: .062, lay: false, ...o })]); top(m, b, 150, 'poppy', { from: .2, to: .8, ends: .06, k: 1.15 }) }, { size: .17 })
  eu('easterpinza', 'Osterpinze', 'Easter pinza', 1700, (m, { left }) => { bread(m, () => loaf(m, { len: .17, wid: .165, h: .085, plan: 2, warp: .03, left, cut: yellow, ...washed, tint: 0xc07026, cuts: [0, 1, 2].map(i => { const a = i / 3 * TAU + .5; return slash([[0, 0, 0], [Math.cos(a) * .034, 0, Math.sin(a) * .034], [Math.cos(a) * .072, 0, Math.sin(a) * .072]], .0135, .014, { even: true, lip: .003 }) }), nu: 170, nv: 150 }), 'cake') }, { size: .1 })
  eu('panettone', 'Panettone', 'Panettone', 1500, m => {
    m.item('case', 'ware', () => m.lathe([[0, .0005], [.07, .0005], [.071, .002], [.074, .085], [.0732, .085], [.07, .004]], { hard: true, skin: 'paper', tint: (u, v) => Math.abs(Math.sin(u * TAU * 24)) > .93 ? 0x8a5c2e : 0xa87642, seg: 96 }))
    bread(m, () => { const s = m.r() * 90; m.sheet({ nu: 110, nv: 46, flip: true, skin: 'glazed', heat: .7, tint: (u, v, q) => blend(crustTint({ ...washed, tint: 0xb87030, dark: 0x7e4216 }, s)(u, v, q), 0x2c1610, smooth(.42, .5, noise(q[0] * 105 + s, q[2] * 105, q[1] * 105)) * .85), f: (u, v) => { const a = u * TAU, k = v * Math.PI / 2, R = v < .25 ? mix(.0725, .083, smooth(0, .25, v)) : .083 * Math.cos((v - .25) / .75 * Math.PI / 2) ** .72, x = Math.cos(a) * R, z = Math.sin(a) * R, c = cutAt([slash([[-.062, 0, 0], [0, 0, 0], [.062, 0, 0]], .008, .008, { lip: .003 }), slash([[0, 0, -.062], [0, 0, 0], [0, 0, .062]], .008, .008, { lip: .003 })], x, z), on = smooth(.3, .5, v), n = 1 + .035 * noise(x * 22 + s, z * 22, 2); return [x * n, .08 + (v < .25 ? .014 * v / .25 : .014 + .054 * Math.sin((v - .25) / .75 * Math.PI / 2)) * n + c[1] * on, z * n, undefined, c[0] * on * .8, c[2] * on, .9] } }) }, 'cake')
    m.item('raisins', 'dried', () => { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .022 + .044 * m.r(); m.at([Math.cos(a) * r, .092 + .054 * Math.sqrt(Math.max(0, 1 - (r / .083) ** 2)), Math.sin(a) * r], () => m.ball([.0042, .0026, .0034], { skin: 'berry', tint: 0x2a1410, warp: .3, seg: 9 })) } })
  }, { size: .1 })
  eu('hotcrossbun', 'Hot Cross Bun', 'Hot cross bun', 1361, m => {
    const b = bread(m, () => loaf(m, { len: .082, wid: .08, h: .044, plan: 2.1, foot: .42, base: 2.6, warp: .03, ...washed, tint: 0xbc6e2a, dark: 0x864818 }), 'cake')
    m.item('cross', 'sweet', () => { for (const e of [0, 1]) m.sheet({
      nu: 12, nv: 44, wrap: false, flip: !e, skin: 'icing', tint: (u, v) => blend(0xe8cf9c, 0xf6ead0, smooth(0, .4, 1 - Math.abs(u * 2 - 1)) * smooth(0, .06, v) * smooth(1, .94, v)),
      f: (u, v) => {
        // The paste follows the crust and thins out into it at its sides and ends.
        const w = u * 2 - 1, k = mix(.05, .95, v), end = smooth(0, .07, v) * smooth(1, .93, v), W = w * .005 * mix(.55, 1, end)
        const q = (d, s) => e ? b.at(.5 + W / .13 + s * .004, k * Math.PI + d) : b.at(k + d, Math.PI / 2 + W / (.04 * Math.sin(k * Math.PI)) + s * .02)
        const p = q(0, 0).slice(0, 3), a = sub(q(.004, 0).slice(0, 3), p), c = sub(q(0, 1).slice(0, 3), p), n0 = unit(cross(a, c)), n = n0[1] < 0 ? n0.map(x => -x) : n0, h = .0019 * (1 - w * w) ** 1.2 * end - .0002
        return p.map((x, i) => x + n[i] * h)
      } }) })
    m.item('raisins', 'dried', () => { for (let i = 0; i < 9; i++) { const p = b.at(m.r.range(.2, .8), m.r.range(.2, .8) * Math.PI); m.at([p[0] * .97, p[1] - .0012, p[2] * .97], () => m.ball([.0034, .0018, .0028], { skin: 'berry', tint: 0x26120e, warp: .3, seg: 8 })) } })
  }, { size: .06 })
  eu('sodabread', 'Irisches Sodabrot', 'Irish soda bread', 1836, (m, { left }) => { bread(m, () => loaf(m, { len: .19, wid: .185, h: .078, plan: 2, dome: 2.4, left, cut: grey, ...rustic, tint: 0xc08c50, dark: 0x8a5628, flour: .7, cracks: 1.2, warp: .07, cuts: [slash([[-.08, 0, 0], [0, 0, 0], [.08, 0, 0]], .0105, .017, { even: true, lip: .003, pale: .9 }), slash([[0, 0, -.08], [0, 0, 0], [0, 0, .08]], .0105, .017, { even: true, lip: .003, pale: .9 })], nu: 120, nv: 110 })) }, { size: .12 })
  eu('bagel', 'Bagel', 'Bagel', 1610, m => { const b = bread(m, () => strand(m, ringPath(.033, .0185), (v) => .0205 * (1 + .04 * Math.sin(v * TAU * 2)), { ...washed, tint: 0xc07a30, dark: 0x8a4a16, closed: true, squash: .92, seg: 30, rows: 72 })); top(m, b, 420, 'poppy', { from: .12, to: .88, ends: 0 }) }, { size: .06 })
  or('simit', 'Simit', 'Simit', 1525, m => {
    const b = bread(m, () => [0, 1].map(k => strand(m, Array.from({ length: 60 }, (_, i) => { const T = i / 60 * TAU, a = T * 7 + k * Math.PI, R = .062 + .0068 * Math.cos(a); return [Math.cos(T) * R, .0135 + .0062 * Math.sin(a), Math.sin(T) * R] }), .0098, { ...wheat, tint: 0xbc7230, dark: 0x864418, closed: true, seg: 16, rows: 170 })))
    top(m, b, 620, 'sesame', { from: 0, to: 1, ends: 0 })
  }, { size: .085 })
  or('barbari', 'Barbari', 'Barbari bread', 1750, m => {
    const b = bread(m, () => loaf(m, { len: .46, wid: .15, h: .03, plan: 3, dome: 4, foot: .5, warp: .04, ...wheat, tint: 0xdaa254, dark: 0xa8621e, cuts: [-2, -1, 0, 1, 2].map(i => slash([[-.205, 0, i * .0245], [0, 0, i * .025], [.205, 0, i * .0245]], .0062, .0085, { pale: 0, even: true })), nu: 120, nv: 130 }), 'flatbread')
    top(m, b, 420, 'sesame', { from: .04, to: .96 }); top(m, b, 160, 'nigella', { from: .04, to: .96 })
  }, { size: .24 })
  or('lavash', 'Lavasch', 'Lavash', -500, m => { for (let i = 0; i < 3; i++) m.piece('bread', 'flatbread', () => m.at([.004 * i, .0004 + i * .0075, -.004 * i], { ry: i * .13 - .1 }, () => { const s = m.r() * 90
    m.sheet({ nu: 74, nv: 110, wrap: false, skin: 'crumb', heat: .45, tint: (u, v, q) => blend(0xeed8a8, 0x7c4520, smooth(.16, .52, noise(q[0] * 62 + s, q[2] * 62, v > .5 ? 1 : 9)) * .85), f: (u, v) => { const e = u * 2 - 1, k = v * 2 - 1, fold = Math.abs(k) < .06, t = k / .06, up = fold ? .5 + .5 * Math.sin(t * Math.PI / 2) : k > 0 ? 1 : 0, z = fold ? -.082 - .004 * Math.cos(t * Math.PI / 2) : -.082 + (Math.abs(k) - .06) * .18, x = e * .15 * (1 + .03 * noise(z * 20 + s, k > 0 ? 1 : 4, 2)), b = Math.max(0, noise(x * 36 + s, z * 36, 3)); return [x, .0008 + up * .0042 + .0045 * b * (.4 + up) + .003 * up * Math.abs(e) ** 3, z + .006 * noise(x * 14 + s, k > 0 ? 2 : 7, 1)] } }) })) }, { size: .17 })
  or('shotis', 'Schotis Puri', 'Shotis puri', -300, m => { bread(m, () => loaf(m, { len: .4, wid: .12, h: .034, plan: 2, foot: .5, dome: 2.8, tips: .024, warp: .05, pinch: X => 1 - .5 * Math.abs(X) ** 2.2, ...wheat, tint: 0xdcac66, dark: 0x9a5520, flour: .22, wrinkle: .0016, cuts: [slash([[-.03, 0, 0], [0, 0, .002], [.03, 0, 0]], .0085, .012, { pale: .6 })], nu: 90, nv: 120 }), 'flatbread') }, { size: .2 })
  am('bolillo', 'Bolillo', 'Bolillo', 1865, (m, { left }) => { bread(m, () => loaf(m, { len: .15, wid: .07, h: .052, plan: 2, foot: .4, left, pinch: X => 1 - .42 * smooth(.55, .85, Math.abs(X)) + .5 * smooth(.88, 1, Math.abs(X)), ...wheat, cuts: [slash([[-.045, 0, .004], [0, 0, -.003], [.045, 0, .004]], .0125, .009, { lip: .005 })], nv: 104 })) }, { size: .085 })
  am('concha', 'Concha', 'Concha', 1850, m => {
    const arcs = Array.from({ length: 7 }, (_, i) => { const k = (i - 3) / 3; return slash([[-.046, 0, k * .006], [-.004, 0, k * .043], [.05, 0, k * .034]], .0021, .003, { pale: 1, even: true }) })
    bread(m, () => loaf(m, { len: .104, wid: .1, h: .05, plan: 2, foot: .4, warp: .025, skin: 'sugar', tint: 0xeda3a6, dark: 0xe28a92, open: 0xc88640, pan: 1, panTint: 0xc88640, cuts: arcs, nu: 150, nv: 130 }), 'cake')
  }, { size: .065 })
  as('shokupan', 'Shokupan', 'Shokupan', 1888, (m, { left }) => { bread(m, () => loaf(m, { len: .25, wid: .115, h: .13, plan: 8, dome: 2.6, base: 12, foot: .66, rise: .4, mounds: 3, warp: .012, left, cut: { skin: 'crumb', tint: 0xfbf2dc }, ...washed, tint: 0xcc8234, dark: 0x9a5a1c, pan: .8, panTint: 0xe0b468, nu: 100, nv: 130 })) }, { size: .15 })
  as('melonpan', 'Melonpan', 'Melonpan', 1930, m => {
    const grid = [-2, -1, 0, 1, 2].flatMap(i => [[1, 1], [1, -1]].map(([a, b]) => { const o = i * .0165, L = .05, p = (t) => [(t * a + o * b) * .707, 0, (t * b - o * a) * .707]; return slash([p(-L), p(0), p(L)], .0021, .0034, { pale: 0, even: true }) }))
    const b = bread(m, () => loaf(m, { len: .1, wid: .098, h: .052, plan: 2, foot: .36, warp: .02, skin: 'sugar', tint: 0xf2cd86, dark: 0xe0a456, open: 0xf4dc9c, cuts: grid, nu: 130, nv: 120 }), 'cake')
    top(m, b, 260, 'salt', { k: .6, from: .08, to: .92 })
  }, { size: .065 })
}
