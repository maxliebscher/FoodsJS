import { TAU, blend, clamp, shade } from '../src/math.js'

const wood = { skin: 'wood', grain: [.13, 1, 1.4] }
/** Small things at the edge of the table. Each returns the radius it needs, draws at the origin and may light a flame. */
const things = {
  candlestick: (m, o) => { const s = o.metal ?? 'gold', tint = o.tint ?? 0xb08a3c, h = o.h ?? .15; m.lathe([[0, 0], [.044, 0], [.046, .004], [.036, .01], [.014, .018], [.009, .03], [.016, .042], [.009, .055], [.0075, h * .6], [.013, h * .72], [.009, h * .8], [.02, h * .9], [.021, h * .93], [.0125, h * .94], [.0125, h * .9], [0, h * .9]], { skin: s, tint, seg: 36 }); m.lathe([[0, h * .9], [.0105, h * .9], [.0105, h + .07], [.0098, h + .076], [.004, h + .073], [0, h + .072]], { skin: 'icing', tint: 0xe6d8b4, seg: 24, wobble: .05 }); for (let i = 0; i < 3; i++) m.ball([.0024, .013, .0024], { skin: 'icing', tint: 0xe6d8b4, seg: 8, warp: .1 }); m.tube([[0, h + .07, 0], [.0008, h + .083, 0]], .0009, { skin: 'wood', tint: 0x140c08, seg: 5 }); return [0, h + .078, 0, 1] },
  oillamp: (m, o) => { const t = o.tint ?? 0x9a5a34; m.lathe([[0, 0], [.022, 0], [.036, .012], [.036, .02], [.024, .028], [.008, .029], [.006, .024], [0, .024]], { skin: o.skin ?? 'clay', tint: t, seg: 30 }); m.tube([[.026, .014, 0], [.046, .018, 0], [.058, .025, 0]], v => .012 - .003 * v, { skin: o.skin ?? 'clay', tint: t, seg: 14 }); m.tube([[-.032, .018, 0], [-.05, .028, 0], [-.05, .012, 0], [-.033, .01, 0]], .0036, { skin: o.skin ?? 'clay', tint: t, seg: 8 }); return [.06, .028, 0, .9] },
  tealight: (m, o) => { m.lathe([[0, .003], [.026, .003], [.03, .012], [.031, .05], [.0325, .05], [.032, .01], [.027, 0], [0, 0]], { skin: 'glaze', tint: o.tint ?? 0x7a3a2a, seg: 30 }); m.lathe([[0, .03], [.0295, .03]], { skin: 'icing', tint: 0xf0dcb0, seg: 20 }); return [0, .031, 0, .8] },
  knife: (m, o) => { m.at([0, .004, 0], { rx: Math.PI / 2 }, () => {}); m.puck({ outline: t => { const a = t * TAU, x = Math.cos(a) * .062, z = Math.sin(a) * .0095; return [x + .05, z * (x > .02 ? 1 - (x - .02) / .05 : 1) + .001] }, h: .0016, seg: 44, top: { skin: o.skin ?? 'silver', tint: o.blade ?? 0x9a9c9c }, side: { skin: 'pewter', tint: 0xc0c4c6 } }); m.at([-.05, .0008, 0], () => m.block([.09, .009, .015], { ...wood, tint: o.tint ?? 0x4a2c1a, round: .4 })); for (const x of [-.075, -.03]) m.at([x, .0095, 0], () => m.ball([.002, .0008, .002], { skin: 'gold', tint: 0xb8964c, seg: 8, warp: 0 })) },
  napkin: (m, o) => { const t = o.tint ?? 0xc8bfae; for (let k = 0; k < 3; k++) m.sheet({ nu: 46, nv: 34, wrap: false, skin: 'linen', tint: (u, v) => { const e = Math.min(u, v, 1 - u, 1 - v); return o.line && e > .05 && e < .075 ? o.line : t }, f: (u, v) => { const x = (u - .5) * (.13 - k * .004), z = (v - .5) * (.085 - k * .003), e = Math.max(Math.abs(u - .5), Math.abs(v - .5)) * 2; return [x + k * .002, .0016 + k * .0022 + .0025 * Math.sin(x * 52 + k) * Math.sin(z * 40 + 1) * (.4 + e) + (e > .97 ? -.0014 : 0), z + k * .0015] } }) },
  bowl: (m, o) => { m.lathe([[0, .003], [.018, .003], [.032, .016], [.036, .026], [.0375, .026], [.034, .013], [.021, 0], [0, 0]], { skin: o.skin ?? 'glaze', tint: o.tint ?? 0xc8c0ac, seg: 36 }); for (let i = 0; i < 260; i++) { const a = m.r() * TAU, d = Math.sqrt(m.r()) * .03; m.at([Math.cos(a) * d, .014 + (.03 - d) * .35 + m.r() * .003, Math.sin(a) * d], { ry: a }, () => m.ball(o.grain ?? .0016, { skin: 'crumb', tint: o.fill ?? 0xf0ece2, seg: 5, warp: .3 })) } },
  sprig: (m, o) => { m.tube([[-.05, .003, 0], [0, .006, .006], [.05, .004, -.002]], .0012, { skin: 'wood', tint: 0x5a4a2a, seg: 6 }); for (let i = 0; i < (o.n ?? 16); i++) { const t = i / (o.n ?? 16); m.at([-.045 + t * .095, .005, .004 * Math.sin(t * 3)], { ry: (i & 1 ? 1 : -1) * (o.open ?? .9) + m.r.range(-.2, .2), rz: m.r.range(-.02, .12) }, () => m.leaf({ len: o.len ?? .024, wid: o.wid ?? .0045, tint: shade(o.tint ?? 0x5a6e3a, m.r.range(.75, 1.2)), curl: m.r.range(.02, .2) })) } },
  bottle: (m, o) => { m.lathe([[0, 0], [.024, 0], [.026, .004], [.026, .07], [.02, .088], [.0085, .1], [.008, .118], [.0105, .12], [.0105, .126], [0, .126]], { skin: 'glaze', tint: o.tint ?? 0x7a1a14, seg: 34 }); m.lathe([[.0285, .02], [.0285, .058]], { skin: 'paper', tint: 0xe8dcc0, seg: 30, hard: true }) },
  ember: (m, o) => { for (let i = 0; i < 5; i++) m.at([m.r.range(-.03, .03), .006, m.r.range(-.025, .025)], { ry: m.r() * 6 }, () => m.ball([.02, .008, .01], { skin: 'stone', tint: 0x181412, warp: .3, seg: 14 })) },
  /** Drying rail for whatever hangs. */
  rail: (m, o) => { const X = o.w / 2, H = o.h, tint = o.tint ?? 0x5a3d26; for (const e of [-1, 1]) { m.at([e * X, 0, 0], () => m.block([.034, H + .035, .034], { ...wood, tint, round: .1, grain: [1.4, .13, 1.4] })); m.at([e * X, 0, 0], () => m.block([.05, .026, .2], { ...wood, tint: shade(tint, .85), round: .15, grain: [1.4, 1, .13] })); m.tube([[e * X, .02, .075], [e * X, .1, .016]], .008, { ...wood, tint, seg: 8 }) } m.tube([[-X - .04, H - .007, 0], [0, H - .009, 0], [X + .04, H - .007, 0]], .0085, { ...wood, tint: 0x7a5a3a, seg: 14, steps: 6 }) },
  jar: (m, o) => { m.lathe([[0, .002], [.02, .002], [.034, .02], [.036, .04], [.026, .062], [.02, .068], [.024, .076], [.026, .076], [.0225, .066], [.029, .06], [.039, .04], [.036, .018], [.022, 0], [0, 0]], { skin: o.skin ?? 'stone', tint: o.tint ?? 0x9a6a44, seg: 38, wobble: .02 }) }
}
/** Loose bits, thickest near one corner. Always clear of the dishes. */
const bits = {
  crumbs: (m, r, c) => { const s = .0007 + .0034 * r() ** 4; m.at([0, s * .5, 0], { rx: r() * 3 }, () => m.ball([s * 1.3, s * .7, s], { skin: 'crumb', tint: shade(c ?? 0xd8b27a, r.range(.85, 1.2)), seg: 7, warp: .5, freq: 3 })) },
  seeds: (m, r, c) => m.ball([.0022, .001, .0012], { skin: 'nut', tint: shade(c ?? 0xe0cc9a, r.range(.8, 1.15)), seg: 6, warp: .1 }),
  pepper: (m, r, c) => m.ball(r.range(.0018, .0026), { skin: 'nut', tint: shade(c ?? 0x2c2018, r.range(.7, 1.6)), seg: 8, warp: .2 }),
  petals: (m, r, c) => m.leaf({ len: r.range(.012, .02), wid: r.range(.005, .008), skin: 'leaf', tint: shade(c ?? 0xe8a4ac, r.range(.85, 1.15)), curl: r.range(.3, 1.1), fold: .3, tip: 0, nu: 6, nv: 7 }),
  leaves: (m, r, c) => m.leaf({ len: r.range(.03, .05), wid: r.range(.009, .014), tint: shade(c ?? 0x7a6a2c, r.range(.7, 1.2)), curl: r.range(-.08, .16), fold: .3 }),
  pebbles: (m, r, c) => { const s = r.range(.004, .012); m.at([0, s * .45, 0], () => m.ball([s, s * .6, s * .8], { skin: 'stone', tint: shade(c ?? 0x7a6e5e, r.range(.6, 1.2)), seg: 14, warp: .16 })) },
  chips: (m, r, c) => m.ball([r.range(.003, .009), .0012, r.range(.002, .004)], { skin: 'nut', tint: shade(c ?? 0x7a4a26, r.range(.7, 1.3)), seg: 8, warp: .3 }),
  nuts: (m, r, c) => m.at([0, .007, 0], { rz: r(), rx: r() }, () => m.ball([.0095, .008, .0085], { skin: 'nut', tint: shade(c ?? 0x9a5e2c, r.range(.8, 1.15)), seg: 16, warp: .08 })),
  beans: (m, r, c) => m.at([0, .003, 0], { rx: r.range(-.4, .4) }, () => m.ball([.0052, .0034, .0038], { skin: 'nut', tint: shade(c ?? 0x3a2010, r.range(.7, 1.3)), seg: 14, warp: .06, shape: q => q[1] > .002 ? [q[0], q[1] - .0011 * Math.exp(-((q[2] / .0007) ** 2)), q[2]] : q })),
  chillies: (m, r, c) => m.tube([[0, .004, 0], [.016, .0055, .004], [.034, .003, .002]], v => .0046 * (1 - v) ** .6 + .0004, { skin: 'glaze', tint: shade(c ?? 0xa81c12, r.range(.8, 1.15)), seg: 9 }),
  sticks: (m, r, c) => m.tube([[-.022, .004, 0], [.022, .0045, .002]], .0036, { skin: 'nut', tint: shade(c ?? 0x7a4522, r.range(.8, 1.2)), seg: 10 }),
  salt: (m, r, c) => m.ball(r.range(.0007, .0016), { skin: 'crumb', tint: c ?? 0xf0ece4, seg: 5, warp: .4 })
}
// [thing, x, z, options]: x and z run from -1 to 1 across the top. [bit, x, z, count, reach, colour].
const wax = [['candlestick', -.72, -.86, { h: .16 }], ['candlestick', .8, -.86, { h: .13 }]]
const laid = {
  iceage: [['pebbles', -.86, .72, 9, .1], ['chips', .84, .72, 22, .12, 0x3a342e], ['sprig', -.62, .84, { tint: 0x5a6a34 }], ['leaves', .86, -.7, 5, .12, 0x6a5a2a]],
  babylon: [['oillamp', .86, -.84, {}], ['seeds', -.8, .8, 60, .14, 0xd8bc80], ['jar', -.88, -.84, { tint: 0xa8743c }]],
  egypt: [['oillamp', -.9, -.86, { tint: 0xa86a40 }], ['petals', .84, .78, 12, .12, 0x8fb0d8], ['seeds', -.8, .84, 40, .12]],
  athens: [['oillamp', .9, -.86, { tint: 0x2a1c18 }], ['sprig', -.84, .8, { tint: 0x7a8a5a, len: .03 }], ['salt', .8, .82, 90, .06]],
  celts: [['candlestick', -.84, -.84, { metal: 'pewter', tint: 0x4a4644, h: .1 }], ['crumbs', .5, .86, 60, .16], ['knife', -.76, .84, { tint: 0x5a3a20 }], ['leaves', .88, .3, 4, .1]],
  rome: [['oillamp', .88, -.86, { tint: 0x8a4a2a }], ['petals', -.84, .84, 16, .14, 0xb8283a], ['crumbs', .7, .86, 40, .12]],
  hangzhou: [['tealight', .88, -.84, { tint: 0x7a1c14 }], ['petals', -.84, .82, 12, .14, 0xf0c0c4], ['sticks', .84, .84, 3, .06]],
  peasant: [['candlestick', .84, -.84, { metal: 'pewter', tint: 0x55504c, h: .07 }], ['crumbs', -.5, .88, 80, .18], ['knife', .74, .86, {}]],
  court: [...wax, ['petals', -.86, .84, 14, .16, 0x9a1c28], ['crumbs', .3, .9, 50, .2], ['nuts', .88, .8, 5, .07]],
  tenochtitlan: [['chillies', -.84, .84, 7, .08], ['petals', .84, .84, 16, .12, 0xf0942c], ['jar', .88, -.84, { tint: 0x8a4a2a }]],
  cuzco: [['petals', -.84, .84, 10, .12, 0xc83c50], ['seeds', .84, .84, 60, .12, 0xd8c08c], ['jar', .88, -.84, { tint: 0x8a4a2c }]],
  mughal: [['oillamp', .9, -.88, { skin: 'gold', tint: 0xa8843c }], ['petals', -.84, .84, 20, .16, 0xc8344c], ['sticks', .86, .82, 4, .06], ['pepper', .8, .7, 12, .08, 0x5a7a3c]],
  polynesia: [['petals', -.84, .84, 8, .12, 0xf8f0e0], ['petals', -.78, .8, 6, .1, 0xf4c04c], ['leaves', .88, .84, 5, .12, 0x5a7a34]],
  ship: [['candlestick', -.86, -.84, { metal: 'pewter', tint: 0x6a6660, h: .08 }], ['crumbs', .7, .84, 70, .14, 0xc0a070], ['knife', -.72, .86, { tint: 0x3a2414 }]],
  topkapi: [['oillamp', -.9, -.88, { skin: 'gold', tint: 0xb08a40 }], ['petals', .86, .84, 18, .14, 0xc83c58], ['nuts', -.86, .84, 5, .07, 0x8a9a4a]],
  larder: [['rail', .18, -.27, { w: .74, h: .58 }], ['leaves', -.84, .84, 4, .1, 0xa8823a], ['nuts', .86, .84, 3, .05], ['knife', -.2, .9, { tint: 0x6a4424 }], ['crumbs', -.1, .55, 40, .1]],
  hunger: [['candlestick', -.84, -.82, { metal: 'pewter', tint: 0x4a4644, h: .05 }], ['crumbs', .3, .86, 34, .14, 0x7a5a3a]],
  edo: [['petals', -.86, .84, 9, .16, 0xf2c4cc], ['petals', .6, .88, 4, .1, 0xf2c4cc], ['tealight', .9, -.84, { tint: 0x2a1c18 }]],
  newengland: [['candlestick', -.84, -.86, { h: .14 }], ['leaves', .84, .84, 7, .12, 0xb8541c], ['nuts', -.84, .84, 6, .08], ['napkin', .72, .3, { tint: 0xb8b09c, line: 0x3c4f72 }]],
  russia: [['candlestick', .86, -.86, { h: .11 }], ['crumbs', -.6, .88, 40, .14], ['sprig', .84, .84, { tint: 0x4a6a34, wid: .003, len: .02, n: 26 }]],
  korea: [['tealight', -.88, -.84, { tint: 0x9ab0a0 }], ['petals', .84, .84, 10, .12, 0xf0d0d4], ['seeds', -.84, .84, 40, .1]],
  marrakesh: [['tealight', -.9, -.86, { tint: 0xb87a2c }], ['tealight', .9, -.86, { tint: 0x2a6a70 }], ['leaves', -.84, .84, 6, .1, 0x3f7a34], ['petals', .84, .84, 14, .12, 0xd8506a]],
  belle: [...wax, ['petals', -.84, .84, 14, .16, 0xe8c4bc], ['napkin', .84, .8, { tint: 0xc8c2b6 }]],
  saxony: [['candlestick', .84, -.86, { metal: 'silver', tint: 0xb8bcc0, h: .12 }], ['crumbs', -.6, .88, 50, .16, 0xe0c080], ['napkin', .84, .8, { tint: 0xc8c2b6 }]],
  linerdinner: [...wax, ['petals', .84, .84, 12, .14, 0xf0d0d0], ['napkin', -.84, .8, { tint: 0xd8d4c8 }]],
  linerdessert: [...wax, ['petals', -.84, .84, 12, .14, 0xf0d0d0], ['nuts', .84, .84, 5, .07]],
  linerbuffet: [['petals', -.86, .84, 10, .14, 0xf4e8dc], ['napkin', .86, .8, { tint: 0xd8d4c8 }]],
  linersecond: [['candlestick', .84, -.86, { metal: 'silver', tint: 0xb8bcc0, h: .12 }], ['crumbs', -.6, .88, 40, .14], ['napkin', .84, .8, { tint: 0xd0ccc0, line: 0x3c4f72 }]],
  linerthird: [['crumbs', -.5, .88, 70, .18], ['salt', .84, .84, 90, .07]],
  linertea: [['crumbs', .5, .88, 60, .16]],
  linercrew: [['crumbs', -.4, .88, 110, .2, 0xb08a58], ['knife', .74, .86, { tint: 0x3a2414 }], ['salt', -.84, .84, 120, .08]],
  linercafe: [['petals', .84, .84, 8, .12, 0xf4d8d8], ['crumbs', -.6, .88, 30, .14], ['napkin', -.84, .8, { tint: 0xd8d4c8 }]],
  ethiopia: [['beans', -.84, .82, 46, .08, 0x4a2814], ['petals', .84, .84, 10, .12, 0xf0c83c]],
  arctic: [['pebbles', -.84, .82, 8, .1, 0x8a94a0], ['chips', .84, .82, 14, .1, 0xe0e8f0]],
  swede: [['crumbs', .3, .86, 30, .14, 0x6a4a30], ['candlestick', -.84, -.82, { metal: 'pewter', tint: 0x55504c, h: .05 }]],
  rio: [['beans', -.84, .82, 30, .06, 0x3a2010], ['petals', .84, .84, 8, .12, 0xf0a03c], ['napkin', .8, .5, { tint: 0xc4bca8, line: 0x3a5a72 }]],
  pampas: [['knife', -.78, .84, { tint: 0x6a4a28 }], ['salt', .84, .84, 160, .09], ['sprig', .5, .9, { tint: 0x5a6e34 }]],
  australia: [['petals', -.84, .84, 8, .12, 0xf4e4e0], ['leaves', .86, .84, 6, .14, 0x7a8a64], ['crumbs', .1, .9, 30, .14]],
  rubble: [['crumbs', .4, .86, 26, .14, 0x7a5a38], ['candlestick', .86, -.82, { metal: 'pewter', tint: 0x6a6864, h: .05 }]],
  kerala: [['petals', -.84, .84, 14, .12, 0xf4a42c], ['petals', -.8, .8, 8, .1, 0xf8f0dc], ['pepper', .84, .84, 26, .08], ['chillies', .8, .76, 4, .06]],
  breads: [['petals', -.84, .84, 8, .12, 0xf4e4e0], ['sprig', .84, .84, { tint: 0x5a7a4a }], ['crumbs', .2, .9, 40, .16]],
  loaves: [['knife', -.3, .9, { tint: 0x6a4424 }], ['crumbs', .2, .86, 60, .18], ['seeds', .84, .84, 40, .1, 0xd8bc80]],
  boulangerie: [['sprig', .84, .84, { tint: 0x5a7a4a }], ['crumbs', -.4, .88, 50, .18], ['salt', -.84, .84, 90, .08]],
  bakery: [['napkin', .84, .8, { tint: 0xc8c2b6, line: 0x3c4f72 }], ['crumbs', -.3, .88, 60, .18], ['salt', -.84, .84, 60, .07]],
  diner: [['bottle', -.9, -.86, { tint: 0xa81c14 }], ['bottle', -.78, -.88, { tint: 0xd8a01c }], ['salt', .84, .84, 90, .07], ['napkin', .86, .7, { tint: 0xd8d8d4 }]],
  miracle: [['napkin', -.86, .8, { tint: 0xd0c8a8, line: 0xb8543c }], ['crumbs', .7, .88, 40, .12]],
  beirut: [['sprig', -.84, .84, { tint: 0x3f7a34, wid: .008 }], ['seeds', .84, .84, 70, .12], ['tealight', .9, -.86, { tint: 0x2a5a70 }]],
  westafrica: [['chillies', -.86, .82, 5, .07, 0xd8481c], ['petals', .84, .84, 12, .12, 0xa81c50], ['nuts', .8, .78, 7, .08, 0xb8824a]],
  sweets: [['petals', -.84, .84, 8, .12, 0xf0c4c8], ['crumbs', .6, .88, 50, .14], ['napkin', .86, .7, { tint: 0xd0c4b0, line: 0xb8785c }]],
  pfalz: [['leaves', -.84, .84, 6, .14, 0xc08a28], ['leaves', .86, .3, 4, .1, 0x9a4a1c], ['nuts', .84, .84, 5, .08], ['knife', -.3, .9, { tint: 0x6a4424 }], ['crumbs', .2, .9, 40, .16]],
  europe: [['crumbs', -.5, .88, 50, .16], ['sprig', .84, .84, { tint: 0x5a7a4a }], ['napkin', -.86, .6, { tint: 0xc0c4bc, line: 0x5a7a8a }]],
  nightmarket: [['chillies', -.86, .84, 6, .08], ['leaves', .86, .84, 5, .1, 0x3f7a34], ['bottle', -.9, -.86, { tint: 0x8a1c10 }], ['tealight', .9, -.86, { tint: 0xb8401c }]],
  street: [['salt', -.8, .84, 120, .1], ['napkin', .86, .7, { tint: 0xc8c0b0 }], ['bottle', -.9, -.86, { tint: 0xa81c14 }], ['crumbs', .4, .9, 40, .16]]
}
export function props(m, t, { W, D, cz, r, foot }) {
  const flames = [], X = W / 2, Z = D / 2, radius = { candlestick: .05, oillamp: .062, tealight: .036, knife: .07, napkin: .078, bowl: .04, sprig: .055, bottle: .03, ember: .05, jar: .042 }
  for (const [name, x, z, a, reach = .1, col] of laid[t.id] ?? []) {
    if (name === 'rail') { m.at([x, 0, z], () => things.rail(m, a)); for (const e of [-1, 1]) for (const k of [-.08, 0, .08]) foot.stamp(x + e * a.w / 2, z + k, .026); continue }
    if (things[name]) {
      // The nearest free place to where it would look best, or none at all.
      const q = radius[name], X0 = X - q - .012, Z0 = Z - q - .012; let best
      for (let i = -30; i <= 30; i++) for (let j = -24; j <= 24; j++) { const u = i / 30 * X0, v = j / 24 * Z0, d = Math.hypot(u - x * X0, v - z * Z0); if (d < (best?.d ?? .3) && foot.clear(u, cz + v, q + .008)) best = { d, u, v } }
      if (!best) continue
      let f; const turn = name === 'candlestick' || name === 'tealight' ? 0 : name === 'oillamp' ? r.range(1.2, 2) * -Math.sign(x) : r.range(-.5, .5) + (name === 'knife' ? .5 * Math.sign(x) : 0)
      m.at([best.u, -.0006, cz + best.v], { ry: turn }, () => { f = things[name](m, a) })
      foot.stamp(best.u, cz + best.v, q * (name === 'knife' || name === 'sprig' ? .15 : .8), name === 'napkin' ? .4 : .85)
      if (Array.isArray(f)) { const c = Math.cos(turn), s = Math.sin(turn); flames.push([best.u + c * f[0] + s * f[2], f[1], cz + best.v - s * f[0] + c * f[2], f[3]]) }
    } else for (let i = 0; i < a; i++) for (let tries = 0; tries < 6; tries++) {
      const e = r() * TAU, rim = { leaves: .055, petals: .035, chillies: .04, sticks: .05 }[name] ?? .02, d = reach * r() ** .8 * 1.7, u = clamp(x * X + Math.cos(e) * d * 1.3, -X + rim, X - rim), v = clamp(z * Z + Math.sin(e) * d, -Z + rim, Z - rim)
      if (!foot.clear(u, cz + v, .016)) continue
      m.at([u, .0002, cz + v], { ry: r() * TAU }, () => bits[name](m, r, col)); if (!['salt', 'crumbs', 'seeds'].includes(name)) foot.stamp(u, cz + v, .005, .5)
      break
    }
  }
  return flames
}
