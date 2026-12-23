import { curve } from '../mesher.js'
import { TAU, W, P, blend, bone, chunks, clamp, dome, menu, mix, noise, ring, seeds, shade, smooth, strew, ware } from './kit.js'

// Ice Age camps, the Nile, the Two Rivers and Athens.

/** A found stone with one flat face. */
const slab = (m, w, d, h = .02, tint = 0x847a6f, soot = 0) => { const s = m.r() * 90, o = { skin: 'stone', tint: soot ? (u, v, p) => blend(tint, 0x211c19, clamp(soot * (1 - Math.hypot(p[0] / w, p[2] / d) * 2.1) + .9 * soot * noise(p[0] * 26 + s, p[2] * 26, 2))) : tint, grain: 2.2 }; ware(m, () => m.puck({ outline: t => { const a = t * TAU, c = Math.cos(a), q = Math.sin(a), k = 1 + .075 * noise(c * 1.7 + s, q * 1.7, 0) + .025 * noise(c * 6 + s, q * 6, 4); return [Math.sign(c) * Math.abs(c) ** .72 * w / 2 * k, Math.sign(q) * Math.abs(q) ** .72 * d / 2 * k] }, h, bevel: .42, rough: .0016, seg: 96, inner: 20, top: o, side: o })); return { y: h } }
/** Charcoal and ash next to food that came off the fire. */
const coals = (m, spots, y = 0) => ware(m, () => { for (const [x, z, r] of spots) m.at([x, y + r * .5, z], { ry: m.r() * 6, rx: m.r.range(-.3, .3) }, () => m.ball([r * 1.5, r * .75, r], { pow: 4.5, warp: .35, freq: 2.4, skin: 'stone', grain: 4, tint: (u, v, p) => blend(0x171412, 0x8d857b, clamp(noise(p[0] * 190, p[1] * 190, p[2] * 190) * 1.6 - .1)), seg: 14 })) })
/** Meat seen on the cut: crust, grey rim, pink heart, pale seams. v runs from heart to rim. */
const doneness = (v, x, z) => v > .94 ? 0x3f1a0b : v > .72 ? blend(0xa86a50, 0x5e2c18, (v - .72) * 4.4) : blend(blend(0xa53c36, 0xa86a50, smooth(.3, .74, v)), 0xe2b49c, clamp(1 - Math.abs(noise(x * 52, z * 52, 3)) * 16) * .7)
/** Leg of game, shank towards -X, cut across the thigh at +X. */
function haunch(m, { len = .23, w = .062, h = .052, tint = 0x74401c } = {}) {
  const s = m.r() * 90, at = (t, a) => { const c = Math.cos(a), q = Math.sin(a), g = (.27 + .73 * smooth(.08, .78, t) - .1 * smooth(.85, 1, t)) * Math.sqrt(Math.min(1, t / .055) * (2 - Math.min(1, t / .055))), k = g * (1 + .13 * noise(t * 3.4 + s, c * 1.5, q * 1.5) + .05 * noise(t * 9 + s, c * 3, q * 3)); let y = q * h * k; const up = h * .8 * (.27 + .73 * smooth(.08, .78, t)) + .016 * (1 - t) ** 2; if (y < -up) y = -up; return [(t - .5) * len, up + y + (q < 0 ? .0006 : 0), c * w * k] }
  m.sheet({ nu: 60, nv: 60, skin: 'roast', flip: true, heat: (u, v, p) => clamp(.35 + p[1] / h * .5), tint: (u, v, p) => blend(tint, 0x24100a, clamp(noise(p[0] * 34 + s, p[1] * 40, p[2] * 34) * 1.7 - .15)), f: (u, v) => at(v, u * TAU) })
  const cy = at(1, 0)[1], X = len / 2
  m.sheet({ nu: 60, nv: 22, skin: 'meat', heat: .1, flip: true, tint: (u, v, p) => doneness(1 - v, p[2], p[1]), f: (u, v) => { const p = at(1, u * TAU), k = 1 - v; return [X + .003 * (1 - k ** 4), mix(cy, p[1], k), p[2] * k] } })
  m.along([X + .003, cy + .006, .004], [1, 0, 0], () => { m.lathe([[.0068, .001], [.0072, .0034], [.0118, .0034], [.0132, 0], [.013, -.006]], { skin: 'bone', tint: 0xe6d6b2, seg: 24 }); m.at([0, .001, 0], () => m.ball([.0072, .0014, .0072], { skin: 'fat', tint: 0x9c5a3c, seg: 14 })) })
  m.at([-X - .012, at(.05, 0)[1], 0], () => m.at([0, -.0095, 0], () => bone(m, .075, .0095, 0xd2ba8c)))
}
/** Long bone split lengthwise by a hammerstone, marrow roasted in its trough. */
function splitBone(m, L = .13, R = .0165) {
  const s = m.r() * 90, ro = v => R * (.92 + .72 * smooth(.62, .9, v) + .16 * smooth(.3, 0, v)) * Math.sqrt(clamp((1 - v) / .17) * (2 - clamp((1 - v) / .17))), rim = (x, e) => .0016 * noise(x * 60 + s, e * 3, 1) + .0004 * noise(x * 220 + s, e * 3, 5)
  m.at([0, 0, 0], () => {
    m.sheet({ nu: 44, nv: 56, flip: true, skin: 'bone', tint: (u, v, p) => blend(v > .7 && u > .5 ? 0xa8683c : u > .57 && u < .98 ? 0xc99a68 : 0xcdb488, 0x3a1e0e, clamp(noise(p[0] * 26 + s, p[2] * 90, 2) * 1.6 + .5 * smooth(.16, 0, v) + (v > .7 && u > .5 ? .5 * noise(p[0] * 300, p[2] * 300, 1) : 0))), f: (u, v) => { const o = ro(v), i = o * mix(.58, .3, smooth(.66, .84, v)), e = smooth(0, .035, v), out = u < .56, k = out ? u / .56 : (u - .56) / .44, a = out ? Math.PI * (1 + k) : TAU - Math.PI * k, r = mix((o + i) / 2, out ? o : i, e), dep = out ? 1 : 1 - smooth(.66, .84, v), x = (v - .5) * L + (1 - v) ** 12 * .012 * noise(Math.cos(a) * 2 + s, Math.sin(a) * 2, 3); return [x, R * 1.55 + Math.sin(a) * r * dep * (out ? 1 : 1) + rim(x, Math.cos(a)) * (1 + Math.sin(a) * dep), Math.cos(a) * r] } })
    m.sheet({ nu: 18, nv: 60, wrap: false, skin: 'fat', tint: (u, v, p) => blend(0xd08a42, 0x5e2a0e, clamp(noise(p[0] * 60 + s, p[2] * 60, 7) * 1.5 + .25)), f: (u, v) => { const t = .015 + v * .76, e = u * 2 - 1, q = Math.sin(Math.PI * clamp(v * .98 + .01)) ** .18, i = ro(t) * .615 * q, x = (t - .5) * L; return [x, R * 1.55 - .002 + (.0034 * (1 - e ** 4) + .0016 * noise(x * 90 + s, e * 2, 4)) * q - .012 * (1 - q), e * i] } })
  })
}
/** Wild root: crooked, wrinkled, with rootlets. `slit` shows the steamed flesh. */
function wildroot(m, { len = .13, r = .009, tint = 0x8a6238, slit = false } = {}) {
  const s = m.r() * 90, b = .1 * len, pts = Array.from({ length: 8 }, (_, i) => { const v = i / 7; return [(v - .5) * len, r * (1.02 - .72 * v), b * noise(v * 2.3 + s, 1, 1) + b * .25 * noise(v * 7 + s, 2, 1)] })
  m.tube(pts, v => r * (.72 + .28 * smooth(0, .09, v)) * (1 - .84 * v ** 1.25) * (1 + .035 * Math.sin(v * 95 + s) + .09 * noise(v * 9 + s, 0, 0)), { skin: 'root', seg: 20, steps: 10, section: u => slit ? 1 - .42 * Math.exp(-(((u - .25) / .085) ** 2)) : 1, tint: (u, v, p) => slit && Math.abs(u - .25) < .115 && v > .1 && v < .86 ? blend(0xe6cc94, 0xc49c5c, Math.abs(u - .25) * 7) : blend(tint, 0x19100b, clamp(noise(p[0] * 55 + s, p[1] * 70, p[2] * 90) * 2 + .02)) })
  for (let i = 0; i < 4; i++) { const a = i * 1.7; m.tube([[-len / 2, r, pts[0][2]], [-len / 2 - .006, r + Math.sin(a) * .003, pts[0][2] + Math.cos(a) * .004], [-len / 2 - m.r.range(.01, .018), r + Math.sin(a) * .005, pts[0][2] + Math.cos(a) * .007]], v => .0018 * (1 - .4 * v), { skin: 'root', tint: 0x4a3c20, seg: 6, steps: 3 }) }
  for (let i = 0; i < 5; i++) { const k = 1 + i, p = pts[k], e = i & 1 ? 1 : -1; m.tube([[p[0], p[1], p[2] + e * r * .5], [p[0] + .008, p[1] * .7, p[2] + e * (r + .004)], [p[0] + .02, .002, p[2] + e * (r + .007)]], v => .0009 * (1 - .7 * v), { skin: 'root', tint: shade(tint, .7), seg: 5, steps: 3 }) }
}
/** Open mussel on its back shell: beak towards -X, hinge towards -Z. */
function openMussel(m, open = .9, meat = 0xe08a34) {
  const A = .027, B = .0135, D = .0095, edge = a => { const c = Math.cos(a), t = (1 + c) / 2; return [A * c, B * Math.sin(a) * (.3 + .7 * t ** .7) * (Math.sin(a) < 0 ? .72 : 1.12)] }
  const valve = (e, inner) => m.sheet({ nu: 34, nv: 10, flip: e < 0 !== inner, skin: inner ? 'icing' : 'berry', tint: (u, v) => inner ? v > .86 ? 0x2a3152 : blend(0xdfe3ea, 0x8d9cc0, v * v) : blend(0x20253f, 0x5a5f7a, .35 * Math.max(0, Math.sin(v * 34)) + (v < .2 ? .3 : 0)), f: (u, v) => { const [x, z] = edge(u * TAU); return [x * v - A * .3 * (1 - v), e * (D * (1 - v ** 2.3) - (inner ? .0009 : 0)), z * v] } })
  m.at([0, D, 0], () => {
    valve(-1, false); valve(-1, true)
    m.at([0, 0, -B * .55], { rx: -open }, () => m.at([0, .0004, B * .55], () => { valve(1, false); valve(1, true) }))
    m.at([.002, -.001, .001], () => { m.ball([.0195, .004, .0105], { skin: 'yolk', tint: shade(meat, .62), warp: .22, freq: 3, seg: 20 }); m.at([-.001, .0035, 0], () => m.ball([.0145, .0052, .0072], { skin: 'yolk', tint: meat, warp: .25, freq: 2.4, seg: 20 })); m.at([.007, .0062, .002], { ry: .5 }, () => m.ball([.0052, .0018, .0016], { skin: 'yolk', tint: 0x9a5224, seg: 10 })) })
  })
}
/** Strip of lean meat thrown over a pole that runs along X. */
const strip = (m, front, back, w, tint) => { const s = m.r() * 90, R = .0062, arc = Math.PI * R / 2, L = front + back + 2 * arc
  m.sheet({ nu: 22, nv: 60, skin: 'roast', heat: .55, tint: (u, v, p) => { const k = noise(p[0] * 330 + s, v * 3, 1); return k > .3 ? blend(tint, 0xc08a5c, (k - .3) * 2) : blend(tint, 0x240a06, clamp(-k * 1.3)) }, f: (u, v) => { const d = v * L - back - arc, e = Math.sign(d) || 1, t = Math.max(0, Math.abs(d) - arc), a = clamp(d / arc, -1, 1) * Math.PI / 2, side = u < .5 ? 1 : -1, c = Math.cos(u * TAU), tail = Math.min(v, 1 - v) * L, end = Math.sqrt(clamp(tail / .0035)) * (.72 + .28 * smooth(0, .016, tail)), slant = c * .012 * noise(s, e * 3, 2) * smooth(.03, 0, tail), hw = w * end * (1 + .34 * noise(v * L * 45 + s, side, 1) + .1 * noise(v * L * 160 + s, side, 4)), cup = t * .05 * Math.sin(t * 60 + s), n = R + .0011 * end * Math.sin(u * TAU) + c * c * .0028 * Math.min(1, t * 40) * Math.sin(t * 45 + s * 2), x = c * hw + .05 * t * noise(s, e, 1) * 1.4; return [x + c * cup * .2, Math.cos(a) * n - t + slant, Math.sin(a) * n + e * Math.min(.002, t * .05)] } }) }
/** Fish on its side, head towards -X, back towards -Z. Shares are of the body length. */
function plateFish(m, { len = .2, deep = .3, thick = .15, back = 0x6e5a34, belly = 0xdcc08a, side = 0xb08a4e, slashes = 3, barbels = false, char = .5, blunt = 0 } = {}) {
  const s = m.r() * 90, B = len * .82, prof = (Q, v) => { const t = clamp(v) * 10, i = Math.min(9, Math.floor(t)), a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[i + 1], d = Q[Math.min(10, i + 2)], f = t - i; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3) }
  const U = [.1 + blunt * .16, .5 + blunt * .24, .8 + blunt * .14, .96, 1, .97, .87, .71, .53, .37, .33], V = [.08, .42, .7, .86, .92, .9, .79, .6, .42, .32, .3], T = [.12, .62, .92, 1, 1, .93, .8, .62, .44, .28, .12], hh = B * deep / 2 * 1.04, th = B * thick
  const cutAt = (v, c) => { let k = 0; for (let i = 0; i < slashes; i++) k = Math.max(k, Math.exp(-(((v - .4 - i * .135 - .03 * c) / .0105) ** 2)) * smooth(1, .72, Math.abs(c))); return k }
  const S = (a, v, g = 0) => { const c = Math.cos(a), q = Math.sin(a), h = hh * prof(c < 0 ? U : V, v), gv = .235 - .035 * c * c, gill = q > 0 ? .07 * smooth(gv - .05, gv - .008, v) * smooth(gv + .008, gv, v) : 0, w = th * prof(T, v) * (1 + gill - (q > 0 ? .3 * cutAt(v, c) : 0)); return [(v - .5) * B, th * .72 + g + (q > 0 ? q ** .85 : -Math.abs(q) * .7) * w + .004 * noise(v * 3 + s, 0, 0) * v, c * h * (1 + .02 * noise(v * 6 + s, c, 1)) + hh * .22 * Math.sin(v * 2.6 + .3)] }
  m.sheet({ nu: 44, nv: 116, flip: false, skin: 'skin', heat: .55, f: (u, v) => S(u * TAU, v), tint: (u, v, p) => { const c = Math.cos(u * TAU), q = Math.sin(u * TAU), k = q > 0 ? cutAt(v, c) : 0, base = blend(blend(side, back, smooth(.05, -.85, c)), belly, smooth(.25, .9, c)), gv = .235 - .035 * c * c, burnt = blend(q > 0 && Math.abs(v - gv - .006) < .007 && c > -.8 ? shade(base, .45) : base, 0x2a1408, char * clamp(noise(p[0] * 42 + s, p[2] * 42, 3) * 2 + .1) * smooth(.1, .6, q)); return k > .12 ? k > .62 ? 0xecd6ae : blend(burnt, 0x3a1c0c, .55) : v < .2 ? shade(burnt, .82) : burnt } })
  const fin = (o) => m.sheet({ nu: 30, nv: 4, wrap: false, skin: 'skin', tint: (u, v) => blend(shade(back, .8), 0x20100a, .5 * v + .25 * Math.sin(u * 90)), ...o }), y = th * .72
  fin({ f: (u, v) => { const t = .3 + .5 * u, p = S(Math.PI, t), h = hh * .52 * Math.sin(Math.PI * (u * .82 + .13)) ** .7 * (1 - .22 * Math.abs(Math.sin(u * 30)) * v); return [p[0] + v * h * .75, y - v * h * .18, p[2] + .002 - v * h] } })
  fin({ nu: 14, f: (u, v) => { const t = .62 + .19 * u, p = S(0, t), h = hh * .44 * Math.sin(Math.PI * (u * .8 + .15)); return [p[0] + v * h * .8, y - v * h * .3, p[2] - .002 + v * h] } })
  fin({ nu: 26, nv: 8, f: (u, v) => { const e = u * 2 - 1, p = S(0, 1), z0 = hh * .22 * Math.sin(2.9), f = v * len * .2; return [B * .485 + f * (.66 + .34 * Math.abs(e) ** 1.4), y * (1 - .55 * v) + .0009 * Math.sin(u * 60) * v, z0 + e * (hh * .3 + f * .62)] } })
  m.at(S(1.15, .29, .0012), { ry: -.25, rz: -.12 }, () => m.leaf({ skin: 'skin', tint: shade(side, .62), len: B * .17, wid: hh * .2, tip: .4, curl: .1, nu: 6, nv: 8 }))
  m.at(S(.55, .33, .0008), { ry: -.6, rz: -.25 }, () => m.leaf({ skin: 'skin', tint: shade(side, .55), len: B * .13, wid: hh * .15, curl: -.1, nu: 5, nv: 7 }))
  const eye = S(1.78, .118), R = B * .024; m.at([eye[0], eye[1] - R * .22, eye[2]], { rx: -.1, rz: .3 }, () => { m.ball([R, R * .5, R], { skin: 'white', tint: 0xb3a684, seg: 18, warp: 0 }); m.at([0, R * .34, 0], () => m.ball([R * .5, R * .24, R * .5], { skin: 'white', tint: 0x6b6250, seg: 12, warp: 0 })) })
  m.tube([.002, .03, .06, .085].map(v => S(1.2 - v * 3, v, .0002)), B * .0042, { skin: 'skin', tint: 0x2a140a, seg: 6 })
  if (barbels) for (const e of [0, 1]) { const p = S(.35, .05); m.tube([p, [p[0] + .008, p[1] * .7, p[2] + .007 + e * .002], [p[0] + .02, .002, p[2] + .012 + e * .006], [p[0] + .03, .0012, p[2] + .01 + e * .008]], v => .0011 * (1 - .5 * v), { skin: 'skin', tint: 0xe0a07a, seg: 6 }) }
  return S
}
/** Honey that pools on a round top of radius r and runs over its edge. */
const overrun = (m, { r = .04, y = 0, drop = .02, spread = .9, t = .0016, tint = 0xc27a14, wall = () => r, runs = 4, bev = .0045 }) => { const s = m.r() * 90
  m.sheet({ nu: 96, nv: 26, skin: 'honey', tint, f: (u, v) => { const a = u * TAU, n = noise(Math.cos(a) * 1.3 + s, Math.sin(a) * 1.3, 0), go = smooth(.25, 1, Math.sin(a * runs + 1.6 * Math.sin(a + s))), L = r * (spread + .22 * n) + go * (r * (1.02 - spread) + drop * (.55 + .45 * Math.sin(a * 2 + s))), d = v * L, lip = t * Math.sqrt(clamp((1 - v) * 7)), over = d - r, q = clamp(over / (bev * Math.PI / 2)) * Math.PI / 2; if (over <= 0) return [Math.cos(a) * d, y + lip, Math.sin(a) * d]; const Y = -bev * (1 - Math.cos(q)) - Math.max(0, over - bev * Math.PI / 2), R = q < 1.57 ? r + bev * Math.sin(q) : wall(Y); return [Math.cos(a) * (R + lip * Math.sin(q)), y + Y + lip * Math.cos(q), Math.sin(a) * (R + lip * Math.sin(q))] } }) }

/** Roast duck on its back: long keel, folded wings, legs tied. */
function duck(m) { const s = m.r() * 90, o = { skin: 'skin', tint: (u, v, p) => blend(0xb4622a, 0x5a260c, clamp(noise(p[0] * 26 + s, p[1] * 30, p[2] * 30) * 1.5 + .12)) }
  m.at([0, .046, 0], () => {
    m.ball([.112, .049, .06], { ...o, warp: .05, seg: 54, heat: (u, v, p) => clamp(.55 + p[1] * 9), shape: q => { const k = q[0] / .112; q[1] *= 1 - .12 * k; q[2] *= 1 + .1 * k - .2 * k * k; if (q[1] > 0) q[1] += .006 * Math.exp(-((q[2] / .017) ** 2)) * (1 - k * k); if (q[1] < -.043) q[1] = -.043 + (q[1] + .043) * .2; return q } })
    for (const e of [-1, 1]) {
      m.at([.042, -.004, e * .047], { ry: e * .22, rz: .2 }, () => m.ball([.045, .03, .022], { ...o, warp: .07, seg: 30 }))
      m.tube([[.05, -.002, e * .05], [.082, .012, e * .044], [.108, .017, e * .029], [.128, .019, e * .0135]], v => .0205 - .0125 * smooth(.1, .75, v), { ...o, seg: 20, steps: 8 })
      m.at([.137, .0195, e * .009], { ry: e * .7 }, () => bone(m, .017, .0054, 0xb89a68))
      m.at([-.052, .004, e * .0545], { ry: e * -.12, rz: -.42 }, () => m.ball([.033, .0145, .012], { ...o, warp: .08, seg: 24 }))
      m.at([-.043, -.0125, e * .062], { ry: e * .1, rz: .24 }, () => m.ball([.034, .0098, .0085], { ...o, warp: .08, seg: 22, shape: q => { q[1] *= 1 - q[0] * 9; return q } }))
      m.at([-.012, -.008, e * .0635], { ry: e * .3, rz: .5 }, () => m.ball([.017, .0052, .004], { ...o, seg: 16 }))
    }
    for (let k = 0; k < 3; k++) m.tube(Array.from({ length: 12 }, (_, j) => { const a = j / 12 * TAU; return [.119 + k * .0026, .0185 + Math.cos(a) * .0105, Math.sin(a) * .025] }), .0012, { closed: true, skin: 'root', tint: 0xcdb27c, seg: 6, steps: 3 })
    m.at([.104, .006, 0], { rz: .5 }, () => m.ball([.02, .011, .014], { ...o, warp: .12, seg: 20 }))
    m.at([-.108, .004, 0], () => m.ball([.013, .012, .014], { ...o, warp: .25, seg: 18 }))
  }) }

const thyme = m => { m.tube([[-.028, .001, 0], [0, .003, .002], [.028, .001, -.002]], .0008, { skin: 'herb', tint: 0x6a5a34, seg: 6 }); for (let k = 0; k < 18; k++) { const v = k / 17; m.at([-.024 + v * .052, .002, .002 * Math.sin(v * 3)], { ry: (k & 1 ? 1 : -1) * 1 - .1, rz: m.r.range(0, .6) }, () => m.leaf({ skin: 'herb', tint: shade(0x5f7d3c, m.r.range(.8, 1.25)), len: .0085, wid: .002, nu: 4, nv: 5, curl: .3 })) } }

export default function antiquity(D) {
  let dish = menu(D, 'europe')
  dish('firehaunch', 'Keule vom Feuer', 'Haunch from the fire', 'main', -40000, m => {
    const b = slab(m, .33, .24, .02)
    m.item('haunch', 'meat', () => m.at([-.035, b.y - .001, -.018], { ry: -.42 }, () => haunch(m)))
    for (let i = 0; i < 3; i++) m.piece('slice', 'meat', () => m.at([.094 - i * .027, b.y + .0012 + i * .0035, .062 + i * .008], { ry: .3 + i * .35, rz: i ? .13 : 0 }, () => P.slice(m, { wid: .066, h: .05, thick: .007, face: { skin: 'meat', tint: (u, v, p) => doneness(v, p[0], p[2]) }, rim: { skin: 'roast', tint: 0x4a1f0d }, wave: .8 })))
    ware(m, () => m.at([.11, b.y + .003, -.045], { ry: 1.1, rz: .04 }, () => m.ball([.036, .0042, .0125], { pow: 1.7, warp: .3, freq: 3.4, skin: 'salt', tint: 0x4d4a49, seg: 26 })))
  }, { size: .2, hot: true })
  dish('marrowbones', 'Markknochen', 'Roasted marrow bones', 'main', -400000, m => {
    const b = slab(m, .21, .165, .017)
    m.piece('bone', 'cured', () => m.at([-.004, b.y - .008, -.034], { ry: .12 }, () => splitBone(m, .145)))
    m.piece('bone', 'cured', () => m.at([.004, b.y - .008, .012], { ry: Math.PI + .1 }, () => splitBone(m, .135, .0155)))
    m.piece('bone', 'cured', () => m.at([-.032, b.y + .0014, .054], { ry: -.18 }, () => bone(m, .082, .0098, 0xcfb488)))
    ware(m, () => m.at([.052, b.y + .017, .054], { ry: .5 }, () => m.ball([.025, .018, .021], { skin: 'stone', grain: 3, tint: 0x8f8880, warp: .08, seg: 28 })))
  }, { size: .11, hot: true })
  dish('foragedberries', 'Gesammelte Beeren', 'Foraged berries', 'sweet', -100000, m => {
    const vein = (u, v) => blend(0x47742a, 0xb7cf86, Math.abs(u - .5) < .035 ? .8 : Math.abs(((v * 7 + Math.abs(u - .5) * 5) % 1) - .5) < .07 ? .4 : 0)
    m.item('leaves', 'leaf', () => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .3; m.at([-Math.cos(a) * .03, .0008 + i * .0012, -Math.sin(a) * .03], { ry: -a }, () => m.leaf({ len: .115, wid: .034, tip: .15, curl: .07, fold: .1, ruffle: .0035, waves: 4, nu: 22, nv: 40, tint: vein })) } })
    m.item('black', 'berry', () => m.at([-.024, .009, .004], () => P.berries(m, 18, { r: .028, size: .0084, kind: 'black' })))
    m.item('red', 'berry', () => m.at([.028, .009, -.016], () => P.berries(m, 17, { r: .025, size: .0084, kind: 'rasp', tint: 0xb41c38 })))
    m.item('blue', 'berry', () => m.at([.018, .009, .031], () => P.berries(m, 42, { r: .024, size: .0056, kind: 'blue' })))
  }, { size: .09 })
  dish('wildroots', 'Wurzeln aus der Glut', 'Roots from the embers', 'main', -100000, m => {
    const b = slab(m, .23, .17, .015, 0x847a6f, .8)
    coals(m, [[-.078, -.045, .007], [.07, -.052, .008], [.088, -.03, .0055], [-.085, .035, .006], [.04, -.058, .005], [.082, .05, .0055]], b.y)
    m.item('roots', 'root', () => {
      const R = [[-.008, -.044, .14, .0095, 0x8a6238, .1], [.012, -.024, .15, .0088, 0xb08a58, 3.05], [-.004, -.004, .13, .0105, 0x6b4a2c, -.12], [.006, .036, .15, .0098, 0x9a744a, .16]]
      for (const [x, z, len, r, tint, ry] of R) m.at([x, b.y, z], { ry }, () => wildroot(m, { len, r, tint }))
      m.at([.002, b.y + .012, .014], { ry: 3.35, rz: -.03 }, () => wildroot(m, { len: .145, r: .0125, tint: 0x7d5a34, slit: true }))
      for (const [x, z, r] of [[-.066, .05, .0135], [-.036, .058, .011], [.078, .016, .012]]) m.at([x, b.y + r * .82, z], { ry: x * 90 }, () => { const s = m.r() * 90; m.ball([r * 1.25, r * .88, r], { skin: 'root', warp: .3, freq: 1.9, seg: 26, tint: (u, v, p) => blend(0x7d5a34, 0x1d120c, clamp(noise(p[0] * 110 + s, p[1] * 110, p[2] * 110) * 1.8)) }) })
    })
  }, { size: .115, hot: true })
  dish('firemussels', 'Muscheln vom heißen Stein', 'Mussels off a hot stone', 'main', -160000, m => {
    const b = slab(m, .22, .19, .018, 0x847a6f, .7)
    coals(m, [[-.092, .02, .006], [.088, -.04, .007], [.09, .036, .005]], b.y)
    m.item('mussels', 'fish', () => { const put = (x, z, y, ry, rz = 0) => m.at([x, b.y + y - .0004, z], { ry, rz, rx: m.r.range(-.08, .14) }, () => openMussel(m, m.r.range(.75, 1.15), m.r.pick([0xe08a34, 0xe89a48, 0xd87a2c])))
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; put(Math.cos(a) * .062, Math.sin(a) * .053, 0, -a + m.r.range(-.7, .7) + (i % 3 ? 0 : 2.6)) }
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .7; put(Math.cos(a) * .024, Math.sin(a) * .021, .004, -a + 1.1, .1) }
      put(.004, -.004, .017, .5) })
  }, { size: .115, hot: true })
  dish('driedmeat', 'Trockenfleisch', 'Wind-dried meat', 'snack', -40000, m => {
    const rod = { skin: 'wood', tint: 0x7a5a3a, seg: 14 }
    ware(m, () => {
      for (const e of [-1, 1]) { for (const z of [-1, 1]) m.tube([[e * .118, .003, z * .05], [e * .113, .06, z * .0225], [e * .11, .107, z * .001], [e * .107, .152, z * -.021]], v => .0056 - .0012 * v, { ...rod, tint: z > 0 ? 0x7a5a3a : 0x66492e })
        for (let k = 0; k < 4; k++) m.tube(Array.from({ length: 10 }, (_, j) => { const a = j / 10 * TAU; return [e * .11 + Math.cos(a) * .0072, .1035 + k * .0024 + .001 * Math.sin(a * 2 + k), Math.sin(a) * .0098] }), .0013, { closed: true, skin: 'root', tint: 0xb79a68, seg: 6, steps: 3 }) }
      m.tube([[-.148, .1235, .001], [-.05, .1215, -.001], [.05, .1225, .001], [.148, .1245, 0]], .0052, rod)
    })
    m.item('meat', 'cured', () => { for (let i = 0; i < 9; i++) m.at([-.084 + i * .021, .1222, 0], { ry: m.r.range(-.16, .16) }, () => strip(m, m.r.range(.058, .092), m.r.range(.045, .08), m.r.range(.0078, .0096), m.r.pick([0x7a2a1a, 0x8a3420, 0x651f14]))) })
  }, { size: .15 })

  dish = menu(D, 'africa')
  dish('emmerbread', 'Emmerbrot in Kegelform', 'Conical emmer loaves', 'bread', -3000, m => {
    const b = W.board(m, .24, .19, 'wood', { h: .012 }), H = .1, prof = [[0, 0], [.027, 0], [.0325, .004], [.0325, .012], [.0265, .045], [.0185, .075], [.0115, .092], [.005, .0985], [0, H]]
    const look = s => ({ skin: 'crust', heat: (u, v, p) => .45 + .5 * p[1] / H, tint: (u, v, p) => { return blend(blend(0xd9a560, 0xa8642c, smooth(.01, .1, p[1])), 0xf0dcb4, clamp(noise(p[0] * 60 + s, p[1] * 60, p[2] * 60) * 1.2 - .1) * .6) } })
    const loaf = () => m.lathe(prof, { ...look(m.r() * 90), wobble: .09, seg: 52, steps: 5 })
    for (const [x, z, k] of [[-.072, -.03, 1], [-.012, -.05, 1.08], [.05, -.04, .97]]) m.piece('bread', 'bread', () => m.at([x, b.y, z], { s: k, rz: m.r.range(-.03, .03) }, loaf))
    m.piece('bread', 'bread', () => m.at([.05, b.y + .0305, .006], { ry: Math.PI + .3, rx: -Math.PI / 2 - .31, s: .95 }, () => {
      m.lathe(prof, { ...look(3), seg: 60, steps: 5, a0: Math.PI, a1: TAU }); const C = curve(prof.slice(1), 40)
      m.sheet({ nu: 40, nv: 40, wrap: false, skin: 'crumb', ...P.crumb((u, v, p) => blend(0xd8a868, 0xe8c48c, .5 + .8 * noise(p[0] * 60, p[1] * 60, 2)), (u, v) => Math.max(Math.abs(u * 2 - 1), v, 1 - v * 3), 0x9a5e2c), f: (u, v) => { const [r, y] = C[Math.round(v * 40)]; return [(u * 2 - 1) * r, y, .0012 * noise(u * r * 260, y * 130, 6)] } }) }))
    m.piece('bread', 'bread', () => m.at([.004, b.y + .0312, .052], { rz: Math.PI / 2 - .235, ry: .22 }, loaf))
  }, { size: .13 })
  dish('nilebeer', 'Ägyptisches Bier', 'Egyptian beer', 'drink', -1500, m => {
    const g = { skin: 'glaze' }, N = 9
    ware(m, () => {
      m.at([.03, 0, .016], () => m.lathe([[0, .004], [.02, .001], [.0235, .003], [.0085, .014], [.0075, .024], [.017, .036], [.0275, .054], [.034, .078], [.0375, .094], [.036, .0945], [.032, .078], [.025, .056], [.012, .041], [0, .039]], { ...g, seg: 144, steps: 7, tint: (u, v, p) => { const y = (p[1] - .03) / .062; if (v > .63 || y < 0) return v > .59 && v < .66 ? 0x14323c : 0x2b9aa0; const t = u * N * 2, line = (q, top, w) => { const d = Math.abs(((q % 1) + 1) % 1 - .5), e = w * Math.sqrt(Math.max(0, 1 - (y / top) ** 2.4)); return y < top ? 1 - smooth(.03, .085, Math.abs(d - e)) : 0 }; return blend(0x2fa6aa, 0x0e2830, Math.max(line(t / 2, .93, .45), line(t / 2 + .5, .8, .26), line(t / 2, .55, .14))) } }))
      m.at([-.052, 0, -.022], () => { m.lathe([[.021, 0], [.031, .001], [.031, .014], [.026, .021], [.0205, .021], [.02, .01], [.021, 0]], { skin: 'clay', tint: 0x9a5a38, seg: 44 }); m.lathe([[0, .006], [.012, .009], [.028, .028], [.041, .064], [.0445, .098], [.036, .128], [.0245, .142], [.0255, .151], [.029, .155], [.025, .156], [.0215, .149], [.0215, .14], [0, .135]], { skin: 'clay', tint: (u, v, p) => Math.abs(p[1] - .118) < .0032 ? 0xe6d6b4 : 0xa8553a, wobble: .02, seg: 56, steps: 6 }) })
    })
    m.item('foam', 'drink', () => { m.at([.03, 0, .016], () => m.lathe([[0, .0905], [.016, .0908], [.031, .0898], [.0358, .0885]], { flip: false, skin: 'foam', tint: 0xcfae70, wobble: .02, seg: 40 })); m.at([-.052, 0, -.022], () => m.lathe([[0, .1475], [.014, .1475], [.0222, .146]], { flip: false, skin: 'foam', tint: 0xc09a58, seg: 30 })) })
  }, { size: .085 })
  dish('roastduck', 'Ente mit Lauch', 'Duck with leeks', 'main', -2500, m => {
    const b = W.plate(m, .185, 'clay')
    const leek = (len, r) => { m.tube([[-len / 2, r, 0], [-len * .2, r, m.r.range(-.003, .003)], [len * .3, r * .9, m.r.range(-.004, .004)], [len / 2, r * .6, 0]], v => r * (1 + .12 * smooth(.1, 0, v)), { skin: 'boiled', seg: 16, squash: .9, tint: (u, v) => blend(blend(0xf4eed4, 0x86a552, smooth(.3, .75, v)), 0x5a3414, .45 * Math.max(0, noise(v * 9, u * 4, 2)) + .12 * (Math.sin(u * TAU * 5) > .4)) }); for (const e of [-1, 0, 1]) m.at([len * .42, r, 0], { ry: -e * .22, rz: -.08 }, () => m.leaf({ tint: 0x6d8f3c, len: .034, wid: .0055, tip: .2, curl: -.12, nu: 5, nv: 8 })) }
    m.item('leeks', 'cooked', () => { for (let i = 0; i < 4; i++) m.at([-.002 + (i & 1) * .012, b.y + (i === 1 ? .009 : .0008), .074 + i * .0085 - (i === 1 ? .003 : 0) - (i > 1 ? .006 : 0)], { ry: m.r.range(-.05, .05) }, () => leek(.135, .0072)); for (let i = 0; i < 3; i++) m.at([0, b.y + .0008, -.072 - i * .012], { ry: m.r.range(-.06, .06) }, () => leek(.13, .0068)) })
    m.item('duck', 'meat', () => m.at([-.012, b.y - .002, -.002], { ry: .12 }, () => duck(m)))
    for (const [x, z] of [[-.098, .042], [-.108, .008], [.1, .046], [.108, -.03]]) m.piece('onion', 'cooked', () => m.at([x, b.y + .001, z], { ry: x * 70 }, () => { m.ball([.0165, .013, .0165], { skin: 'peel', tint: 0xb87a3a, seg: 24, warp: .05, shape: q => { q[1] = Math.min(q[1], .003) + .0125; return q } }); m.sheet({ nu: 30, nv: 14, skin: 'kraut', tint: (u, v) => blend(Math.sin(v * 26) > .1 ? 0xf0dcb0 : 0xc99a5c, 0x5a2c10, .35 * v), f: (u, v) => [Math.cos(u * TAU) * .0162 * v, .0162 + .0007 * Math.sin(v * 26), Math.sin(u * TAU) * .0162 * v] }) }))
  }, { size: .185, hot: true })
  dish('dates', 'Datteln', 'Dates', 'sweet', -6000, m => {
    const b = W.bowl(m, .07, .036, 'clay')
    m.item('dates', 'dried', () => m.heap(40, { r: .05, size: .0095, floor: (x, z) => b.floor(x, z) + .0015, tall: 1.05 }, (i, p) => m.at([p.x, p.y, p.z], { ry: p.a, rz: m.r.range(-.18, .18) }, () => { const s = m.r() * 90, c = m.r.pick([0x6e3214, 0x8a4a1e, 0x552612, 0x7a3a18]); m.ball([.0172, .0077, .0082], { pow: 2.25, skin: 'sausage', tint: (u, v, q) => blend(c, 0x2a1008, clamp(.3 * Math.sin(Math.atan2(q[2], q[1]) * 9 + q[0] * 90 + s))), seg: 26, warp: .1, freq: 2, shape: q => { const a = Math.atan2(q[2], q[1]), k = 1 + .085 * noise(Math.cos(a) * 3.2 + s, Math.sin(a) * 3.2, q[0] * 70) + .025 * Math.sin(a * 7 + q[0] * 160 + s); q[1] *= k; q[2] *= k; return q } }); m.at([-.0165, 0, 0], { rz: Math.PI / 2 }, () => m.lathe([[0, .0016], [.0013, .0014], [.0026, 0], [.0028, -.0012], [0, -.0012]], { skin: 'root', tint: 0xc0a068, seg: 10, steps: 2 })) })))
  }, { size: .075 })
  dish('nilefish', 'Gewürzter Nilfisch', 'Spiced Nile perch', 'main', -4000, m => {
    const b = W.plate(m, .175, 'clay'); let S
    m.item('leaves', 'leaf', () => { for (let i = 0; i < 7; i++) m.at([-.075 + i * .024, b.y + .0006, .012 + (i & 1 ? .022 : -.05)], { ry: (i & 1 ? -1.3 : 1.2) + m.r.range(-.3, .3) }, () => m.leaf({ len: .055, wid: .013, tint: 0x5f8434, curl: .1, ruffle: .003, waves: 3, tip: .3 })) })
    m.piece('fish', 'fish', () => m.at([-.004, b.y + .001, 0], { ry: .1 }, () => { S = plateFish(m, { len: .235, deep: .42, thick: .12, back: 0x5c4522, side: 0xa67432, belly: 0xd9b070, char: .6 }) }))
    m.item('spice', 'dried', () => m.at([-.004, b.y + .001, 0], { ry: .1 }, () => { for (let i = 0; i < 130; i++) { const v = m.r.range(.27, .92), a = m.r.range(.35, 2.8); m.at(S(a, v, .0003), { ry: m.r() * 6 }, () => m.ball([.0019, .0007, .0008], { skin: 'seed', tint: m.r.pick([0x7a5424, 0x3f2812, 0xa87a3a]), seg: 6, warp: 0 })) } }))
    m.item('onion', 'cooked', () => { for (const [x, z, y, r] of [[-.058, .062, .002, .0155], [-.035, .072, .0035, .014], [.052, .058, .002, .015], [.07, .042, .0035, .0125], [.01, .078, .002, .0135], [.03, -.074, .002, .015], [-.03, -.068, .002, .014]]) m.at([x, b.y + y, z], { ry: x * 90, rx: .1, rz: x }, () => { const s = m.r() * 9; for (const k of [1, .66, .34]) { const ox = m.r.range(-.0022, .0022), oz = m.r.range(-.0022, .0022); m.tube(Array.from({ length: 12 }, (_, j) => { const a = j / 12 * TAU, q = r * k * (1 + .07 * noise(Math.cos(a) + s, Math.sin(a), k)); return [Math.cos(a) * q + ox * (1 - k), .0005, Math.sin(a) * q + oz * (1 - k)] }), .001, { closed: true, skin: 'kraut', tint: blend(0xf6ead0, 0xb06a6a, k === 1 ? .35 : .08), seg: 8, steps: 3, squash: 2.1 }) } }) })
  }, { size: .18, hot: true })
  dish('tigernutcakes', 'Erdmandelkegel mit Honig', 'Tiger nut cones with honey', 'sweet', -1450, m => {
    const b = W.plate(m, .12, 'faience'), H = .046, prof = [[0, 0], [.0145, 0], [.0162, .003], [.0125, .02], [.0072, .037], [.0035, .0445], [0, H]], R = y => { for (let i = 2; i < 6; i++) if (y <= prof[i + 1][1]) return mix(prof[i][0], prof[i + 1][0], (y - prof[i][1]) / (prof[i + 1][1] - prof[i][1])); return 0 }
    const cone = k => m.piece('cake', 'rusk', () => m.at([0, b.y, 0], { s: k, ry: m.r() * 6 }, () => { m.lathe(prof, { skin: 'mince', tint: (u, v, p) => blend(0xd49c56, 0x9a6430, clamp(noise(p[0] * 110, p[1] * 110, p[2] * 110) + .2)), wobble: .05, seg: 34, steps: 6 }) }))
    const glaze = k => m.item('honey', 'honey', () => m.at([0, b.y, 0], { s: k }, () => { const s = m.r() * 9; m.sheet({ nu: 44, nv: 28, skin: 'honey', tint: 0x96500a, f: (u, v) => { const a = u * TAU, dip = H * (.42 + .16 * Math.sin(a * 3 + s) + .2 * Math.max(0, Math.sin(a * 2 + s * 2))), y = H - dip * v, r = R(y) + .0011 * Math.sqrt(clamp((1 - v) * 6)); return [Math.cos(a) * r * Math.sqrt(Math.min(1, v * 6)), y + .0014 * (1 - v), Math.sin(a) * r * Math.sqrt(Math.min(1, v * 6))] } }) }))
    ring(m, 6, .042, i => { const k = 1 + .05 * (i & 1); cone(k); glaze(k) }); cone(1.14); glaze(1.14)
    m.item('honey', 'honey', () => m.at([0, b.y - .0004, 0], () => P.pool(m, { r: .058, h: .0015, skin: 'honey', tint: 0xb8740f, lump: .22 })))
    m.item('nuts', 'dried', () => { for (let i = 0; i < 15; i++) { const a = i * 2.4 + m.r() * .4, r = .064 + .005 * (i % 2); m.at([Math.cos(a) * r, b.y + .004, Math.sin(a) * r], { ry: m.r() * 6 }, () => { const s = m.r() * 9; m.ball([.0062, .0045, .0047], { skin: 'nut', tint: 0x9c6c3a, seg: 14, warp: .16, shape: q => { const k = 1 + .06 * Math.sin(q[0] * 2600 + s); return [q[0], q[1] * k, q[2] * k] } }) }) } })
  }, { size: .12 })
  dish('melon', 'Wassermelone', 'Watermelon', 'sweet', -2000, m => {
    const b = W.board(m, .31, .21, 'wood', { h: .014 }), rindOf = (a, y) => blend(0xa9bf72, 0x2c5526, clamp(.5 + 1.9 * Math.sin(a * 10 + 1.2 * Math.sin(y * 90) + .5 * Math.sin(y * 210 + a * 7))))
    const flesh = (v, x, z) => v > .965 ? 0x4f7a34 : v > .885 ? blend(0xf2f0d0, 0xc9dba0, (v - .885) * 11) : v > .8 ? blend(0xe25a58, 0xf2e6cc, (v - .8) * 11) : blend(0xd9363a, 0xe85a58, .5 + noise(x * 60, z * 60, 1))
    const pip = () => m.ball([.0036, .0012, .0021], { skin: 'seed', tint: 0x20120c, seg: 9, warp: 0, shape: q => { q[2] *= 1 - q[0] * 90; return q } })
    m.item('melon', 'fruit', () => m.at([-.075, b.y - .001, -.03], { ry: .3 }, () => { const R = .071
      m.at([0, R * .93, 0], { rx: .62, rz: -.12 }, () => {
        m.sheet({ nu: 110, nv: 30, skin: 'peel', tint: (u, v, p) => rindOf(u * TAU, p[1]), flip: true, f: (u, v) => { const a = u * TAU, h = (.5 + v * .5) * Math.PI; return [Math.cos(a) * Math.sin(h) * R, Math.cos(h) * R, Math.sin(a) * Math.sin(h) * R] } })
        m.sheet({ nu: 80, nv: 30, skin: 'pulp', tint: (u, v, p) => flesh(v, p[0], p[2]), f: (u, v) => [Math.cos(u * TAU) * R * v, .0012 * noise(Math.cos(u * TAU) * v * 5, Math.sin(u * TAU) * v * 5, 1) * (1 - v), Math.sin(u * TAU) * R * v] })
        for (let i = 0; i < 34; i++) { const a = i * TAU / 34 * 5 + m.r.range(-.1, .1), d = R * (.38 + .27 * (i % 3) / 2 + .05 * m.r()); m.at([Math.cos(a) * d, .0006, Math.sin(a) * d], { ry: -a + m.r.range(-.3, .3) }, pip) } }) }))
    // Boats: two cut faces that meet in a ridge over the rind.
    const boat = (R, half) => { m.sheet({ nu: 44, nv: 24, wrap: false, skin: 'peel', flip: true, tint: (u, v, p) => rindOf(u * Math.PI * 1.0 + 1, v * .03), f: (u, v) => { const t = (u - .5) * Math.PI, a = (v * 2 - 1) * half; return [Math.sin(t) * R, R * .97 - Math.cos(t) * Math.cos(a) * R, Math.cos(t) * Math.sin(a) * R] } })
      for (const e of [-1, 1]) { const at = (t, k) => [Math.sin(t) * R * k, R * .97 - Math.cos(t) * Math.cos(half) * R * k, e * Math.cos(t) * Math.sin(half) * R * k]; m.sheet({ nu: 50, nv: 26, wrap: false, skin: 'pulp', flip: e > 0, tint: (u, v, p) => flesh(v, p[0], p[1]), f: (u, v) => at((u - .5) * Math.PI, v) })
        for (let i = 0; i < 9; i++) { const t = -1.2 + i * .3 + m.r.range(-.06, .06); m.at(at(t, .56 + .1 * (i & 1)), { rx: e * (Math.PI / 2 - half) }, () => m.at([0, 0, 0], { ry: Math.PI / 2 - t * e }, pip)) } } }
    m.piece('slice', 'fruit', () => m.at([.066, b.y, -.052], { ry: -.12 }, () => boat(.066, .5)))
    m.piece('slice', 'fruit', () => m.at([.078, b.y, .006], { ry: .1 }, () => boat(.064, .46)))
    m.piece('slice', 'fruit', () => m.at([.03, b.y, .062], { ry: .28 }, () => boat(.062, .44)))
  }, { size: .175 })

  dish = menu(D, 'orient')
  dish('babylonstew', 'Lammeintopf mit Roter Bete', 'Lamb stew with beetroot', 'main', -1800, m => {
    const b = W.bowl(m, .1, .062, 'clay'), f = b.fill(.74)
    m.item('stew', 'soup', () => P.fill(m, f, { skin: 'broth', tint: 0x6a2016 }))
    m.item('lamb', 'meat', () => chunks(m, 13, { r: .064, floor: f.y - .009, size: .0135, tint: [0x7a4630, 0x8c5438, 0x6a3a28], tall: .1, pow: 3.4 }))
    m.item('beet', 'cooked', () => m.heap(15, { r: .066, size: .0105, floor: () => f.y - .005, tall: .1 }, (i, p) => m.at([p.x, p.y - .001, p.z], { ry: p.a, rx: m.r.range(-.4, .4) }, () => m.ball([.0125, .0075, .0095], { pow: 3.4, skin: 'sausage', tint: m.r.pick([0x7a1230, 0x8c1c3c, 0x640e28]), warp: .16, seg: 16 }))))
    m.item('leek', 'cooked', () => strew(m, 12, { r: .064, floor: f.y + .004, tilt: .5 }, () => { for (const k of [1, .55]) m.lathe([[.0046 * k, 0], [.0062 * k, 0], [.0062 * k, .0036], [.0046 * k, .0036]], { hard: true, skin: 'kraut', tint: m.r.pick([0xdfe6ae, 0xb4cc74, 0xeef0cc]), seg: 14 }) }))
    m.item('herbs', 'leaf', () => { P.chopped(m, 60, { r: .062, y: f.y + .006, size: .0026, tint: 0x4d8a2c }); for (const [x, z] of [[.012, .016], [-.024, -.012]]) m.at([x, f.y + .009, z], () => P.sprig(m, { s: 1.1, tint: 0x4a842c })) })
  }, { size: .11, hot: true })
  dish('lentilsoup', 'Linsensuppe', 'Lentil soup', 'soup', -7000, m => {
    const b = W.bowl(m, .085, .055, 'clay'), f = b.fill(.76)
    m.item('soup', 'soup', () => P.fill(m, f, { skin: 'porridge', tint: 0xa8712c, lumps: .0018 }))
    m.item('lentils', 'cooked', () => strew(m, 330, { r: .068, floor: f.y + .0004, tilt: .5 }, () => m.ball([.0036, .0016, .0036], { skin: 'boiled', tint: m.r.pick([0x7d5a26, 0x94662a, 0x5f4a20, 0x86702e]), seg: 9, warp: .05 })))
    m.item('onion', 'cooked', () => m.at([.002, f.y - .001, -.002], () => P.strands(m, 30, { r: .03, h: .01, len: .03, w: .0019, skin: 'fried', tint: 0xa8682a, squash: .4 })))
    m.item('herbs', 'leaf', () => { P.chopped(m, 40, { r: .056, y: f.y + .0035, size: .0024 }); m.at([.006, f.y + .009, .003], () => P.sprig(m, { s: .9 })) })
  }, { size: .09, hot: true })
  dish('strawbeer', 'Bierkrug mit Trinkhalmen', 'Beer jar with drinking reeds', 'drink', -3500, m => {
    const b = W.pot(m, .068, .12, 'clay', { handles: false, belly: 1.16 }), f = b.fill(.88)
    ware(m, () => { for (const [y, r, w] of [[.092, .0688, .0016], [.085, .0722, .0013]]) m.tube(Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * TAU) * r, y, Math.sin(i / 28 * TAU) * r]), w, { closed: true, skin: 'clay', tint: 0x5e2f1e, seg: 7, steps: 3 }) })
    m.item('beer', 'drink', () => { P.fill(m, f, { skin: 'foam', tint: 0xc8a262, lumps: .0026 }); strew(m, 26, { r: .052, floor: f.y + .0016 }, () => m.ball([.0032, .0006, .0011], { skin: 'seed', tint: 0x9a6c34, seg: 6, warp: .1 })) })
    // Reeds stand on the bottom and rest on the rim.
    ware(m, () => { for (const [a, l] of [[.55, .245], [2.5, .225], [4.35, .26]]) { const at = y => { const r = -.012 + (.0655 + .012) * (y - .02) / .1035; return [Math.cos(a) * r, y, Math.sin(a) * r] }, q = .0033; m.tube([at(.02), at(.1), at(.175), at(l)], q, { skin: 'wood', tint: (u, v) => blend(0xd8bd76, 0xa88a48, .5 + .5 * Math.sin(u * 19)), seg: 10, steps: 4 }); for (const y of [.135, .185, .23]) if (y < l - .01) m.along(at(y), at(y + .01).map((c, i) => c - at(y)[i]), () => m.lathe([[q * .9, -.0016], [q * 1.22, 0], [q * .9, .0016]], { skin: 'wood', tint: 0x8a6c38, seg: 10, steps: 2 })); m.along(at(l), at(l + .01).map((c, i) => c - at(l)[i]), () => m.lathe([[0, .0026], [q * .6, .0026]], { hard: true, flip: false, skin: 'wood', tint: 0x33220f, seg: 10 })) } })
  }, { size: .095 })
  dish('pomegranate', 'Granatäpfel', 'Pomegranates', 'sweet', -3000, m => {
    const b = W.plate(m, .12, 'clay'), crown = (y, r) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.at([Math.cos(a) * r, y, Math.sin(a) * r], { ry: -a, rz: 1.1 }, () => m.leaf({ skin: 'peel', tint: 0x9a3a28, len: .0125, wid: .005, curl: -.4, nu: 4, nv: 5 })) } }
    const whole = (x, z, r, t) => m.piece('fruit', 'fruit', () => m.at([x, b.y + r * .92, z], { rz: t, rx: .2 }, () => { const s = m.r() * 9; m.ball([r, r * .93, r], { skin: 'peel', seg: 36, warp: .06, tint: (u, v, p) => blend(0xa82420, 0xd98a4a, clamp(noise(p[0] * 40 + s, p[1] * 40, p[2] * 40) * 1.4 + .1)) }); crown(r * .88, .005) }))
    const aril = () => m.ball([.0034, .0027, .0024], { skin: 'jelly', tint: m.r.pick([0xa80e26, 0xc01e36, 0x8c081c]), seg: 9, warp: .2, pow: 2.5 })
    // Uneven chambers behind thin skins, every seed pointing at the middle.
    const half = (x, z, R, ry, rx) => m.piece('half', 'fruit', () => m.at([x, b.y + R * .84, z], { ry, rx }, () => { const n = 7, W = Array.from({ length: n }, (_, i) => (i + m.r.range(-.26, .26)) / n * TAU), s = m.r() * 90, bend = r => .5 * noise(r / R * 2.4 + s, 1, 1), rimAt = a => .87 + .035 * noise(Math.cos(a) * 3 + s, Math.sin(a) * 3, 2)
      const gap = (a, r) => { let g = 9; for (const w of W) { const d = a - w - bend(r); g = Math.min(g, Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))) } return g * r }
      m.ball([R, R * .87, R], { skin: 'peel', tint: 0xb23026, seg: 36, warp: 0, shape: q => { if (q[1] > 0) q[1] = 0; return q } })
      m.sheet({ nu: 120, nv: 20, skin: 'pulp', tint: (u, v) => { const a = u * TAU; return v > .985 ? 0xa83426 : v > rimAt(a) ? 0xf0d9a4 : blend(0xecd6a0, 0x8a1424, smooth(.0008, .0028, gap(a, v * R))) }, f: (u, v) => { const a = u * TAU, inn = v < rimAt(a); return [Math.cos(a) * R * v, inn ? .0024 - .0044 * smooth(.0006, .0024, gap(a, v * R)) : .0006 * (v < .98 ? 1 : 0), Math.sin(a) * R * v] } })
      for (let i = 0; i < 150; i++) { const a = i * 2.39996 + m.r.range(-.05, .05), r = Math.sqrt((i + .5) / 150) * R * .845; if (r > (rimAt(a) - .05) * R || gap(a, r) < .0019) continue; m.at([Math.cos(a) * r, .0004 + m.r.range(0, .0012), Math.sin(a) * r], { ry: -a + m.r.range(-.35, .35), rz: m.r.range(-.5, .3) }, aril) } }))
    whole(-.036, -.026, .035, .2); whole(.037, -.03, .032, -.25); half(-.02, .036, .0325, .3, .62); half(.043, .03, .031, -.35, .5)
    m.item('seeds', 'berry', () => strew(m, 20, { r: .058, floor: b.y + .0024 }, aril))
  }, { size: .125 })
  dish('mersu', 'Mersu, Dattel und Pistazie', 'Mersu, date and pistachio balls', 'sweet', -1900, m => {
    const b = W.plate(m, .105, 'clay'), R = .0142, ball = () => { m.ball([R, R * .95, R], { skin: 'mince', tint: (u, v, p) => blend(0x7d4a24, 0x51290f, clamp(noise(p[0] * 120, p[1] * 120, p[2] * 120) + .3)), seg: 26, warp: .08 }); for (let k = 0; k < 44; k++) { const y = 1 - 1.72 * (k + .5) / 44, q = Math.sqrt(1 - y * y), a = k * 2.4 + m.r.range(-.35, .35); m.along([Math.cos(a) * q * R * .985, y * R * .94, Math.sin(a) * q * R * .985], [Math.cos(a) * q, y, Math.sin(a) * q], () => m.ball([m.r.range(.0014, .0032), .0011, m.r.range(.0011, .002)], { skin: 'nut', tint: m.r.pick([0x9fb24a, 0xc3c878, 0x7d9038, 0xb09a5a]), seg: 7, warp: .3, pow: 3 }), m.r() * 6) } }
    m.item('mersu', 'dried', () => { ring(m, 6, .0292, () => m.at([0, b.y + R * .93, 0], ball), .25); m.at([0, b.y + R * .93, 0], ball); ring(m, 3, .0168, () => m.at([0, b.y + R * 2.55, 0], { ry: 1 }, ball), .78) })
    m.item('nuts', 'dried', () => strew(m, 34, { r: .058, floor: b.y + .0008, tilt: .15 }, () => m.ball([.0024, .001, .0015], { skin: 'nut', tint: m.r.pick([0x9fb24a, 0xc3c878, 0x7d9038]), seg: 7, warp: .3, pow: 3 })))
  }, { size: .11 })

  dish = menu(D, 'europe')
  dish('octopus', 'Krake vom Rost', 'Grilled octopus', 'main', -1500, m => {
    const b = W.plate(m, .165, 'clay')
    m.item('oil', 'honey', () => m.at([0, b.y - .0006, 0], () => P.pool(m, { r: .07, h: .0013, skin: 'drink', tint: 0xb0901c, lump: .2 })))
    m.item('octopus', 'fish', () => {
      for (let i = 0; i < 8; i++) { const N = 26, R = v => .0118 * (1 - .78 * v ** .9) + .0055 * smooth(.2, 0, v), L = m.r.range(.14, .162), e = i % 4 < 2 ? 1 : -1, bend = m.r.range(3, 7), start = .56 + m.r.range(-.05, .04), pts = []; let w = i / 8 * TAU + .2, x = Math.cos(w) * .012, z = Math.sin(w) * .012; w -= e * .28
        for (let k = 0; k <= N; k++) { const v = k / N; pts.push([x, b.floor(x, z) + R(v) * .94 + .008 * (1 - v) ** 3, z]); const st = L / N * (v > start ? 1 - .45 * (v - start) / (1 - start) : 1); w += e * (v < start ? bend : 42 + 130 * (v - start) / (1 - start)) * L / N; x += Math.cos(w) * st; z += Math.sin(w) * st }
        const dir = -e; let side
        m.tube(pts, R, { skin: 'sausage', seg: 15, steps: 2, tint: (u, v, p) => { const t = Math.cos((u - (dir > 0 ? .02 : .48)) * TAU); return blend(blend(0x8a3038, 0xd99a8c, smooth(.35, .95, t) * .8), 0x1e0a08, clamp(noise(p[0] * 75, p[2] * 75, i) * 2.1 - .05)) } })
        let walk = .012; while (walk < L * .93) { const q = walk / L * N, k = Math.min(N - 1, Math.floor(q)), f = q - k, p = [0, 1, 2].map(c => mix(pts[k][c], pts[k + 1][c], f)), v = q / N, r = R(v), dx = pts[k + 1][0] - pts[k][0], dz = pts[k + 1][2] - pts[k][2], l = Math.hypot(dx, dz), n = [-dz / l * -dir, dx / l * -dir]
          for (const el of [.2, .82]) { const c = Math.cos(el), h = Math.sin(el), sz = r * .32; m.along([p[0] + n[0] * r * c * .94, p[1] + r * h * .94, p[2] + n[1] * r * c * .94], [n[0] * c, h, n[1] * c], () => m.lathe([[sz * .8, -sz * .4], [sz, sz * .32], [sz * .78, sz * .5], [sz * .42, sz * .12], [0, 0]], { skin: 'fillet', tint: (u, t) => t > .55 ? 0x8a4440 : 0xd9a48e, seg: 9, steps: 1 })) }
          walk += r * .78 + .0014 } }
      m.at([-.002, b.y + .03, -.006], { ry: .5, rz: .5 }, () => { m.ball([.031, .0225, .026], { skin: 'sausage', seg: 36, warp: .1, tint: (u, v, p) => blend(0x8a3038, 0x240c0a, clamp(noise(p[0] * 60, p[1] * 60, p[2] * 60) * 2)) }) })
      m.at([0, b.y + .013, 0], () => m.ball([.031, .0145, .031], { skin: 'sausage', tint: 0x7a2a32, seg: 30, warp: .1 })) })
    m.item('herbs', 'leaf', () => { P.chopped(m, 60, { r: .085, y: b.y + .0016, size: .0022, tint: 0x5e7a34 }) })
  }, { size: .165, hot: true })
  dish('sheepcheese', 'Schafskäse mit Oregano', 'Sheep’s cheese with oregano', 'snack', -600, m => {
    const b = W.plate(m, .115, 'black'), hunk = (w, h, d, seg = 72) => { const s = m.r() * 90; m.at([0, h / 2, 0], () => m.ball([w / 2, h / 2, d / 2], { pow: 13, warp: .02, seg, skin: 'curd', tint: (u, v, p) => blend(0xe2d2ac, 0x9a8356, clamp((-.22 - noise(p[0] * 130 + s, p[1] * 130, p[2] * 130)) * 4)), shape: q => { const n = noise(q[0] * 130 + s, q[1] * 130, q[2] * 130), k = 1 - .07 * smooth(-.2, -.48, n) + .022 * noise(q[0] * 60 + s, q[1] * 60, q[2] * 60); return [q[0] * k, q[1] * (q[1] > 0 ? k : 1), q[2] * k] } })) }
    m.item('oil', 'honey', () => m.at([0, b.y - .0004, .002], () => P.pool(m, { r: .058, h: .0014, skin: 'drink', tint: 0xb0901c, lump: .25 })))
    m.piece('cheese', 'dairy', () => m.at([-.01, b.y, -.012], { ry: .22 }, () => hunk(.078, .027, .052)))
    m.piece('cheese', 'dairy', () => m.at([.036, b.y, .033], { ry: .9 }, () => hunk(.03, .019, .024, 44)))
    m.item('crumbs', 'dairy', () => { for (let i = 0; i < 22; i++) { const a = m.r.range(-.6, 1.7), r = m.r.range(.035, .06), z = m.r.range(.0014, .0042); m.at([.006 + Math.cos(a) * r, b.y + z * .7, Math.sin(a) * r], { ry: m.r() * 6, rx: m.r() }, () => m.ball([z * 1.2, z, z], { pow: 3, warp: .35, skin: 'curd', tint: 0xe2d2ac, seg: 10 })) } })
    m.item('oil', 'honey', () => m.at([-.012, b.y + .0272, -.013], { ry: .22 }, () => P.pool(m, { r: .018, h: .0011, skin: 'drink', tint: 0xb0901c, lump: .5, oval: 1.5 })))
    m.item('olives', 'pickled', () => { for (const [x, z] of [[-.046, .034], [-.031, .044], [-.05, .05]]) m.at([x, b.y, z], () => P.olive(m, { tint: 0x3a2030 })) })
    m.item('herbs', 'leaf', () => { m.at([-.01, 0, -.012], () => P.chopped(m, 80, { r: .027, y: b.y + .0282, size: .0017, tint: 0x5e6e34 })); P.chopped(m, 30, { r: .055, y: b.y + .0014, size: .0016, tint: 0x5e6e34 }); m.at([-.02, b.y + .0282, -.018], { ry: .7, s: .8 }, () => thyme(m)) })
  }, { size: .115 })
  dish('tiganites', 'Tiganites mit Honig und Sesam', 'Tiganites with honey and sesame', 'sweet', -600, m => {
    const b = W.plate(m, .12, 'clay'), top = b.y + 5 * .0088
    for (let i = 0; i < 5; i++) m.piece('cake', 'cake', () => m.at([m.r.range(-.003, .003), b.y + i * .0088, m.r.range(-.003, .003)], { ry: m.r() * 6 }, () => { const s = m.r() * 90, c = { skin: 'pastry', tint: (u, v, p) => blend(0xc07c32, 0x8a4a18, clamp(noise(p[0] * 55 + s, p[2] * 55, 1) * 1.5 + .1)) }; m.puck({ outline: t => .0445 * (1 + .03 * noise(Math.cos(t * TAU) * 1.8 + s, Math.sin(t * TAU) * 1.8, 0)), h: .0096, bevel: .5, rough: .0012, seg: 56, inner: 10, top: c, side: { skin: 'pastry', tint: (u, v) => blend(0xeac27c, 0xb06a28, Math.abs(v - .5) ** 1.5 * 2.2) } }) }))
    m.item('honey', 'honey', () => { overrun(m, { r: .0405, y: top + .0008, drop: .032, spread: .84, t: .0022, wall: () => .0452, tint: 0xa8620e }); m.at([.004, b.y - .0004, .006], () => P.pool(m, { r: .064, h: .0018, skin: 'honey', tint: 0xb8740f, lump: .25 })) })
    m.item('sesame', 'dried', () => { seeds(m, 110, { r: .033, floor: top + .0034, tint: [0xe0c48c, 0xd2ae70] }); seeds(m, 26, { r: .064, floor: b.y + .0022, tint: 0xe0c48c }) })
  }, { size: .12, hot: true })
  dish('mullet', 'Rotbarben mit Kräutern', 'Red mullet with herbs', 'main', -600, m => {
    const b = W.plate(m, .165, 'black')
    m.item('oil', 'honey', () => m.at([0, b.y - .0006, .004], () => P.pool(m, { r: .082, h: .0013, skin: 'drink', tint: 0xb0901c, lump: .2 })))
    for (let i = 0; i < 3; i++) m.piece('fish', 'fish', () => m.at([[.004, -.004, .006][i], b.y + .0005, -.053 + i * .05], { ry: [.08, -.05, .06][i] }, () => plateFish(m, { len: .165, deep: .31, thick: .115, back: 0xa8301c, side: 0xd8603c, belly: 0xf0bfa0, slashes: 2, char: .42, blunt: 1, barbels: true })))
    m.item('herbs', 'leaf', () => { for (const [x, y, z, ry] of [[-.02, .021, -.052, .4], [.012, .021, .0, -.5], [-.03, .004, .083, .2], [.05, .004, -.026, 1.2]]) m.at([x, b.y + y, z], { ry }, () => thyme(m)) })
    m.item('salt', 'sweet', () => { strew(m, 50, { r: .085, floor: b.y + .0012 }, () => m.ball([.0013, .0008, .001], { pow: 4, skin: 'sugar', tint: 0xffffff, seg: 6, warp: 0 })) })
  }, { size: .165, hot: true })
  dish('kylix', 'Wein in der Schale', 'Wine in a kylix', 'drink', -600, m => {
    const s = { skin: 'glaze', tint: 0x1a1513 }, red = 0xd8743a, wall = [[.018, .033], [.044, .039], [.0655, .051], [.0745, .066], [.0765, .081]], R = y => { for (let i = 0; i < 4; i++) if (y <= wall[i + 1][1]) return mix(wall[i][0], wall[i + 1][0], (y - wall[i][1]) / (wall[i + 1][1] - wall[i][1])); return .0765 }
    ware(m, () => {
      m.lathe([[0, .005], [.031, 0], [.0345, .002], [.0335, .0055], [.013, .01], [.0085, .02], [.0095, .031], ...wall, [.0745, .0815], [.072, .067], [.0625, .053], [.042, .0425], [0, .038]], { ...s, seg: 72, steps: 5, tint: (u, v, p) => p[1] < .0052 && p[1] > .0008 && v < .2 ? red : 0x1a1513 })
      // A key pattern in the reserved band, one vertex per square.
      const key = ['111110', '100010', '101110', '100000', '111111'], n = 22; m.sheet({ nu: n * 6, nv: 6, flip: true, skin: 'glaze', tint: (u, v) => { const j = Math.round(v * 6), i = Math.round(u * n * 6) % 6; return j === 0 || j === 6 ? 0x1a1513 : key[5 - j][i] === '1' ? 0x1a1513 : red }, f: (u, v) => { const y = .0595 + v * .0145, r = R(y) + .0009, a = u * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r] } })
      for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * TAU; m.sheet({ nu: 2, nv: 5, wrap: false, skin: 'glaze', tint: red, f: (u, v) => { const y = mix(.0385, .056, v), r = R(y) + .0009, w = a + (u - .5) * .2 * (1 - v); return [Math.cos(w) * r, y, Math.sin(w) * r] } }) }
      for (const e of [-1, 1]) m.tube([[e * .062, .056, -.024], [e * .08, .064, -.025], [e * .098, .076, -.019], [e * .103, .08, 0], [e * .098, .076, .019], [e * .08, .064, .025], [e * .062, .056, .024]], .0036, { ...s, seg: 12 }) })
    m.item('drink', 'drink', () => m.lathe([[0, .071], [.018, .071], [.036, .071], [.054, .071], [.0722, .071], [.0736, .0718]], { hard: true, skin: 'drink', tint: 0x35060f, flip: false, seg: 60 }))
  }, { size: .1 })
}
