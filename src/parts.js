import { TAU, blend, clamp, mix, noise, shade, smooth } from './math.js'

// Ingredients. Every function draws one thing standing on y = 0.
// `left` below 1 cuts something open and shows what is inside.
const sgn = (x, e) => Math.sign(x) * Math.abs(x) ** e

/** Cut bread: heat and colour run from the middle, e = 0, out to the crust, e = 1. */
export const crumb = (tint, at, rim = 0xa9743c) => ({
  heat: (u, v) => .04 + .5 * smooth(.62, 1, at(u, v)),
  tint: (u, v, p) => { const e = at(u, v); return blend(typeof tint === 'function' ? tint(u, v, p) : tint, rim, .3 * smooth(.5, .94, e) + .85 * smooth(.93, .985, e)) }
})
const baked = (o, at, rim) => /crumb/.test(o.skin ?? 'crumb') && o.heat === undefined ? crumb(o.tint ?? 0xe9d3a4, at, rim) : {}

/** Long bodies with an optional cut at the +X end: loaves, roasts, sausages, Stollen. */
export function long(m, { len = .28, wid = .13, h = .09, left = 1, end = .55, flat = .3, skin = 'crust', tint = 0xb06c2c, cut = {}, warp = .05, score = 0, scores = 5, slant = .5, seg = 40, rim, heat } = {}) {
  const s = m.r() * 90, L = len / 2
  const P = (t, a) => {
    const x = mix(-1, 1, t), e = Math.sqrt(clamp(1 - Math.abs(x) ** (2 / Math.max(.2, end) + 1))), c = Math.cos(a), q = Math.sin(a)
    const k = 1 + warp * noise(x * 2.2 + s, c * 1.4, q * 1.4)
    let y = q * h * .5 * e * k + h * .5 * (1 - flat)
    if (y < 0) y *= .06
    const z = c * wid / 2 * e * k * (q < 0 ? 1 - .12 * q * q : 1)
    if (score && q > 0) { const d = Math.abs(((x * scores * .5 + c * slant + 50) % 1) - .5); y += score * (smooth(.13, .3, d) - .8) * q * e }
    return [x * L, y, z]
  }
  const stop = clamp(left, .08, 1), open = stop < .995
  m.sheet({ nu: seg, nv: Math.round(44 * stop) + 6, skin, tint, flip: true, heat: heat ?? ((u, v, p) => clamp(p[1] / h * 1.1)), f: (u, v) => P(open ? v * stop : v, u * TAU) })
  if (open) {
    const face = P(stop, 0)[0], cy = h * .5 * (1 - flat)
    cut = { ...cut, ...baked(cut, (u, v) => 1 - v, typeof rim === 'number' ? rim : typeof tint === 'number' ? tint : undefined) }
    m.sheet({ nu: 56, nv: 20, skin: 'crumb', heat: .1, flip: true, ...cut, f: (u, v) => { const p = P(stop, u * TAU), k = 1 - v; return [face + .0012 * (1 - k * k), mix(cy, p[1], k), p[2] * k] },
      tint: (u, v, p) => { const c = cut.tint ?? 0xe9d3a4, t = typeof c === 'function' ? c(u, v, p) : c; return v < .09 && rim !== false ? blend(rim ?? tint, t, v / .09 * .6) : t } })
  }
  return { face: stop * len - L, h }
}
/** Slice cut from `long`, lying flat. Lean it with m.at. */
export function slice(m, { wid = .12, h = .085, thick = .01, face = { skin: 'crumb', tint: 0xe9d3a4 }, rim = { skin: 'crust', tint: 0x9d5d24 }, flat = .3, wave = 0 } = {}) {
  const O = t => { const a = t * TAU, q = Math.sin(a), c = Math.cos(a); let y = q * h / 2; const floor = -h / 2 * (1 - flat); if (y < floor) y = floor + (y - floor) * .1; return [c * wid / 2 * (1 + .03 * noise(c + thick * 99, q, 2)), y] }
  const top = { heat: .1, ...face, ...baked(face, (u, v) => v, typeof rim.tint === 'number' ? rim.tint : undefined) }
  m.puck({ outline: O, h: thick, bevel: .18, top, side: { heat: .6, ...rim }, bottom: { ...top, ...baked(face, (u, v) => 1 - v, typeof rim.tint === 'number' ? rim.tint : undefined) }, rough: .0006, bend: wave, seg: 60, inner: 16 })
}
export const bun = (m, { r = .042, h = .042, tint = 0xc98740, skin = 'crust', cut = true, dust } = {}) => {
  m.at([0, h * .42, 0], () => m.ball([r * 1.12, h * .6, r * .88], { skin, warp: .05, foot: .32, seg: 34, heat: (u, v, p) => clamp(.5 + p[1] / h), tint: (u, v, p) => cut && Math.abs(p[2]) < r * .13 && p[1] > 0 ? blend(tint, 0xf0d6a0, .75 * (1 - Math.abs(p[2]) / (r * .13))) : tint,
    shape: q => { if (cut && q[1] > 0) q[1] -= .0055 * Math.exp(-((q[2] / (r * .13)) ** 2)) * (1 - (q[0] / (r * 1.2)) ** 2); return q } }))
}
export function pretzel(m, { r = .062, tint = 0x8c4716 } = {}) {
  const P = [[.32, .55], [.05, .12], [-.42, -.3], [-.98, -.22], [-.95, .5], [-.35, .92], [.35, .92], [.95, .5], [.98, -.22], [.42, -.3], [-.05, .12], [-.32, .55]].map(([x, z], i) => [x * r, .012 + (i === 1 || i === 10 ? .004 : 0) + (i > 8 ? .007 : 0), z * r])
  m.tube(P, v => r * (.075 + .13 * Math.exp(-(((v - .5) / .2) ** 2))), { skin: 'crust', tint, seg: 14, steps: 5, heat: .4 })
  for (let i = 0; i < 26; i++) { const a = m.r.range(-.5, Math.PI + .5); m.at([Math.cos(a) * r * .93, .0235, Math.sin(a) * r * .72 + r * .2], { ry: m.r() * 3 }, () => m.ball(.0013, { pow: 5, seg: 6, skin: 'sugar', tint: 0xffffff })) }
}
export function flatbread(m, { r = .09, h = .012, tint = 0xc99a5c, blister = 1, skin = 'crust' } = {}) {
  const s = m.r() * 90
  m.puck({ outline: t => r * (1 + .06 * noise(Math.cos(t * TAU) * 1.7 + s, Math.sin(t * TAU) * 1.7, 0)), h, rough: .0035 * blister, inner: 16, seg: 52, bevel: .45,
    top: { skin, heat: .8, tint: (u, v, p) => { const k = noise(p[0] * 75 + s, p[2] * 75, 7); return k > .12 ? blend(tint, 0x4b2510, clamp((k - .12) * 3) * .8) : tint } }, side: { skin, tint } })
}
/** Eight scored wedges and a string mark, as found in the ovens of the Vesuvian towns. */
export const panis = (m, { r = .1, h = .07, tint = 0x9a5c28 } = {}) => m.sheet({ nu: 96, nv: 30, skin: 'darkcrust', tint, heat: .7, f: (u, v) => {
  const a = u * TAU, k = v * Math.PI, d = Math.abs(((u * 8) % 1) - .5) * 2, notch = smooth(.72, 1, d), top = Math.cos(k), e = Math.sin(k) ** .62
  const waist = .055 * Math.exp(-((top / .16) ** 2)), R = r * e * (1 - waist) * (1 - .1 * notch * (top > -.4 ? 1 : 0)), dimple = .3 * Math.exp(-((e / .33) ** 2))
  return [Math.cos(a) * R, Math.max(0, h * (.42 + .56 * sgn(top, .75)) * (top > 0 ? 1 - .24 * notch * smooth(.05, .4, e) - dimple : 1)), Math.sin(a) * R]
} })
export function croissant(m, { r = .055, tint = 0xb8701f } = {}) {
  m.tube([[-1, .5], [-.72, -.12], [-.28, -.42], [.28, -.42], [.72, -.12], [1, .5]].map(([x, z]) => [x * r, r * .36, z * r]), v => { const k = Math.abs(v * 2 - 1), step = (k * 4.2) % 1; return r * (.43 - .29 * k ** 1.3) * (1 + .13 * (1 - step) - .06) },
    { skin: 'flaky', seg: 22, steps: 14, tint: (u, v) => blend(tint, 0xe9b765, ((Math.abs(v * 2 - 1) * 4.2) % 1) * .6), grain: [2.2, 1, 1], heat: .6 })
}
export const sausage = (m, { len = .13, r = .0135, bow = .25, tint = 0xa2542c, skin = 'sausage', grill = 0, twist = true } = {}) => {
  const L = len / 2, P = [-1, -.5, 0, .5, 1].map(t => [t * L, r, (1 - t * t) * bow * len - bow * len * .4])
  m.tube(P, v => r * (1 + .03 * Math.sin(v * 9)), { skin, seg: 18, steps: 8, heat: (u, v) => grill ? .5 + .5 * Math.sin(v * len * 420) : .6, tint: grill ? (u, v, p) => blend(tint, 0x2a0e05, grill * smooth(.55, .95, Math.sin(v * len * 480 + p[2] * 160)) * (p[1] > r ? 1 : .3)) : tint })
  if (twist) for (const e of [0, 4]) m.at([P[e][0] * 1.03, r, P[e][2]], () => m.ball([.0045, .0022, .0022], { skin, tint, seg: 8 }))
}
export const sausageSlices = (m, n, { r = .02, thick = .0028, skin = 'salami', tint = 0xa03a30, rim = 0x5a2016, spread = .05, lean = .35 } = {}) => {
  for (let i = 0; i < n; i++) m.at([(i - n / 2) * spread / n * 2, .002 + i % 2 * .0006, m.r.range(-.003, .003)], { rz: lean, ry: m.r.range(-.2, .2) }, () => m.puck({ r, h: thick, bevel: .2, top: { skin, tint }, side: { skin: 'sausage', tint: rim }, bottom: { skin, tint }, seg: 24, rough: .0005 }))
}
/** Whole roast bird, breast up. */
export function bird(m, { s = 1, tint = 0xb4713a, goose = 0 } = {}) {
  const o = { skin: 'skin', tint }, L = .1 * s
  m.at([0, .052 * s, 0], () => {
    m.ball([L * (1.05 + goose * .3), .056 * s, .066 * s], { ...o, warp: .08, seg: 44, heat: (u, v, p) => clamp(.6 + p[1] * 12), shape: q => { const k = q[0] / L; q[1] *= 1 - .14 * k; q[2] *= 1 + .12 * k - .16 * k * k; if (q[1] > 0) q[1] += .007 * s * Math.exp(-((q[2] / (.018 * s)) ** 2)) * (1 - k * k * .6); return q } })
    for (const e of [-1, 1]) {
      m.at([.035 * s, -.006 * s, e * .055 * s], { ry: e * .25, rz: .28 }, () => m.ball([.052 * s, .031 * s, .024 * s], { ...o, warp: .08, seg: 26 }))
      m.tube([[.05 * s, -.004 * s, e * .058 * s], [.09 * s, .018 * s, e * .045 * s], [.137 * s, .024 * s, e * .023 * s]], v => s * (.021 - .0145 * smooth(.1, .8, v)), { ...o, seg: 16 })
      m.at([.139 * s, .024 * s, e * .022 * s], () => m.ball([.0085 * s, .0068 * s, .0068 * s], { skin: 'bone', tint: 0xe6d3ae, seg: 14, warp: .2 }))
      m.tube([[-.05 * s, .008 * s, e * .056 * s], [-.018 * s, -.012 * s, e * .076 * s], [-.062 * s, -.022 * s, e * .08 * s]], v => s * (.0125 - .005 * v), { ...o, seg: 14 })
    }
    m.at([-L * 1.04, .006 * s, 0], () => m.ball([.016 * s, .012 * s, .014 * s], { ...o, warp: .2, seg: 16 }))
  })
}
/** Suckling pig on its belly. */
export function pig(m, { s = 1, tint = 0xa8642f } = {}) {
  const o = { skin: 'skin', tint }
  m.at([0, .075 * s, 0], () => {
    m.ball([.19 * s, .072 * s, .078 * s], { ...o, warp: .06, seg: 52, pow: 2.3, heat: (u, v, p) => clamp(.6 + p[1] * 8) })
    m.at([-.215 * s, .012 * s, 0], { rz: .16 }, () => {
      m.ball([.078 * s, .058 * s, .056 * s], { ...o, warp: .05, seg: 36, shape: q => { const k = clamp(-q[0] / (.078 * s)); q[1] = q[1] * (1 - .42 * k) - .012 * s * k; q[2] *= 1 - .38 * k; return q } })
      m.at([-.077 * s, -.013 * s, 0], { rz: Math.PI / 2 }, () => m.lathe([[0, 0], [.021 * s, 0], [.024 * s, .008 * s], [.023 * s, .015 * s], [.019 * s, .017 * s], [0, .0155 * s]], { ...o, seg: 24, tint: shade(tint, .85) }))
      for (const e of [-1, 1]) {
        m.at([-.0935 * s, -.011 * s, e * .009 * s], () => m.ball([.002 * s, .0045 * s, .0032 * s], { skin: 'choco', tint: 0x1c0a05, seg: 10 }))
        m.at([-.033 * s, .024 * s, e * .036 * s], () => m.ball([.0055 * s, .003 * s, .0035 * s], { skin: 'choco', tint: 0x1c0a05, seg: 10 }))
        m.at([.022 * s, .042 * s, e * .037 * s], { ry: e > 0 ? -2.3 : 2.3, rz: .55, rx: e * -.5 }, () => m.leaf({ skin: 'skin', tint: shade(tint, .72), len: .062 * s, wid: .027 * s, curl: -.9, fold: .3 }))
      }
    })
    for (const e of [-1, 1]) for (const x of [-1, 1]) m.tube([[x * .115 * s, -.03 * s, e * .055 * s], [x * .13 * s, -.056 * s, e * .083 * s], [(x * .13 - .055) * s, -.063 * s, e * .088 * s]], v => s * (.031 - .019 * v), { ...o, seg: 16 })
    m.tube([[.185 * s, .02 * s, 0], [.205 * s, .035 * s, .006 * s], [.212 * s, .02 * s, .014 * s], [.2 * s, .014 * s, .004 * s], [.215 * s, .006 * s, -.004 * s]], .0042 * s, { ...o, seg: 8 })
  })
}
export function fish(m, { len = .26, tint = 0x9c8a63, skin = 'fish', belly = 0xd8cfb4 } = {}) {
  const L = len, H = v => L * .115 * Math.sin(Math.PI * clamp(v * .93 + .035) ** .72) ** .9
  m.at([0, L * .047, 0], { rx: Math.PI / 2 }, () => {
    m.sheet({ nu: 30, nv: 46, skin, heat: .6, tint: (u, v, p) => v < .2 ? shade(tint, .8) : blend(tint, belly, smooth(-.02 * L, .07 * L, p[1])), f: (u, v) => { const a = u * TAU, h = H(v) + .001; return [(v - .5) * L * .86, Math.cos(a) * h + L * .015 * Math.sin(v * 3), Math.sin(a) * h * .44] } })
    const fin = (pts, h, dir) => m.sheet({ nu: 14, nv: 4, wrap: false, skin: 'skin', tint: shade(tint, .62), f: (u, v) => { const [x, y] = pts(u); return [x + dir * v * h * .5, y + v * h * Math.sin(Math.PI * (u * .8 + .15)) * (1 + .12 * Math.sin(u * 60)), .0012 * Math.sin(u * 40) * v] } })
    fin(u => [L * (-.08 + .26 * u), -H(.42 + .3 * u) + L * .02], -L * .055, 0)
    fin(u => [L * (.12 + .14 * u), H(.63 + .16 * u) + L * .012], L * .05, .6)
    m.sheet({ nu: 18, nv: 6, wrap: false, skin: 'skin', tint: shade(tint, .6), f: (u, v) => { const e = u * 2 - 1; return [L * (.41 + v * (.1 + .07 * Math.abs(e))), e * L * (.02 + .085 * v) + L * .008, .0015 * Math.sin(u * 50) * v] } })
    for (const z of [-1, 1]) {
      m.at([-L * .372, -L * .012, z * L * .024], () => { m.ball([.0105 * L / .26, .0105 * L / .26, .003], { skin: 'glaze', tint: 0xd9d2b8, seg: 14 }); m.at([0, 0, z * .0022], () => m.ball([.0055 * L / .26, .0055 * L / .26, .0018], { skin: 'glaze', tint: 0x14110f, seg: 12 })) })
      m.tube([[-L * .285, -L * .06, z * L * .037], [-L * .265, 0, z * L * .05], [-L * .295, L * .062, z * L * .036]], .0011, { skin: 'skin', tint: shade(tint, .45), seg: 6 })
    }
  })
}
export const patty = (m, { r = .06, h = .012, tint = 0xc07a2a, skin = 'fried', oval = 1.3, lump = .1 } = {}) => { const s = m.r() * 90; m.puck({ outline: t => { const a = t * TAU, k = 1 + lump * noise(Math.cos(a) * 1.8 + s, Math.sin(a) * 1.8, 0); return [Math.cos(a) * r * oval * k, Math.sin(a) * r * k] }, h, bevel: .45, rough: h * .22, dome: h * .22, inner: 12, seg: 48, top: { skin, tint }, side: { skin, tint } }) }
export const dumpling = (m, { r = .03, tint = 0xe6d6a6, skin = 'boiled', squash = .88 } = {}) => m.at([0, r * squash * .9, 0], () => m.ball([r, r * squash, r], { skin, tint, warp: .05, freq: 2.4, foot: .15, seg: 30 }))
export const potato = (m, { r = .024, tint = 0xe5c46a, skin = 'boiled' } = {}) => { const b = m.r.range(.8, .95); m.at([0, r * b * .95, 0], { ry: m.r() * 6 }, () => m.ball([r * m.r.range(1.1, 1.35), r * b, r], { skin, tint: shade(tint, m.r.range(.92, 1.05)), warp: .14, freq: 1.3, seg: 24 })) }
export const egg = (m, { tint = 0xe2b78c, r = .0215 } = {}) => m.at([0, r, 0], { rz: Math.PI / 2 - .1, ry: m.r() * 6 }, () => m.ball([r, r * 1.32, r], { skin: 'shell', tint, warp: 0, seg: 28, shape: q => { q[0] *= 1 - q[1] * 5; q[2] *= 1 - q[1] * 5; return q } }))
/** Half an egg, cut side up. soft 0 hard boiled, 1 runny. */
export const halfEgg = (m, { r = .021, yolk = 0xf0b32c, pipe } = {}) => {
  const O = k => t => { const a = t * TAU, c = Math.cos(a); return [c * r * 1.32 * k, Math.sin(a) * r * k * (1 - .16 * c)] }
  m.sheet({ nu: 28, nv: 8, skin: 'white', tint: 0xf8f3e6, f: (u, v) => { const [x, z] = O(Math.sin(v * Math.PI / 2))(u); return [x, r * .86 * (1 - Math.cos(v * Math.PI / 2)), z] }, flip: true })
  m.sheet({ nu: 28, nv: 4, skin: 'white', tint: 0xfbf7ec, f: (u, v) => { const [x, z] = O(v)(u); return [x, r * .86, z] } })
  m.at([-.002, r * .855, 0], () => m.ball([r * .62, r * (pipe ? .5 : .1), r * .6], { skin: 'yolk', tint: yolk, warp: pipe ? .12 : .03, seg: 22, freq: 4 }))
}
export function friedEgg(m, { r = .048 } = {}) {
  const s = m.r() * 90
  m.puck({ outline: t => r * (1 + .24 * noise(Math.cos(t * TAU) * 1.6 + s, Math.sin(t * TAU) * 1.6, 0)), h: .0032, rough: .0016, dome: .002, inner: 10, seg: 48, top: { skin: 'white', tint: (u, v) => v > .9 ? blend(0xfbf8ee, 0xa8662a, (v - .9) * 7) : 0xfbf8ee }, side: { skin: 'white', tint: 0xb87c3a } })
  m.at([.003, .004, -.002], () => m.ball([.0165, .0105, .0165], { skin: 'jelly', tint: 0xf49a14, warp: .02, seg: 26 }))
}
/** Round thing with sectors taken out: wheels, tortes, pies. layers run bottom to top. */
export function round(m, { r = .11, left = 1, layers, side = {}, top = {}, turn = 0, wobble = 0, edge = .004, taper = 1, wave }) {
  const H = layers.reduce((a, l) => a + l.h, 0), full = left > .995, a0 = turn, a1 = turn + TAU * clamp(left, .06, 1), s = m.r() * 90
  const R = (a, y) => r * mix(1, taper, 1 - y / H) * (1 + wobble * noise(Math.cos(a) * 2 + s, Math.sin(a) * 2, y * 20))
  const base = { nu: Math.max(8, Math.round(84 * left)), wrap: full }
  const T = u => mix(a0, a1, u)
  m.sheet({ ...base, nv: 8, heat: .7, skin: 'crust', tint: 0xb87834, ...side, f: (u, v) => { const a = T(u), y = v * (H - edge) + (v > .99 ? edge * .3 : 0), k = R(a, y) - (v > .99 ? edge * .3 : 0); return [Math.cos(a) * k, y, Math.sin(a) * k] }, flip: true })
  m.sheet({ ...base, nv: 14, heat: .9, skin: 'crust', tint: 0xb87834, ...top, f: (u, v) => { const a = T(u), k = (R(a, H) - edge * .3 - edge * (1 - Math.min(1, (1 - v) * 14)) * 0) * v; return [Math.cos(a) * k, H - edge * .7 * smooth(.95, 1, v) + (wave ? wave(Math.cos(a) * k, Math.sin(a) * k, v) : 0), Math.sin(a) * k] } })
  if (!full) for (const a of [a0, a1]) {
    let y = 0
    for (const l of layers) {
      const lo = y, hi = y += l.h
      m.sheet({ nu: 24, nv: Math.max(2, Math.round(l.h * 260)), wrap: false, heat: .1, skin: l.skin, tint: l.tint, flip: a === a1, f: (u, v) => { const Y = Math.min(mix(lo, hi, v), H - .0004), k = (R(a, Y) - .0012) * u; return [Math.cos(a) * k, Y + .0007 * noise(u * 14 + s, lo * 99, a) * (hi < H && lo > 0 ? 1 : 0), Math.sin(a) * k] } })
    }
  }
  return { y: H, a0, a1, inside: a => full || ((a - a0) % TAU + TAU) % TAU < (a1 - a0) }
}
export const wedge = (m, o) => round(m, { ...o, left: o.part ?? .1, turn: -(o.part ?? .1) * Math.PI })
/** Fluted tube cake. */
export function gugelhupf(m, { r = .1, h = .095, left = 1, tint = 0xa35f24, flutes = 16, skin = 'crust', cut = { skin: 'sponge', tint: 0xecc774 } } = {}) {
  const a1 = TAU * left, S = v => { const k = v * Math.PI, c = Math.cos(k), q = Math.sin(k); return [.6 - .4 * sgn(c, .8), q ** .62] }
  const at = (a, v) => { const [x, y] = S(v), f = 1 + .055 * Math.cos(a * flutes + y * 1.6) * smooth(.4, .8, x) * smooth(0, .3, y); const R = r * x * f; return [Math.cos(a) * R, y * h * (1 + .02 * Math.cos(a * flutes)), Math.sin(a) * R] }
  const full = left > .995
  m.sheet({ nu: Math.round(flutes * 8 * left), nv: 24, wrap: full, skin, tint, heat: .7, flip: true, f: (u, v) => at(u * a1, 1 - v) })
  if (!full) for (const a of [0, a1]) m.sheet({ nu: 20, nv: 10, wrap: false, ...cut, f: (u, v) => { const p = at(a, u), k = 1 - v; const c = r * .6; return [Math.cos(a) * mix(c, Math.hypot(p[0], p[2]), .02 + .98 * Math.max(k, 0)), p[1] * k, Math.sin(a) * mix(c, Math.hypot(p[0], p[2]), .02 + .98 * k)] } })
}
/** Turned-out jelly, fluted by its mould. `tint` is fn(v) from the plate to the crown. */
export function jellymould(m, { r = .054, h = .062, left = 1, flutes = 12, tint = () => 0xa81c24 } = {}) {
  const full = left > .995, a1 = TAU * clamp(left, .06, 1), k = r / .054, H = h / .062
  const at = (a, v) => { const t = Math.min(1, v * 1.35), R = v < .74 ? .054 * (1 - .3 * t) * (1 + .1 * Math.cos(a * flutes) * (1 - .25 * t)) : .0378 * (1 + .075 * Math.cos(a * flutes)) * (1 - (v - .74) / .26), y = v < .74 ? .062 * Math.sin(t * Math.PI / 2) ** .8 : .062 + .004 * Math.sin((v - .74) / .26 * Math.PI) - .006 * clamp((v - .9) / .1); return [R * k, y * H] }
  m.sheet({ nu: Math.max(12, Math.round(96 * left)), nv: 40, wrap: full, skin: 'jelly', flip: true, tint: (u, v) => tint(v), f: (u, v) => { const a = u * a1, [R, y] = at(a, v); return [Math.cos(a) * R, y, Math.sin(a) * R] } })
  if (!full) for (const a of [0, a1]) m.sheet({ nu: 14, nv: 26, wrap: false, skin: 'jelly', tint: (u, v) => tint(v), flip: a > 0, f: (u, v) => { const [R, y] = at(a, v); return [Math.cos(a) * R * u, y, Math.sin(a) * R * u] } })
}
export const wheel = (m, { r = .12, h = .07, left = .8, tint = 0xc08f3e, paste = 0xf0cf74, holes = 0 } = {}) => m.at([0, 0, 0], () => {
  const w = round(m, { r, left, edge: .01, wobble: .012, layers: [{ h, skin: 'cheese', tint: paste }], side: { skin: 'rind', tint }, top: { skin: 'rind', tint } })
  if (holes && left < 1) for (const a of [w.a0, w.a1]) for (let i = 0; i < holes; i++) { const k = m.r.range(.2, .9) * r, y = m.r.range(.2, .8) * h, q = m.r.range(.004, .009); m.along([Math.cos(a) * k, y, Math.sin(a) * k], [-Math.sin(a) * (a ? 1 : -1), 0, Math.cos(a) * (a ? 1 : -1)], () => m.ball([q, .0006, q], { seg: 14, skin: 'cheese', tint: shade(paste, .62) })) }
})
export const cube = (m, a, o = {}) => m.block([a, a * m.r.range(.85, 1.1), a], { round: .12, warp: .05, seg: 14, ...o })

// ---- Fruit and vegetables ---------------------------------------------------
export function apple(m, { r = .036, tint = 0xb3261c, second = 0xd9b13d, skin = 'peel', stem = true } = {}) {
  const s = m.r() * 90, g = m.r.range(.2, .6)
  m.at([0, r * .88, 0], { rx: m.r.range(-.2, .2), rz: m.r.range(-.2, .2), ry: m.r() * 6 }, () => {
    m.sheet({ nu: 34, nv: 24, skin, grain: [1, .28, 1], tint: (u, v, p) => { const k = noise(p[0] * 26 + s, p[1] * 9, p[2] * 26) + noise(Math.cos(u * TAU) * 14 + s, 0, Math.sin(u * TAU) * 14) * .35; return blend(tint, second, clamp(g + k * 1.1)) },
      f: (u, v) => { const a = u * TAU, h = v * Math.PI, q = Math.sin(h), c = Math.cos(h), R = r * q ** .86 * (1 + .1 * c) * (1 + .025 * Math.cos(a * 5) * (1 - c)); const dip = .52 * Math.exp(-((q / .34) ** 2)); return [Math.cos(a) * R, r * .9 * c * (1 - dip), Math.sin(a) * R] } })
    if (stem) m.tube([[0, r * .4, 0], [.001, r * .75, 0], [.005, r * 1.12, .002]], .0013, { skin: 'root', tint: 0x4b2e14, seg: 6, steps: 3 })
  })
}
export const pear = (m, { r = .03, tint = 0xb8b04a, second = 0xa1612a } = {}) => m.at([0, r * .93, 0], { rz: m.r.range(-.12, .12), ry: m.r() * 6 }, () => {
  const s = m.r() * 90
  m.sheet({ nu: 30, nv: 28, skin: 'peel', tint: (u, v, p) => blend(tint, second, clamp(noise(p[0] * 24 + s, p[1] * 14, p[2] * 24) * 1.6)), f: (u, v) => { const a = u * TAU, h = v * Math.PI, c = Math.cos(h), k = c > 0 ? mix(1, .47, smooth(0, .75, c)) : 1; return [Math.cos(a) * r * Math.sin(h) * k, r * (c > 0 ? c * 1.95 : c * .95), Math.sin(a) * r * Math.sin(h) * k] } })
  m.tube([[0, r * 1.9, 0], [.001, r * 2.2, 0], [.004, r * 2.45, .002]], .0014, { skin: 'root', tint: 0x4b2e14, seg: 6, steps: 3 })
})
export const orb = (m, r, o = {}) => m.at([0, r * .95, 0], () => m.ball(r, { seg: r < .006 ? 9 : r < .012 ? 14 : 24, warp: .04, skin: 'berry', tint: 0x7c1024, ...o }))
export function grapes(m, { n = 46, tint = 0x3a1c40, r = .0085, len = .12 } = {}) {
  m.tube([[-len * .62, r * 1.6, 0], [-len * .4, r * 2.2, .003], [len * .2, r * 1.6, 0]], .0019, { skin: 'root', tint: 0x6c5a26, seg: 7 })
  for (let i = 0; i < n; i++) { const t = Math.sqrt(m.r()), a = m.r() * TAU, x = len * (.5 - .95 * t), w = len * .26 * t ** .8 * Math.sqrt(m.r()); m.at([x, Math.max(r, r * 1.5 + Math.sin(a) * w * .85), Math.cos(a) * w], () => m.ball([r, r * 1.08, r], { skin: 'bloom', tint: shade(tint, m.r.range(.75, 1.25)), seg: 14, warp: .02 })) }
}
export const fig = (m, { r = .02, tint = 0x3d2338 } = {}) => m.at([0, r * .8, 0], { rz: m.r.range(-.3, .3) }, () => m.sheet({ nu: 26, nv: 20, skin: 'bloom', grain: [1, .2, 1], tint: (u, v) => blend(0x7d8a45, tint, smooth(.02, .4, v)), f: (u, v) => { const a = u * TAU, h = v * Math.PI, c = Math.cos(h), k = c > 0 ? 1 - .62 * smooth(.1, .95, c) : 1, f = 1 + .03 * Math.cos(a * 9); return [Math.cos(a) * r * Math.sin(h) * k * f, r * (c > 0 ? c * 1.5 : c * .8), Math.sin(a) * r * Math.sin(h) * k * f] } }))
export const halfFig = (m, { r = .019 } = {}) => m.sheet({ nu: 28, nv: 14, skin: 'pulp', tint: (u, v) => v > .86 ? 0xe9d9ae : v > .72 ? 0xd98a86 : blend(0x8f1f34, 0xe0a37a, m.r() * .5), f: (u, v) => { const a = u * TAU, w = 1 + .18 * Math.cos(a); return [Math.cos(a) * r * v * w * 1.15, r * .7 * Math.sqrt(1 - (v * .995) ** 8) + .001 * Math.sin(v * 40 + a * 7), Math.sin(a) * r * v] } })
export const carrot = (m, { len = .12, r = .011, tint = 0xd9691e, skin = 'peel', green = false } = {}) => {
  m.tube([[-len / 2, r, 0], [0, r * .9, m.r.range(-.004, .004)], [len / 2, r * .4, m.r.range(-.006, .006)]], v => r * (1 - .78 * v ** 1.4) * (1 + .03 * Math.sin(v * 70)), { skin, tint, seg: 14, steps: 10 })
  if (green) for (let i = 0; i < 6; i++) m.tube([[-len / 2, r, 0], [-len / 2 - .03, r + .012, (i - 2.5) * .005], [-len / 2 - .06, r + .006 * i % .02, (i - 2.5) * .013]], .0013, { skin: 'herb', tint: 0x4d7a27, seg: 6, steps: 3 })
}
export const turnip = (m, { r = .05, tint = 0xc99c5a, top = 0x7c4a5c } = {}) => m.at([0, r * .9, 0], { rz: m.r.range(-.3, .3), ry: m.r() * 6 }, () => {
  m.ball([r, r * .92, r], { skin: 'root', warp: .07, seg: 36, tint: (u, v) => blend(top, tint, smooth(.18, .46, v + .05 * Math.sin(u * 40))), shape: q => { if (q[1] < -r * .5) q[1] -= (-(q[1] + r * .5)) * .5; return q } })
  for (let i = 0; i < 6; i++) { const a = i * 1.1; m.tube([[Math.cos(a) * .006, r * .85, Math.sin(a) * .006], [Math.cos(a) * .011, r * 1.12, Math.sin(a) * .011]], .0026, { skin: 'herb', tint: 0x9aa35a, seg: 7, steps: 2 }) }
})
export const onion = (m, { r = .026, tint = 0xb56a2a } = {}) => m.at([0, r * .85, 0], { rz: m.r.range(-.4, .4) }, () => m.sheet({ nu: 30, nv: 22, skin: 'peel', grain: [1, .12, 1], tint: (u, v) => blend(tint, 0x7a3a16, .5 + .5 * Math.sin(u * TAU * 11)), f: (u, v) => { const a = u * TAU, h = v * Math.PI, c = Math.cos(h), R = r * Math.sin(h) ** 1.1 + (v < .12 ? .0025 * (1 - v / .12) : 0); return [Math.cos(a) * R, r * c * (c > .8 ? 1 + (c - .8) * 2.4 : .88), Math.sin(a) * R] } }))
export function cabbage(m, { r = .07, tint = 0x8fae5a } = {}) {
  m.at([0, r * .95, 0], () => {
    m.ball(r * .92, { skin: 'leaf', tint: 0xc3d18a, warp: .04, seg: 30 })
    for (let i = 0; i < 9; i++) { const a = i * 2.4, tilt = .25 + i * .1, s = m.r() * 90; m.at([0, 0, 0], { ry: a, rz: tilt * .6 }, () => m.sheet({ nu: 22, nv: 14, wrap: false, skin: 'leaf', tint: (u, v) => blend(tint, 0xe8edc0, Math.abs(u - .5) < .035 ? .8 : Math.abs(Math.sin((v * 1.4 + Math.abs(u - .5)) * 26)) > .96 ? .35 : 0), f: (u, v) => { const p = (u - .5) * 2.1, h = v * 1.95 + .15, R = r * (1 + .012 * i + (v < .2 ? .16 * (.2 - v) / .2 * (i / 8) : 0) + .012 * noise(u * 9 + s, v * 9, 1)); return [Math.cos(p) * Math.sin(h) * R, Math.cos(h) * R, Math.sin(p) * Math.sin(h) * R] } })) }
  })
}
export const citrus = (m, { r = .032, tint = 0xf09a1e } = {}) => orb(m, r, { skin: 'citrus', tint, seg: 28, warp: .03 })
export const citrusSlice = (m, { r = .024, h = .004, tint = 0xf2d23c, rind = 0xeebc1a } = {}) => m.puck({ r, h, bevel: .15, seg: 40, inner: 10, top: { skin: 'pulp', heat: .2, tint: (u, v) => v > .87 ? 0xfaf3d6 : v < .08 || Math.abs((u * 9) % 1 - .5) > .455 ? 0xf8edc0 : tint }, side: { skin: 'citrus', tint: rind } })
export const berries = (m, n, { r = .04, size = .0065, kind = 'currant', floor, tall = 1, tint } = {}) => {
  const look = { currant: [0xb3101c, 'berry'], blue: [0x2b2f55, 'bloom'], cherry: [0x5c0714, 'berry'], rasp: [0xb01c3a, 'berry'], black: [0x1e0f22, 'berry'], lingon: [0x9c0f1a, 'berry'], plum: [0x3a2348, 'bloom'] }[kind]
  m.heap(n, { r, size, floor, tall }, (i, p) => m.at([p.x, p.y, p.z], { ry: p.a, rx: p.a }, () => {
    const c = shade(tint ?? look[0], m.r.range(.8, 1.2))
    if (kind === 'rasp' || kind === 'black') for (let j = 0; j < 22; j++) { const y = 1 - 2 * (j + .5) / 22, q = Math.sqrt(1 - y * y), a = j * 2.4; m.at([Math.cos(a) * q * size * .72, y * size * .85, Math.sin(a) * q * size * .72], () => m.ball(size * .34, { seg: 7, warp: 0, skin: look[1], tint: c })) }
    else m.ball([size, size * (kind === 'plum' ? 1.3 : .95), size], { seg: size > .01 ? 20 : 12, warp: .02, skin: look[1], tint: c })
  }))
}
export const hazelnut = (m, { r = .009 } = {}) => m.at([0, r * .9, 0], { rx: m.r() * 2, ry: m.r() * 6 }, () => m.sheet({ nu: 16, nv: 12, skin: 'nut', grain: [1, .2, 1], tint: (u, v) => v < .22 ? 0xcaa574 : 0x9a5a28, f: (u, v) => { const a = u * TAU, h = v * Math.PI, c = Math.cos(h); return [Math.cos(a) * r * Math.sin(h), r * c * (c < 0 ? 1.22 : .92), Math.sin(a) * r * Math.sin(h)] } }))
export const walnut = (m, { r = .017 } = {}) => m.at([0, r * .9, 0], { rx: m.r() * 2, ry: m.r() * 6 }, () => { const s = m.r() * 9; m.ball([r, r * 1.18, r * .94], { skin: 'nut', tint: 0xb98a55, seg: 30, warp: 0, shape: q => { const k = 1 + .07 * noise(q[0] * 190 + s, q[1] * 110, q[2] * 190) + (Math.abs(q[2]) < r * .1 ? .07 : 0); return q.map(v => v * k) } }) })
export const olive = (m, { tint = 0x5f6b28 } = {}) => m.at([0, .0072, 0], { ry: m.r() * 6 }, () => { m.ball([.0105, .0075, .0075], { skin: 'berry', tint, seg: 14, warp: .03 }); m.at([.0101, 0, 0], () => m.ball([.0008, .0018, .0018], { skin: 'choco', tint: 0x2c2410, seg: 7 })) })
export const mushroom = (m, { r = .014, tint = 0xcfae82 } = {}) => { m.tube([[0, 0, 0], [.001, r * .7, 0], [0, r * 1.3, 0]], r * .34, { skin: 'mushroom', tint: 0xe9dcc4, seg: 12 }); m.at([0, r * 1.05, 0], () => m.lathe([[r * .3, 0], [r * .9, -r * .08], [r, r * .1], [r * .8, r * .55], [r * .4, r * .82], [0, r * .88]], { skin: 'mushroom', tint, wobble: .06, seg: 26 })) }
/** Asparagus, laid along X. */
export const spear = (m, { len = .17, r = .0065, tint = 0xf0e8cf, tip = 0xd6c9a0 } = {}) => {
  m.tube([[-len / 2, r, 0], [0, r, m.r.range(-.002, .002)], [len / 2, r, 0]], v => r * (1 - .1 * v) * (v > .86 ? 1 - .6 * ((v - .86) / .14) ** 2 : 1), { skin: 'boiled', tint: (u, v) => v > .8 ? tip : tint, seg: 12, steps: 8 })
  for (let i = 0; i < 9; i++) { const x = len * (i < 3 ? -.2 + i * .16 : .3 + (i - 3) * .028); m.along([x, r, 0], [1, 0, 0], () => m.at([0, 0, 0], { ry: i * 2.4 }, () => m.at([r * .78, 0, 0], { rz: -.12 }, () => m.ball([r * .22, r * 1.1, r * .55], { skin: 'boiled', tint: shade(tip, .9), seg: 8 })))) }
}
// ---- Leaves, strands and garnish --------------------------------------------
export const lettuce = (m, n = 5, { r = .05, tint = 0x7fa63a } = {}) => { for (let i = 0; i < n; i++) m.at([m.r.range(-.3, .3) * r, .001 + i * .0015, m.r.range(-.3, .3) * r], { ry: i / n * TAU + m.r() }, () => m.leaf({ len: r * m.r.range(1.1, 1.5), wid: r * .5, curl: m.r.range(.04, .3), tip: .3, ruffle: r * .08, waves: 3, nu: 14, nv: 20, tint: (u, v) => blend(tint, 0xe4ecb4, clamp(1.05 - v * 1.4 + (Math.abs(u - .5) < .06 ? .4 : 0))) })) }
export const sprig = (m, { s = 1, tint = 0x3f7a26 } = {}) => {
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + m.r(), l = .02 * s * m.r.range(.8, 1.2), tip = [Math.cos(a) * l, .013 * Math.min(1, s) * m.r.range(.5, 1.1), Math.sin(a) * l]
    m.tube([[0, .001, 0], [tip[0] * .5, tip[1] * .9, tip[2] * .5], tip], .0006 * s, { skin: 'herb', tint: shade(tint, .9), seg: 5, steps: 3 })
    for (let j = 0; j < 6; j++) m.at([tip[0] * (.75 + .05 * j), tip[1], tip[2] * (.75 + .05 * j)], { ry: j * 1.05 + a, rz: m.r.range(0, .5) }, () => m.leaf({ skin: 'herb', tint: shade(tint, m.r.range(.8, 1.3)), len: .011 * s, wid: .0048 * s, lobes: .3, nu: 4, nv: 8, curl: .5 })) }
}
export const chopped = (m, n, { r = .04, y = .01, tint = 0x3f7a26, size = .0018, skin = 'herb', floor } = {}) => { for (let i = 0; i < n; i++) { const a = m.r() * TAU, d = Math.sqrt(m.r()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d; m.at([x, (floor ? floor(x, z) : y) + size * .3, z], { ry: m.r() * 6, rz: m.r.range(-.3, .3) }, () => m.leaf({ skin, tint: shade(tint, m.r.range(.75, 1.3)), len: size * 2, wid: size * .7, nu: 2, nv: 3, curl: .3 })) } }
/** Strands thrown on a heap: kraut, noodles, onions, red cabbage. */
export const strands = (m, n, { r = .05, h = .025, len = .05, w = .0018, squash = .6, skin = 'kraut', tint = 0xe4d58f, y = 0, loops = 3 } = {}) => {
  for (let i = 0; i < n; i++) {
    const a = m.r() * TAU, d = Math.sqrt(m.r()) * r * .8, P = []
    let x = Math.cos(a) * d, z = Math.sin(a) * d, t = m.r() * TAU
    for (let j = 0; j <= loops; j++) { const q = Math.min(1, Math.hypot(x, z) / r); P.push([x, y + w + h * (1 - q * q) * (.35 + .65 * i / n) + m.r() * w * 2.4, z]); t += m.r.range(-1.1, 1.1) + (q > .75 ? 1.4 : 0); x += Math.cos(t) * len / loops; z += Math.sin(t) * len / loops; const l = Math.hypot(x, z); if (l > r) { x *= r / l; z *= r / l } }
    m.tube(P, w, { skin, tint: shade(tint, m.r.range(.84, 1.12)), seg: 6, steps: 4, squash })
  }
  // A quiet core keeps light from falling through the gaps.
  m.at([0, y, 0], () => m.ball([r * .86, h * .72, r * .86], { skin, tint: shade(tint, .8), warp: .16, freq: 3, seg: 22, foot: .98 }))
}
export const pool = (m, { r = .04, h = .0022, tint = 0x5a2410, skin = 'sauce', lump = .3, oval = 1 } = {}) => { const s = m.r() * 90; m.puck({ outline: t => { const a = t * TAU, k = 1 + lump * noise(Math.cos(a) * 1.4 + s, Math.sin(a) * 1.4, 0); return [Math.cos(a) * r * k * oval, Math.sin(a) * r * k] }, h, bevel: .5, dome: h * .3, inner: 6, seg: 48, top: { skin, tint }, side: { skin, tint } }) }
/** Level surface that fills a vessel, with a small meniscus. */
export const fill = (m, { y, r }, { tint = 0x9a5f22, skin = 'broth', lumps = 0 } = {}) => { const s = m.r() * 90; m.sheet({ nu: 56, nv: 18, skin, tint, f: (u, v) => { const a = u * TAU, x = Math.cos(a) * r * v, z = Math.sin(a) * r * v; return [x, y + .0012 * smooth(.93, 1, v) + lumps * (noise(x * 60 + s, z * 60, 0) + .4 * noise(x * 150 + s, z * 150, 0)) * (1 - v ** 6), z] } }) }
export const mound = (m, { r = .045, h = .025, tint = 0xf0dfa0, skin = 'porridge', swirl = 0, lump = .1 } = {}) => m.at([0, 0, 0], () => m.ball([r, h, r], { skin, tint, warp: lump, freq: 2.6, foot: .99, seg: 42, shape: q => { if (swirl && q[1] > 0) { const a = Math.atan2(q[2], q[0]), d = Math.hypot(q[0], q[2]) / r; q[1] += swirl * Math.sin(a * 2 + d * 13) * (1 - d) } return q } }))
/** Piped star rosette. */
export const rosette = (m, { r = .012, h = .014, tint = 0xfdf8ea, skin = 'cream', turns = 1.6 } = {}) => m.sheet({ nu: 28, nv: 18, skin, tint, flip: true, f: (u, v) => { const a = u * TAU, k = r * (1 - v ** 1.5) * (1 + .15 * Math.cos(6 * a)) * (1 + .1 * Math.sin(v * 13)); return [Math.cos(a + v * turns) * k, h * v, Math.sin(a + v * turns) * k] } })
export const drizzle = (m, { r = .04, y = .02, n = 7, w = .0013, tint = 0x3a1a0c, skin = 'sauce', floor } = {}) => { const P = []; for (let i = 0; i <= n * 2; i++) { const x = mix(-r, r, i / (n * 2)), z = (i & 1 ? 1 : -1) * Math.sqrt(Math.max(0, r * r - x * x)) * .85; P.push([x, (floor ? floor(x, z) : y) + w * .5, z]) } m.tube(P, w, { skin, tint, seg: 7, steps: 5, squash: .7 }) }
export const crackling = (m, n, { r = .04, y = .01, tint = 0x9a5a24, size = .004, skin = 'fried', floor } = {}) => m.heap(n, { r, size, floor: floor ?? (() => y), tall: .4 }, (i, p) => m.at([p.x, p.y - size * .4, p.z], { ry: p.a, rx: p.a }, () => m.ball([size * m.r.range(.7, 1.2), size * .7, size], { skin, tint: shade(tint, m.r.range(.8, 1.2)), warp: .25, pow: 3.4, seg: 9 })))
export const almond = (m, tint = 0xf0ddb4) => m.puck({ outline: t => { const a = t * TAU; return [Math.cos(a) * .0085, Math.sin(a) * .0045 * (1 - .35 * Math.cos(a))] }, h: .0012, seg: 12, inner: 2, top: { skin: 'seed', tint }, side: { skin: 'seed', tint: shade(tint, .85) } })
export const fry = (m, { len = .07, tint = 0xe2a93c, y = .004 } = {}) => m.at([0, y, 0], () => m.ball([len / 2, .0042, .0042], { skin: 'fried', tint, pow: 6, warp: .05, seg: 14 }))
/** Domed pie or pasty lid with a crimped edge. */
export const crustLid = (m, { r = .1, h = .03, y = 0, tint = 0xc4863a, crimps = 34, vent = true, seg = 90 } = {}) => m.sheet({ nu: seg, nv: 18, skin: 'pastry', tint: (u, v) => blend(tint, 0x7a4014, .35 * (v > .88) + .2 * Math.sin(u * 40) ** 2), heat: .8, f: (u, v) => { const a = u * TAU, e = smooth(.84, .93, v), k = r * v * (1 + .035 * e * Math.sin(a * crimps)); return [Math.cos(a) * k, y + h * (1 - v ** 2.6) - (vent ? h * .4 * Math.exp(-((v / .06) ** 2)) : 0) + e * .0075 * (1 - smooth(.965, 1, v)) * (1 + .3 * Math.sin(a * crimps)), Math.sin(a) * k] } })
export function waffle(m, { r = .075, tint = 0xc98a35 } = {}) { m.sheet({ nu: 120, nv: 48, skin: 'pastry', tint, f: (u, v) => { const a = u * TAU, R = r * (.82 + .18 * Math.abs(Math.cos(a * 2.5))) * Math.min(1, v * 1.08), x = Math.cos(a) * R, z = Math.sin(a) * R, g = t => smooth(.1, .24, Math.abs(((t / .0135 + 90) % 1) - .5)); return [x, v > .93 ? .012 * (1 - (v - .93) / .07) : .006 + .007 * Math.max(g(x), g(z)), z] } }) }
export { smooth, mix, blend, shade, noise, TAU, clamp }
