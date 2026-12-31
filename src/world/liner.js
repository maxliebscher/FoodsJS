import { TAU, W, P, blend, bone, chunks, clamp, dome, grains, menu, mix, noise, orbs, ring, shade, shrimp, smooth, strew, teapot, ware } from './kit.js'

// An ocean liner on the North Atlantic, 1912: saloon, buffet, steerage, crew mess and café.
// Dishes follow bills of fare printed in April 1912. The crew eats by the statutory scale of 1906.
//
// Every dish here clears: `left` runs from 1, just served, to 0, plates with traces and the
// knife and fork laid together. Vessels never move while the food on them grows less.

/** How many of n pieces are still there. */
const share = (n, left) => left >= 1 ? n : Math.ceil(n * left - 1e-6)
const some = (n, left, fn) => { for (let i = 0; i < share(n, left); i++) fn(i) }
/** Pools and mounds lose area, not height. */
const less = left => Math.sqrt(clamp(left))
/** Takes what is eaten off one end of a piece that reaches from -r to r along `dir`. */
const eaten = (m, left, r, dir, face, fn) => { if (left >= 1) fn(); else if (left > 0) m.cut(dir.map(v => v * r * (left * 2 - 1)), dir, face, fn) }
/** What sauce leaves behind on china. */
const smears = (m, left, y, { r = .05, tint = 0x5a2a10, skin = 'sauce', name = 'traces', stuff = 'soup' } = {}) => {
  m.item(name, stuff, () => { if (left < 1) for (let i = 0; i < 4; i++) { const a = i * 1.9 + .6, d = r * (.25 + .2 * i); m.at([Math.cos(a) * d, y - .0002, Math.sin(a) * d], { ry: 1.2 - a }, () => P.pool(m, { r: .0045 + .0024 * (i % 3), h: .0005, tint, skin, lump: .7, oval: 2.2 })) } })
}
const crumbs = (m, left, n, { r = .06, y = 0, tint = 0xd2a565, skin = 'crumb', name = 'crumbs', stuff = 'bread', size = .0016, always = false } = {}) => m.item(name, stuff, () => { if (left < 1 || always) strew(m, n, { r, floor: y }, () => m.ball(size * m.r.range(.5, 1.3), { skin, tint: shade(tint, m.r.range(.8, 1.15)), warp: .3, seg: 6 })) })
/** Knife and fork on a plate whose rim has the radius R: apart while eating, together when done. */
const rest = (m, left, R, look = 'plated', y = .0205) => {
  if (left >= 1) return
  if (left > 0) { m.at([R * .7, y, R * .16], { ry: Math.PI / 2 - .12 }, () => W.cutlery(m, 'knife', look)); m.at([-R * .72, y, R * .14], { ry: Math.PI / 2 + .1 }, () => W.cutlery(m, 'fork', look)) }
  else for (const [k, x] of [['knife', .021], ['fork', -.003]]) m.at([x, .0128, R * .26], { ry: Math.PI / 2 - .18, rz: -.1 }, () => W.cutlery(m, k, look))
}
/** Overlapping slices leaning on one another along X. */
const carve = (m, n, y, { x = 0, z = 0, wid = .07, h = .05, thick = .006, step = .013, lean = .5, turn = 0, face, rim }) => m.at([x, y, z], { ry: turn }, () => { for (let i = 0; i < n; i++) m.at([i * step, .0015, 0], { ry: Math.PI / 2 }, () => m.at([m.r.range(-.002, .002), h * .27, 0], { rx: -Math.PI / 2 + lean }, () => m.at([0, -thick / 2, 0], () => P.slice(m, { wid, h, thick, face, rim, flat: .12 })))) })
const pinkFace = (rose, brown, edge = .7) => ({ skin: 'meat', tint: (u, v, p) => blend(blend(rose, brown, smooth(edge - .25, 1, v)), 0xe8c8b0, clamp(noise(p[0] * 130, p[2] * 130, 3) * 1.1 - .25) * .5) })
const beef = pinkFace(0xa8483c, 0x6e3a26), roastRim = { skin: 'roast', tint: 0x4a2210 }, fatRim = { skin: 'fat', tint: 0xe4c79c }
const parsley = (m, x, y, z, s = 1.3) => m.item('herbs', 'leaf', () => m.at([x, y, z], () => P.sprig(m, { s })))
const cress = (m, n, r, y, floor) => m.item('cress', 'leaf', () => { for (let i = 0; i < n; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / n) * r, x = Math.cos(a) * d, z = Math.sin(a) * d, h = y + (floor ? floor(x, z) : .004 + .008 * (1 - d / r)); m.tube([[x * .8, h - .002, z * .8], [x * .92, h + .003, z * .92], [x, h + .005, z]], .0006, { skin: 'herb', tint: 0x7fa04a, seg: 5, steps: 2 }); for (let j = 0; j < 4; j++) m.at([x, h + .004, z], { ry: a + j * 1.7, rz: m.r.range(-.2, .5) }, () => m.at([.004, 0, 0], () => m.leaf({ skin: 'leaf', tint: shade(0x3c6f24, m.r.range(.75, 1.25)), len: .0125, wid: .0062, nu: 5, nv: 6, tip: .1, curl: -.5 }))) } })
const spuds = (m, at, y, { r = .0165, tint = 0xf3d594, skin = 'boiled' } = {}) => at.forEach(([x, z]) => m.piece('potato', 'cooked', () => m.at([x, y, z], () => P.potato(m, { r, tint, skin }))))
const peas = (m, n, y, r = .024) => m.item('peas', 'cooked', () => orbs(m, n, { r, size: .0037, floor: y, tint: [0x6f9a34, 0x7da63e, 0x628c2c], skin: 'boiled', tall: .8, seg: 9 }))
const baton = (m, tint, len = .024) => m.at([0, .0026, 0], () => m.ball([len / 2, .0027, .003], { skin: 'boiled', tint, pow: 4, warp: .05, seg: 12 }))
const cucumber = (m, r = .012, h = .0022) => m.puck({ r, h, bevel: .2, seg: 26, inner: 7, top: { skin: 'pulp', tint: (u, v) => v > .9 ? 0x3f6a28 : v > .62 ? 0xd2e0a4 : Math.abs((u * 9) % 1 - .5) < .16 && v > .28 && v < .56 ? 0xeef0cc : 0xbdd08c }, side: { skin: 'peel', tint: 0x35602a } })
/** Drumstick and thigh, lying along X. */
const leg = (m, s = 1, tint = 0x9c5220) => m.at([0, .018 * s, 0], () => { const o = { skin: 'skin', tint }; m.ball([.034 * s, .018 * s, .025 * s], { ...o, warp: .1, seg: 28 }); m.tube([[.012 * s, 0, 0], [.044 * s, -.002 * s, .004 * s], [.07 * s, -.007 * s, .005 * s]], v => s * (.0165 - .0105 * smooth(.05, .85, v)), { ...o, seg: 16 }); m.tube([[.062 * s, -.006 * s, .005 * s], [.088 * s, -.01 * s, .006 * s]], .0042 * s, { skin: 'bone', tint: 0xe6d3ae, seg: 10 }); m.at([.089 * s, -.01 * s, .006 * s], () => m.ball([.0052 * s, .006 * s, .0072 * s], { skin: 'bone', tint: 0xe6d3ae, warp: .2, seg: 12 })) })
/** Lacy paper under cakes. */
const doily = (m, r, y) => ware(m, () => m.at([0, y, 0], () => m.sheet({ nu: 144, nv: 10, skin: 'paper', tint: (u, v) => v > .72 && Math.abs(Math.sin(u * TAU * 18)) < .35 && v < .93 ? 0xcfc8ba : 0xfbf8f0, f: (u, v) => { const a = u * TAU, R = r * v * (1 + .045 * v * Math.abs(Math.cos(a * 18))); return [Math.cos(a) * R, .0006 + .0004 * Math.sin(a * 5) * v, Math.sin(a) * R] } })))
const toast = (m, a = .05, h = .009) => m.puck({ outline: t => { const k = t * 3, i = Math.floor(k) % 3, f = k - Math.floor(k), q = [[-a / 2, -a / 2], [a / 2, -a / 2], [-a / 2, a / 2]], p = q[i], n = q[(i + 1) % 3], c = a / 7; return [mix(p[0], n[0], f) + c, mix(p[1], n[1], f) + c].map(v => v * .96) }, h, bevel: .16, seg: 48, inner: 9, rough: .0004, top: { skin: 'crumb', tint: (u, v, p) => blend(0xd9a864, 0x9c6028, clamp(.35 + noise(p[0] * 70, p[2] * 70, 2) * .9)), heat: .5 }, side: { skin: 'crust', tint: 0x9a5e28 } })
/** Crustless sandwich, a finger long. */
const finger = (m, i, len = .07, wid = .023) => {
  const bread = { skin: 'crumb', tint: i % 3 === 2 ? 0xc99a62 : 0xf2e4c6, round: .1, warp: .012, seg: 26, heat: .1 }, [skin, tint, stuff, name] = [['pulp', 0xbfd394, 'leaf', 'cucumber'], ['fillet', 0xe58a68, 'fish', 'salmon'], ['curd', 0xf0cf62, 'egg', 'egg']][i % 3]
  m.item('bread', 'bread', () => { m.block([len, .009, wid], bread); m.at([0, .0128, 0], () => m.block([len, .009, wid], bread)) })
  m.item(name, stuff, () => m.at([0, .0086, 0], () => { m.block([len * 1.005, .0048, wid * 1.02], { skin, tint, warp: .05, round: .2, seg: 22 }); if (i % 3 === 0) for (const e of [-1, 1]) for (let k = 0; k < 4; k++) m.at([(k - 1.5) * len * .24, .0022, e * wid * .1], () => m.puck({ r: wid * .43, h: .0012, seg: 20, inner: 3, top: { skin: 'pulp', tint: 0xd2e0a4 }, side: { skin: 'peel', tint: 0x3f6a28 } })) }))
}
const scone = (m, { r = .027, h = .03, part = 1 } = {}) => m.at([0, 0, 0], { ry: m.r() * 6 }, () => { const s = m.r() * 90; m.sheet({ nu: 44, nv: 26, skin: 'pastry', heat: .7, tint: (u, v) => v < .42 ? blend(0xc07a30, 0xd9a050, smooth(.2, .42, v)) : blend(0xeed29a, 0xd0964a, clamp(.5 + noise(u * 9 + s, v * 14, 1))), f: (u, v) => { const a = u * TAU, k = v * Math.PI, c = Math.cos(k), e = Math.sin(k) ** .34, w = 1 + .035 * noise(Math.cos(a) * 2 + s, Math.sin(a) * 2, v * 5) - .05 * Math.exp(-(((v - .55) / .07) ** 2)); return [Math.cos(a) * r * e * w, h * part * (.5 + .5 * Math.sign(c) * Math.abs(c) ** .5), Math.sin(a) * r * e * w] } }) })
/** One small iced cake. */
const fancy = (m, i) => { const tint = [0xf2b8c0, 0xf6ecd0, 0x43200f, 0xcfdc9c, 0xf3d68a][i % 5], a = .0215
  m.block([a, .017, a], { skin: 'icing', tint, round: .14, warp: .02, seg: 24 })
  m.at([0, .0165, 0], () => i % 5 === 2 ? P.rosette(m, { r: .0055, h: .006, tint: 0xf3d9a0 }) : i % 2 ? m.ball([.0036, .003, .0036], { skin: 'jelly', tint: 0xa0121e, seg: 12 }) : P.rosette(m, { r: .0058, h: .006, tint: 0xfdf8ea })) }
const carrots = [0xd9772a, 0xcf6a22, 0xe0883a]
const holly = (m, y) => { m.item('holly', 'leaf', () => { for (let i = 0; i < 3; i++) m.at([0, y, 0], { ry: i * 2.1 + .4, rz: .25 }, () => m.sheet({ nu: 12, nv: 26, wrap: false, skin: 'leaf', tint: (u) => blend(0x1f4a1c, 0x86a860, Math.abs(u - .5) < .05 ? .7 : 0), f: (u, v) => { const e = u * 2 - 1, k = .0085 * Math.sin(Math.PI * Math.min(1, v * .96 + .04)) ** .6 * (1 + .42 * Math.max(0, Math.cos(v * TAU * 4)) ** 3); return [.034 * v, .003 * Math.sin(v * 9) * Math.abs(e) + .0035 * Math.abs(e), e * k] } })) }); m.item('berries', 'berry', () => { for (let i = 0; i < 3; i++) m.at([Math.cos(i * 2.1) * .0045, y + .002, Math.sin(i * 2.1) * .0045], () => P.orb(m, .0038, { tint: 0xb30f18 })) }) }

export default function liner(D) {
  const make = menu(D, 'europe'), dish = (id, de, en, course, from, build, more) => make(id, de, en, course, from, build, { clears: true, ...more })

  // ---- Saloon: dinner -------------------------------------------------------
  dish('placesetting', 'Gedeck mit Brötchen', 'Cover laid for dinner, with a roll', 'bread', 1850, (m, { left }) => {
    const b = W.plate(m, .145, 'gilt'), s = m.r() * 90
    m.at([-.003, b.y, -.002], { ry: .5 }, () => ware(m, () => { for (let k = 0; k < 3; k++) m.sheet({ nu: 40, nv: 30, wrap: false, skin: 'linen', tint: (u, v) => { const e = Math.min(u, v, 1 - u, 1 - v); return e > .06 && e < .075 ? 0xd8d4c6 : 0xf6f3ea }, f: (u, v) => { const w = .128 - k * .012, x = (u - .5) * w, z = (v - .5) * w; return [x + k * .003, .0012 + k * .0034 + .0022 * smooth(.42, .5, Math.abs(u - .5)) * (k - 1) + .0016 * Math.max(0, noise(x * 24 + s, z * 24, k)), z - k * .003] } }) }))
    if (left > 0) m.item('roll', 'bread', () => m.at([.002, b.y + .01, 0], { ry: -.3 }, () => eaten(m, left, .04, [1, 0, 0], { skin: 'crumb', tint: 0xf0dfb8 }, () => P.bun(m, { r: .034, h: .038, tint: 0xbe7a34 }))))
    crumbs(m, left, 26, { r: .055, y: b.y + .009 })
    const set = (kind, x, z = .015, dy = 0) => m.at([x, dy, z], { ry: Math.PI / 2 }, () => W.cutlery(m, kind, 'plated'))
    set('fork', -.153); set('fork', -.181, .02); set('fork', -.207, .026); set('knife', .153); set('knife', .176, .02); set('spoon', .203, .024)
  }, { size: .22 })
  dish('champagne', 'Champagner in der Schale', 'Champagne in a coupe', 'drink', 1830, (m, { left }) => W.coupe(m, { fill: left }), { size: .047 })
  dish('souptureen', 'Gerstencremesuppe in der Terrine', 'Cream of barley in a silver tureen', 'soup', 1800, (m, { left }) => {
    const t = W.tureen(m), f = t.fill(left), at = fn => m.at([0, 0, 0], { s: [1, 1, f.k] }, fn)
    m.item('soup', 'soup', () => at(() => P.fill(m, f, { skin: left > 0 ? 'cream' : 'sauce', tint: 0xeadcb4, lumps: left > 0 ? .0006 : .0002 })))
    m.item('barley', 'cooked', () => { if (left > 0) at(() => grains(m, 34, { r: f.r * .8, floor: f.y, tint: [0xf4ead0, 0xe4d3a4], size: .0034, fat: .6 })) })
    m.item('herbs', 'leaf', () => { if (left > 0) at(() => P.chopped(m, 44, { r: f.r * .75, y: f.y, size: .002 })) })
  }, { size: .165, hot: true })
  dish('salmonmousseline', 'Pochierter Lachs mit Mousselinesauce', 'Poached salmon, mousseline sauce', 'main', 1850, (m, { left }) => {
    const b = W.plate(m, .145, 'gilt'), y = b.y, R = .046
    const O = t => { const a = t * TAU, c = Math.cos(a), q = Math.sin(a), n = Math.exp(-(((a - Math.PI / 2) / .3) ** 2)); return [c * R * (1.06 - .12 * Math.max(0, q)), q * R * (.92 - .62 * n) + (q > 0 ? .012 : 0) * (1 - n)] }
    smears(m, left, y, { tint: 0xf0dc9a, skin: 'cream', stuff: 'dairy' })
    m.item('salmon', 'fish', () => m.at([-.022, y, -.012], { ry: .35 }, () => eaten(m, left, R * .9, [1, 0, 0], { skin: 'fillet', tint: 0xe98f6c }, () => m.puck({ outline: O, h: .027, bevel: .2, rough: .0008, inner: 26, seg: 84, top: { skin: 'fillet', heat: .4, tint: (u, v) => { const k = Math.abs((v * 9 + .25 * Math.cos(u * TAU * 2)) % 1 - .5); return v > .955 ? 0x8a9290 : blend(0xea8a64, 0xf9d8bc, smooth(.36, .5, k) * .85 * smooth(.15, .4, v)) } }, side: { skin: 'fish', tint: 0x8c9698 } }))))
    m.item('bone', 'fish', () => { if (left < 1) m.at([-.03, y, .012], { ry: .5 }, () => bone(m, .026, .0028)); if (left > .5) m.at([-.022, y + .0268, -.018], () => m.ball([.0045, .0012, .004], { skin: 'bone', tint: 0xe8dcc0, seg: 12 })) })
    m.item('sauce', 'dairy', () => { if (left > 0) { m.at([.006, y - .0004, .034], { ry: .3 }, () => P.pool(m, { r: .03 * less(left), h: .0045, skin: 'cream', tint: 0xf4e3a2, oval: 1.35, lump: .22 })); if (left > .6) m.at([-.008, y + .024, .004], { rx: .28 }, () => P.pool(m, { r: .0155, h: .006, skin: 'cream', tint: 0xf6e8b0, lump: .3, oval: 1.3 })) } })
    m.item('cucumber', 'leaf', () => some(9, left, i => m.at([.058 - .001 * i * i * .35, y + .0012 + i * .0011, -.05 + i * .0098], { ry: i, rz: .1 }, () => cucumber(m))))
    m.item('herbs', 'leaf', () => { if (left > .6) { P.chopped(m, 18, { r: .012, y: y + .031, size: .0017 }); m.at([-.05, y + .004, .046], () => P.sprig(m, { s: 1.3 })) } })
    rest(m, left, .13)
  }, { size: .131, hot: true })
  dish('lambmint', 'Lamm mit Minzsauce', 'Lamb with mint sauce', 'main', 1700, (m, { left }) => {
    const b = W.plate(m, .145, 'gilt'), y = b.y
    smears(m, left, y)
    m.item('gravy', 'soup', () => { if (left > 0) m.at([-.02, y - .0004, -.03], () => P.pool(m, { r: .036 * less(left), h: .0018, tint: 0x5a2810, oval: 1.35 })) })
    m.item('lamb', 'meat', () => carve(m, share(5, left), y, { x: -.052, z: -.03, wid: .056, h: .042, step: .0145, turn: .12, face: pinkFace(0xc07060, 0x8a5038), rim: { skin: 'roast', tint: 0x7a4422 } }))
    spuds(m, [[.055, -.018], [.066, .012], [.044, .008], [.056, .038]].slice(0, share(4, left)), y, { r: .0135, tint: 0xc98a38, skin: 'fried' })
    m.at([.012, 0, .054], () => peas(m, share(62, left), y, .021))
    m.item('carrots', 'cooked', () => some(13, left, i => m.at([-.032 + (i % 5) * .005 - (i > 6 ? .004 : 0), y + Math.floor(i / 5) * .0045, .046 + (i % 3) * .009], { ry: .7 + m.r.range(-.35, .35) }, () => baton(m, carrots[i % 3]))))
    m.item('mint', 'leaf', () => { m.at([-.064, y, .024], () => { if (left > 0) P.pool(m, { r: .017 * less(left), h: .0026, skin: 'sauce', tint: 0x3f5a1c, lump: .2 }); P.chopped(m, share(60, left), { r: .015, y: .0028, size: .0021, tint: 0x3f7a26 }); if (left >= 1) m.at([0, .003, 0], () => { for (let i = 0; i < 5; i++) m.at([0, .002, 0], { ry: i * 1.3, rz: .35 }, () => m.leaf({ tint: 0x4a8a30, len: .014, wid: .0055, lobes: .1, curl: -.4 })) }) }) })
    rest(m, left, .13)
  }, { size: .131, hot: true, needs: ['potato'] })
  dish('ducklingapple', 'Gebratene Jungente mit Apfelmus', 'Roast duckling, apple sauce', 'main', 1650, (m, { left }) => {
    const b = W.plate(m, .145, 'gilt'), y = b.y, duck = { face: { skin: 'meat', tint: (u, v, p) => blend(0xa86a56, 0x7a4430, smooth(.5, 1, v)) }, rim: { skin: 'skin', tint: 0x8a4216 } }
    smears(m, left, y)
    m.item('gravy', 'soup', () => { if (left > 0) m.at([-.012, y - .0004, .004], () => P.pool(m, { r: .046 * less(left), h: .0018, tint: 0x64300f, oval: 1.25 })) })
    m.item('leg', 'meat', () => { if (left > .5) m.at([-.03, y, -.038], { ry: .25 }, () => leg(m, .92)); else m.at([-.04, y, -.04], { ry: .3 }, () => { bone(m, .058, .0036); m.at([.01, .003, .014], { ry: .5 }, () => bone(m, .04, .003)) }) })
    m.item('breast', 'meat', () => carve(m, share(6, left), y, { x: -.05, z: .014, wid: .058, h: .03, thick: .0065, step: .0135, lean: .42, turn: .1, ...duck }))
    m.item('sauce', 'fruit', () => { if (left > 0) m.at([.056, y, .034], () => P.mound(m, { r: .024 * less(left), h: .013, skin: 'porridge', tint: 0xdcb64e, lump: .22 })) })
    m.at([0, 0, 0], () => { m.item('cress', 'leaf', () => {}); if (left >= .5) m.at([.062, 0, -.028], () => cress(m, 14, .02, y)) })
    rest(m, left, .13)
  }, { size: .131, hot: true })
  dish('squabcress', 'Gebratene Jungtaube auf Kresse', 'Roast squab on wilted cress', 'main', 1700, (m, { left }) => {
    const b = W.plate(m, .145, 'gilt'), y = b.y
    smears(m, left, y)
    m.item('gravy', 'soup', () => { if (left > 0) m.at([.008, y - .0004, .008], () => P.pool(m, { r: .058 * less(left), h: .0016, tint: 0x5e2c10, oval: 1.15 })) })
    cress(m, share(74, left), .068, y)
    m.item('squab', 'meat', () => m.at([-.008, y + .004, 0], { ry: .5 }, () => { if (left > .5) P.bird(m, { s: .56, tint: 0x9a5526 }); else if (left > 0) { leg(m, .56, 0x9a5526); m.at([-.012, .001, .024], { ry: .4 }, () => m.cut([0, 0, 0], [1, 0, 0], { skin: 'meat', tint: 0xa0604c }, () => m.at([-.008, .012, 0], () => m.ball([.032, .015, .02], { skin: 'skin', tint: 0x9a5526, warp: .1, foot: .3, seg: 26 })))) } }))
    m.item('bones', 'meat', () => { if (left < 1) [[-.045, -.03, .4, .036], [-.05, -.012, 1.0, .028], [-.032, -.04, -.5, .024], [-.044, -.022, 2.2, .02]].slice(0, left > .5 ? 1 : 4).forEach(([x, z, ry, l], i) => m.at([x, y + (i > 2 ? .005 : 0), z], { ry }, () => bone(m, l, .0024))) })
    m.item('toast', 'bread', () => { if (left > .5) for (const a of [2.4, 3.3]) m.at([Math.cos(a) * .075, y + .002, -Math.sin(a) * .06], { ry: a, rz: .1 }, () => toast(m, .036, .007)) })
    rest(m, left, .13)
  }, { size: .131, hot: true })
  dish('asparagusvinaigrette', 'Spargelsalat mit Safranvinaigrette', 'Cold asparagus, saffron vinaigrette', 'starter', 1700, (m, { left }) => {
    const b = W.platter(m, .27, .18, 'gilt'), y = b.y, n = share(9, left)
    smears(m, left, y, { tint: 0xd9a92c, skin: 'honey', name: 'dressing', r: .04 })
    m.item('vinaigrette', 'honey', () => { if (left > 0) m.at([.008, y - .0002, .008], () => P.pool(m, { r: .04 * less(left), h: .0013, skin: 'honey', tint: 0xd8a420, oval: 1.8, lump: .35 })) })
    m.item('asparagus', 'cooked', () => { for (let i = 0; i < n; i++) { const top = i > 5; m.at([m.r.range(-.004, .004), y + (top ? .0105 : 0), top ? (i - 7) * .0128 : (i - 2.5) * .0128], { ry: m.r.range(-.05, .05) }, () => P.spear(m, { len: .165, r: .0058, tint: 0x86a048, tip: 0x5c7440 })) } })
    m.item('stubs', 'cooked', () => { if (left < 1) for (let i = 0; i < 4; i++) m.at([-.06 + i * .009, y, .036 - i * .004], { ry: 1 + i * .5 }, () => m.tube([[-.011, .005, 0], [.011, .005, 0]], .005, { skin: 'boiled', tint: 0xc9cfa0, seg: 11, steps: 3 })) })
    m.item('herbs', 'leaf', () => { P.chopped(m, share(40, left), { r: .022, y: y + (n > 6 ? .021 : .011), size: .0018 }) })
    m.item('pepper', 'pickled', () => some(12, left, () => m.at([m.r.range(-.04, .03), y + (n > 6 ? .0215 : .011), m.r.range(-.012, .012)], { ry: m.r() * 6 }, () => P.cube(m, .0032, { skin: 'peel', tint: 0xd9772a }))))
  }, { size: .137 })
  dish('foiegras', 'Gänseleberpastete mit Sellerie', 'Pâté de foie gras with celery', 'starter', 1780, (m, { left }) => {
    const b = W.plate(m, .125, 'gilt'), y = b.y
    const O = t => { const a = t * TAU; return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .62 * .029, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .62 * .022] }
    smears(m, left, y, { tint: 0xe4c9a0, skin: 'fat', stuff: 'cured', r: .04 })
    for (let i = 0; i < 2; i++) if (share(2, left) > i) m.piece('pate', 'meat', () => m.at([-.022 + i * .03, y + i * .0068, -.012 + i * .012], { ry: -.4 + i * .25, rz: i * .2 }, () => eaten(m, i ? 1 : Math.min(1, left * 2), .026, [1, 0, 0], { skin: 'fat', tint: 0xdcae90 }, () => m.puck({ outline: O, h: .0095, bevel: .12, seg: 60, inner: 18, top: { skin: 'fat', tint: (u, v, p) => Math.hypot(p[0] + .002, p[2]) < .0068 ? 0x1f1713 : v > .93 ? 0xf0dcaa : blend(0xd9a588, 0xeccdb0, clamp(.5 + noise(p[0] * 150, p[2] * 150, 4))) }, side: { skin: 'fat', tint: 0xecd8a4 } }))))
    m.item('aspic', 'sweet', () => some(20, left, () => m.at([-.05 + m.r.range(-.011, .011), y + m.r() * .004, .028 + m.r.range(-.012, .012)], { ry: m.r() * 6 }, () => P.cube(m, .0062, { skin: 'jelly', tint: 0xc98a2c }))))
    m.item('celery', 'root', () => some(4, left, i => m.at([.04 + i * .0095, y + .002, -.028 + i * .006], { ry: 1.15 + i * .13 }, () => { m.tube([[-.032, .003, 0], [0, .0045, 0], [.026, .006, 0]], v => .0062 - .0022 * v, { skin: 'leaf', tint: (u, v) => blend(0xe9ecc0, 0xb8cc7c, v), seg: 14, squash: .62, section: u => 1 - .5 * Math.exp(-(((u - .25) / .1) ** 2)) }); for (let j = 0; j < 4; j++) m.at([.025, .007, 0], { ry: (j - 1.5) * .5, rz: .3 }, () => m.leaf({ tint: 0xc4d27a, len: .016, wid: .006, lobes: .25 })) })))
    m.item('toast', 'bread', () => some(2, left, i => m.at([-.01 + i * .022, y + .001 + i * .006, .044], { ry: .3 + i * .6, rz: i * .12 }, () => toast(m, .042, .007))))
    crumbs(m, left, 16, { r: .05, y })
    rest(m, left, .112)
  }, { size: .113 })

  // ---- Saloon: dessert ------------------------------------------------------
  dish('peachchartreuse', 'Pfirsiche in Chartreusegelee', 'Peaches in Chartreuse jelly', 'sweet', 1850, (m, { left }) => {
    const b = W.plate(m, .125, 'cobalt'), y = b.y
    smears(m, left, y, { tint: 0xb9b43a, skin: 'jelly', stuff: 'sweet', r: .034 })
    m.item('jelly', 'sweet', () => { if (left > 0) m.at([0, y, 0], { ry: 2.2 }, () => P.jellymould(m, { r: .042, h: .046, left, flutes: 10, tint: v => blend(0xb4bc3c, 0xdeda78, v) })) })
    const half = () => m.at([0, .0005, 0], () => m.ball([.021, .0165, .021], { skin: 'pulp', foot: .98, warp: .03, seg: 30, tint: (u, v, p) => blend(0xf0a83c, 0xd8583a, clamp(.35 * noise(p[0] * 60, 3, p[2] * 60) + p[0] * 18 + .15)) }))
    for (let i = 0; i < share(5, left); i++) { const a = i / 5 * TAU + .5; m.piece('peach', 'fruit', () => m.at([Math.cos(a) * .062, y, Math.sin(a) * .062], { ry: -a, s: .82 }, half)) }
    m.item('cream', 'dairy', () => { if (left >= 1) m.at([0, y + .0425, 0], () => P.rosette(m, { r: .011, h: .012 })); some(5, left, i => { const a = (i + .5) / 5 * TAU + .5; m.at([Math.cos(a) * .061, y, Math.sin(a) * .061], () => P.rosette(m, { r: .008, h: .009 })) }) })
    if (left < 1) m.at([.03, .011, .055], { ry: Math.PI / 2 - .4, rz: -.1 }, () => W.cutlery(m, 'spoon', 'plated'))
  }, { size: .113 })
  dish('eclairs', 'Schokoladen- und Vanille-Eclairs', 'Chocolate and vanilla éclairs', 'sweet', 1860, (m, { left }) => {
    const b = W.platter(m, .27, .19, 'cobalt'), y = b.y + .0009
    m.at([0, 0, 0], { s: [1.12, 1, .8] }, () => doily(m, .088, b.y))
    m.item('pastry', 'cake', () => {}); m.item('icing', 'sweet', () => {})
    for (let i = 0; i < share(5, left); i++) { const choc = i % 2 === 0, k = left < 1 && i === share(5, left) - 1 ? .55 : 1
      m.at([[-.052, -.018, .016, .05, -.003][i], y + (i === 4 ? .029 : 0), i === 4 ? 0 : .002], { ry: Math.PI / 2 + (i === 4 ? -.35 : m.r.range(-.07, .07)) }, () => eaten(m, k, .05, [1, 0, 0], { skin: 'cream', tint: 0xf6e8bc }, () => {
        const body = { pow: 2.7, warp: .05, seg: 34 }
        m.item('pastry', 'cake', () => { m.at([0, .009, 0], () => m.ball([.053, .0098, .0158], { ...body, skin: 'pastry', tint: 0xc98a3c, foot: .35 })); m.at([0, .0195, 0], () => m.ball([.0525, .0082, .0155], { ...body, skin: 'pastry', tint: 0xc2813a })) })
        m.item('cream', 'dairy', () => m.at([0, .0148, 0], () => m.ball([.0505, .0042, .0152], { ...body, skin: 'cream', tint: 0xf8ecc8, warp: .1, freq: 5 })))
        m.item('icing', 'sweet', () => m.at([0, .0222, 0], () => m.ball([.049, .0075, .0136], { ...body, skin: choc ? 'choco' : 'icing', tint: choc ? 0x3a190b : 0xf1dda6, warp: .06, freq: 3 })))
      })) }
    crumbs(m, left, 40, { r: .06, y: y + .0006, tint: 0xc98a3c, skin: 'pastry', stuff: 'cake' })
  }, { size: .137, needs: ['cocoa'] })
  dish('frenchice', 'Vanilleeis im Silberbecher', 'French ice cream in a silver cup', 'sweet', 1800, (m, { left }) => {
    m.at([0, 0, 0], () => W.plate(m, .088, 'gilt', { deep: .01 }))
    const up = .006
    m.at([0, up, 0], () => { const c = W.icecup(m)
      m.item('ice', 'dairy', () => { if (left <= 0) return m.at([0, c.y + .001, 0], () => P.pool(m, { r: .016, h: .002, skin: 'cream', tint: 0xf3e4b2 })); m.at([0, c.y + .001, 0], () => P.mound(m, { r: .026 * less(left), h: .016, skin: 'cream', tint: 0xf5e7b8, lump: .2 })); some(3, left, i => { const a = i * TAU / 3 + .5; m.at([Math.cos(a) * .0135, c.y + .02, Math.sin(a) * .0135], () => m.ball([.0185, .017, .0185], { skin: 'curd', tint: 0xf4e4b0, warp: .09, freq: 4, seg: 34 })) }); if (left >= 1) m.at([0, c.y + .038, 0], () => m.ball([.0175, .016, .0175], { skin: 'curd', tint: 0xf6e8b8, warp: .09, freq: 4, seg: 34 })) })
      m.item('wafer', 'rusk', () => some(2, left >= 1 ? 1 : left / 2, i => m.at([-.012 + i * .012, c.y + .03, -.013 - i * .004], { ry: Math.PI / 2 - .5 + i * .55, rx: 0 }, () => m.at([0, 0, 0], { rx: 0, rz: 1.25 }, () => m.sheet({ nu: 30, nv: 16, wrap: false, skin: 'seed', heat: .2, tint: (u, v) => v > .94 || Math.abs((u * 8) % 1 - .5) > .4 || Math.abs((v * 6) % 1 - .5) > .4 ? 0xc98a40 : 0xf4d596, f: (u, v) => { const a = (u - .5) * 1.25, r = .012 + .046 * v; return [Math.cos(a) * r, .0011 * Math.max(Math.abs((u * 8) % 1 - .5) > .38, Math.abs((v * 6) % 1 - .5) > .38), Math.sin(a) * r] } })))))
    })
    if (left < 1) m.at([.047, .0125, .012], { ry: Math.PI / 2, s: .62 }, () => W.cutlery(m, 'spoon', 'plated'))
  }, { size: .08 })
  dish('fruitstand', 'Obst in der Kristallschale', 'Fruit in a cut-glass stand', 'sweet', 1850, (m, { left }) => {
    const b = W.cutbowl(m, .118, .052, { stem: .085 }), y = b.y + .004
    const at = [['orange', .05, .03, .008], ['apple', -.045, .036, .008], ['pear', .002, -.056, .006], ['orange', .058, -.032, .01], ['apple', -.058, -.026, .009], ['orange', 0, .004, .034], ['apple', .012, .062, .02], ['pear', -.018, -.012, .056]]
    at.slice(0, share(at.length, left)).forEach(([k, x, z, h]) => m.piece(k, 'fruit', () => m.at([x, y + h, z], () => k === 'orange' ? P.citrus(m, { r: .031, tint: 0xe88a1c }) : k === 'pear' ? P.pear(m, { r: .027 }) : P.apple(m, { r: .03, tint: m.r.pick([0xa8241c, 0xb8361e]) }))))
    m.item('grapes', 'berry', () => { if (left > .3) for (const [a, n, tint] of [[.6, 34, 0x3a1c40], [3.7, 34, 0x9fae4a]]) m.at([Math.cos(a) * .088, b.h + .004, Math.sin(a) * .088], { ry: -a }, () => { for (let i = 0; i < n; i++) { const t = i / n, w = .024 * Math.sin(Math.PI * Math.min(1, t * .85 + .15)), q = m.r() * TAU; m.at([.012 + .03 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) + Math.cos(q) * w * .55, .016 - .078 * Math.max(0, t - .22) + .004, Math.sin(q) * w], () => m.ball([.0088, .0096, .0088], { skin: 'bloom', tint: shade(tint, m.r.range(.75, 1.25)), seg: 14, warp: .02 })) } m.tube([[-.012, .02, 0], [.004, .026, .002], [.02, .018, 0], [.036, .0, 0]], .0016, { skin: 'root', tint: 0x6c5a26, seg: 6 }) }) })
    m.item('stalks', 'fruit', () => { if (left < 1) m.at([-.02, b.y + .002, .03], () => m.tube([[-.02, .002, 0], [0, .004, .004], [.018, .002, -.002]], .0014, { skin: 'root', tint: 0x6c5a26, seg: 6 })) })
  }, { size: .135 })
  dish('cheeseboard', 'Stilton, Cheddar und Edamer', 'Stilton, Cheddar and Edam with biscuits', 'snack', 1730, (m, { left }) => {
    const b = W.platter(m, .36, .235, 'plated'), y = b.y, k = less(left)
    if (left > 0) {
      m.piece('stilton', 'cheese', () => m.at([-.075, y, -.018], { ry: .3 }, () => P.round(m, { r: .052, left: .62 * left, turn: 2.8, edge: .004, wobble: .02, layers: [{ h: .066, skin: 'cheese', tint: (u, v) => { const n = noise(u * 9, v * 9, 3), q = noise(u * 26 + 4, v * 26, 1); return Math.abs(n) < .055 || q > .42 ? 0x4e6a70 : 0xf2e4b8 } }], side: { skin: 'rind', tint: 0x9a7a4e }, top: { skin: 'rind', tint: 0xa88a5c } })))
      m.piece('cheddar', 'cheese', () => m.at([.028, y, -.048], { ry: -.25 }, () => m.cut([.037 * (left * 2 - 1), 0, 0], [1, 0, 0], { skin: 'cheese', tint: 0xefb850 }, () => { m.block([.074, .048, .05], { skin: 'cheese', tint: (u, v, p) => p[2] < -.0225 ? 0xb89a66 : 0xeeb44c, round: .06, warp: .02, seg: 34 }) })))
      m.piece('edam', 'cheese', () => m.at([.098, y, .006], { ry: -1.2 }, () => m.cut([0, 0, 0], [1, 0, 0], { skin: 'cheese', tint: (x, Y) => Y < .003 || Y > .0625 ? 0xb0201c : 0xffdf8c }, () => m.at([0, .032, 0], () => m.ball([.04 * k, .034, .04 * k], { skin: 'glaze', tint: 0xb0201c, warp: .01, foot: .08, seg: 40 })))))
    }
    m.item('biscuits', 'rusk', () => some(6, left, i => m.at([-.018 + i * .0125, y + .009, .05 + (i % 2) * .003], { rz: 1.05, ry: m.r.range(-.08, .08) }, () => biscuit(m, .021, .0038))))
    m.item('celery', 'root', () => some(3, left, i => m.at([-.085 + i * .008, y + .001, .058 + i * .008], { ry: .12 * i }, () => m.tube([[-.036, .003, 0], [0, .0045, 0], [.036, .006, 0]], v => .0062 - .0022 * v, { skin: 'leaf', tint: (u, v) => blend(0xe9ecc0, 0xb8cc7c, v), seg: 14, squash: .62, section: u => 1 - .5 * Math.exp(-(((u - .25) / .1) ** 2)) }))))
    crumbs(m, left, 40, { r: .085, y, tint: 0xecc468, skin: 'cheese', stuff: 'cheese' })
  }, { size: .183 })
  dish('demitasse', 'Mokka in der Goldrandtasse', 'Black coffee in a gilt cup', 'drink', 1800, (m, { left }) => W.cup(m, .031, .052, 'gilt', { liquid: 0x1c0d06, fill: left }), { size: .058, hot: true, needs: ['coffee'] })

  // ---- Luncheon buffet ------------------------------------------------------
  dish('dressedsalmon', 'Kalter Lachs mit Mayonnaise', 'Salmon mayonnaise', 'main', 1850, (m, { left }) => {
    const b = W.platter(m, .56, .235, 'plated'), y = b.y, L = .42, flesh = { skin: 'fillet', tint: 0xe98f6c }
    m.item('salad', 'leaf', () => { for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; m.at([Math.cos(a) * .2, y - .001, Math.sin(a) * .068], { ry: -a + m.r.range(-.3, .3) }, () => P.lettuce(m, 2, { r: .036, tint: 0x84a840 })) } })
    m.item('salmon', 'fish', () => { if (left > 0) m.at([0, y + .003, 0], () => eaten(m, left, L * .36, [1, 0, 0], flesh, () => P.fish(m, { len: L, tint: 0x7d8c94, belly: 0xe4e2dc }))) })
    m.item('bone', 'fish', () => { if (left < 1) { const x0 = L * .36 * (left * 2 - 1), n = Math.round((L * .4 - x0) / .011); m.tube([[x0 - .01, y + .016, 0], [L * .2, y + .014, 0], [L * .4, y + .012, 0]], .0022, { skin: 'bone', tint: 0xe8dcc0, seg: 7 }); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const x = x0 + i * .011, w = .03 * (1 - i / n) + .006; m.tube([[x, y + .015, 0], [x + .006, y + .013, e * w * .6], [x + .012, y + .008, e * w]], .0006, { skin: 'bone', tint: 0xeee4cc, seg: 5, steps: 2 }) } } })
    // Cucumber laid like scales over the middle of the fish.
    const H = (x, z) => { const v = x / (L * .86) + .5, w = L * .115 * Math.sin(Math.PI * clamp(v * .93 + .035) ** .72) ** .9; return y + .003 + L * .047 + w * .44 * Math.sqrt(Math.max(0, 1 - (z / w) ** 2)) }
    m.item('cucumber', 'leaf', () => { const end = left >= 1 ? 9 : L * .36 * (left * 2 - 1) - .012; for (let i = 0; i < 17; i++) for (let j = -2; j <= 2; j++) { const x = -.088 + i * .0125 + (j & 1) * .006, z = j * .0142; if (x < end) m.at([x, H(x, z) + .0006, z], { rx: j * .3, ry: 0 }, () => m.at([0, 0, 0], { rz: .1 }, () => cucumber(m, .0102, .0013))) } })
    m.item('mayonnaise', 'dairy', () => { for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, x = Math.cos(a) * .205, z = Math.sin(a) * .066; if (left >= 1 || x < .41 * (left - .5)) m.at([x, y + .008, z], () => P.rosette(m, { r: .0092, h: .0105, tint: 0xf6e6a4 })) } })
    m.item('lemon', 'fruit', () => some(6, left, i => m.at([-.14 + i * .056, b.floor(-.14 + i * .056, .086) + .003, (i & 1 ? 1 : -1) * .078], { rx: (i & 1 ? -1 : 1) * .35 }, () => P.citrusSlice(m, { r: .016, h: .0032 }))))
  }, { size: .283 })
  dish('vealhampie', 'Kalbfleisch-Schinken-Pastete mit Ei', 'Veal and ham pie with egg', 'main', 1750, (m, { left }) => {
    const b = W.platter(m, .36, .215, 'gilt'), y = b.y, L = .2, w = .092, h = .078, k = left * .72
    const inside = (_, Y, z) => { const e = Math.hypot((Y - y - h * .5) * 1.05, z * .95), edge = Math.min(Y - y, y + h * .93 - Y, w * .47 - Math.abs(z)); return edge < .006 ? 0xdcae66 : edge < .0085 ? 0xd8a040 : e < .0125 ? 0xf0b030 : e < .0205 ? 0xf8f3e6 : blend(0xc98470, 0xecc4a8, clamp(.5 + noise(Y * 160, z * 160, 5) * 1.5)) }
    const body = () => {
      m.block([L, h, w], { skin: 'pastry', tint: (u, v, p) => blend(0xb87630, 0x8a4c18, clamp(p[1] / h + .35 + noise(p[0] * 30, p[1] * 30, p[2] * 30) * .5)), round: .07, warp: .012, seg: 64, heat: .7 })
      for (let i = 0; i < 40; i++) for (const e of [-1, 1]) m.at([(i / 39 - .5) * L * .95, h * .97, e * w * .455], () => m.ball([.0034, .0052, .0058], { skin: 'pastry', tint: 0xc07c34, seg: 11, shape: q => { q[2] += q[1] * .3 * e; return q } }))
      for (let i = 0; i < 6; i++) for (const e of [-1, 1]) m.at([-L * .36 + i * L * .145, h, 0], { ry: e * 1.0 }, () => m.leaf({ skin: 'pastry', tint: 0xa8662a, len: .031, wid: .0095, curl: .1, fold: .25 }))
    }
    m.item('pie', 'pie', () => { if (left > 0) m.at([-.03, y, -.008], { ry: -.3 }, () => { const own = m.local(); m.cut([L * (k - .5), 0, 0], [1, 0, 0], { skin: 'mince', tint: (x, Y, z) => inside(x, Y, own(x, Y, z).z) }, body) }) })
    if (left > 0) m.piece('slice', 'pie', () => m.at([.122, y + .0005, .018], { ry: -.42, rz: .02 }, () => m.puck({ outline: t => { const a = t * TAU, q = (x, e) => Math.sign(x) * Math.abs(x) ** e; return [q(Math.cos(a), .2) * h / 2 - h / 2 * .96, q(Math.sin(a), .2) * w / 2] }, h: .011, bevel: .08, seg: 80, inner: 28, top: { skin: 'mince', heat: .1, tint: (u, v, p) => inside(0, y - p[0] + .0015, p[2]) }, side: { skin: 'pastry', tint: 0xa8662a } })))
    parsley(m, .03, y + .002, .078, 1.2); parsley(m, -.128, y + .003, .022, 1.2)
    crumbs(m, left, 60, { r: .075, y, tint: 0xc98a44, skin: 'pastry', stuff: 'pie', size: .0022 })
  }, { size: .18 })
  dish('roastbeefjoint', 'Kaltes Roastbeef mit Meerrettich', 'Cold sirloin of beef with horseradish', 'main', 1700, (m, { left }) => {
    const b = W.platter(m, .42, .27, 'plated'), y = b.y, face = { skin: 'meat', tint: (u, v, p) => v > .93 ? 0xead0a8 : blend(blend(0xb04a40, 0x7c3e2a, smooth(.55, .92, v)), 0xe8c4a4, clamp(noise(p[1] * 90, p[2] * 90, 2) * 1.6 - .35)) }
    m.item('juice', 'soup', () => m.at([.03, y - .0004, .01], () => P.pool(m, { r: .046, h: .0009, tint: 0x6e2a16, oval: 1.5, lump: .4 })))
    m.item('joint', 'meat', () => { if (left > 0) m.at([-.035, y, -.022], { ry: .12 }, () => { P.long(m, { len: .235, wid: .135, h: .098, left: Math.max(.12, left * .74), end: .35, skin: 'roast', tint: 0x5e2c14, cut: face, rim: 0x3e1a0a, warp: .09 }); const E = -.235 / 2 + Math.max(.12, left * .74) * .235; for (let i = 0; i < 5; i++) { const x = -.085 + i * .034; if (x < E - .006) m.tube(Array.from({ length: 11 }, (_, j) => { const a = (j / 10 * 1.24 - .12) * Math.PI, e = Math.sqrt(1 - Math.abs(x / .1175) ** 6.7); return [x + .003 * Math.sin(j), .0343 + Math.sin(a) * .0505 * e, Math.cos(a) * .069 * e] }), .0011, { skin: 'root', tint: 0xd9c49a, seg: 6, steps: 3 }) } }) })
    for (let i = 0; i < share(4, left); i++) m.piece('slice', 'meat', () => m.at([.1 + i * .0125, y + .001 + i * .0036, .006 + i * .004], { ry: 1.5 - i * .1, rz: .06 }, () => P.slice(m, { wid: .118, h: .078, thick: .0036, face: { ...face, tint: (u, v, p) => v > .95 ? 0xead0a8 : blend(blend(0xb04a40, 0x7c3e2a, smooth(.6, .95, v)), 0xe8c4a4, clamp(noise(p[0] * 90, p[2] * 90, 2) * 1.6 - .35)) }, rim: roastRim, wave: .5 })))
    m.item('horseradish', 'root', () => left > 0 && m.at([-.02, 0, .086], () => P.strands(m, share(70, left), { r: .026, h: .015, len: .026, w: .0008, skin: 'root', tint: 0xf3ecd8, y })))
    m.at([0, 0, 0], () => { for (const [x, z] of [[-.145, .052], [.05, -.093]]) m.at([x, 0, z], () => cress(m, share(18, Math.max(left, .3)), .027, y)) })
  }, { size: .212 })
  dish('coldham', 'Kalter Schinken mit Nelken', 'Cold Cumberland ham with cloves', 'main', 1600, (m, { left }) => {
    const b = W.platter(m, .4, .26, 'plated'), y = b.y, a = .118, c = .078, h = .062
    const R = q => { const k = q[0] / a; q[2] *= 1 - .3 * Math.max(0, k) ** 1.5 + .04 * k; q[1] *= 1 - .34 * Math.max(0, k) ** 1.6; return q }
    const x1 = a * (left * 1.55 - 1)
    // The cut face in the frame of the ham: how much of the full section is left where the knife went through.
    const at = -x1 / a, core = Math.sqrt(Math.max(0, 1 - at * at)), tall = h * core * (1 - .34 * Math.max(0, at) ** 1.6), wide = c * core * (1 - .3 * Math.max(0, at) ** 1.5 + .04 * at)
    m.item('ham', 'cured', () => { if (left > 0) m.at([-.014, y + .05, -.006], { ry: Math.PI - .32 }, () => { const own = m.local(); m.cut([-x1, 0, 0], [-1, 0, 0], { skin: 'meat', tint: (x, Y, z) => { const q = own(x, Y, z), e = Math.hypot(q.y / tall, q.z / wide); return e > .97 ? 0x8a4c20 : e > .84 ? 0xf3dcc4 : Math.hypot((q.y + .014) / .011, (q.z + .006) / .012) < 1 ? (Math.hypot(q.y + .014, q.z + .006) < .006 ? 0xd8b89a : 0xefe2cc) : blend(0xcf7468, 0xe4a08e, clamp(.4 + noise(q.y * 50, q.z * 50, 4) * 1.4)) } }, () => {
      m.ball([a, h, c], { skin: 'skin', warp: .03, seg: 80, foot: .2, tint: (u, v, p) => { const g = t => Math.abs(((t / .021 + 90) % 1) - .5); return p[1] > .004 ? blend(0xb06a28, 0x6a3510, smooth(.4, .5, Math.max(g(p[0] + p[2]), g(p[0] - p[2])))) : 0x9a5a28 }, shape: R })
      for (let i = -8; i <= 8; i++) for (let j = -7; j <= 7; j++) { const x = (i + j) * .0105, z = (i - j) * .0105, k = x / a, w = c * (1 - .3 * Math.max(0, k) ** 1.5 + .04 * k), q = 1 - (x / a) ** 2 - (z / w) ** 2; if (q > .14) m.at([x, h * Math.sqrt(q) * (1 - .34 * Math.max(0, k) ** 1.6), z], () => m.ball([.0015, .0022, .0015], { skin: 'choco', tint: 0x2a150a, seg: 7, warp: .2 })) }
    }) }) })
    // The shank wears a paper frill.
    m.item('bone', 'cured', () => m.at([-.109, y + .03, -.037], { ry: Math.PI - .32 }, () => { if (left > 0) m.tube([[-.01, .008, 0], [.024, .006, 0], [.05, .004, 0]], v => .017 - .006 * v, { skin: 'skin', tint: 0x9a5a28, seg: 16 }); else m.at([.062, -.026, 0], { rz: .03 }, () => bone(m, .1, .009)) }))
    ware(m, () => { if (left > 0) m.at([-.135, y + .034, -.046], { ry: Math.PI - .32 }, () => { for (let i = 0; i < 26; i++) { const t = i / 26 * TAU; m.tube([[-.004, Math.sin(t) * .0125, Math.cos(t) * .0125], [.014, Math.sin(t) * .017, Math.cos(t) * .017], [.026, Math.sin(t) * .013, Math.cos(t) * .013]], .0016, { skin: 'paper', tint: 0xfaf6ec, seg: 5, steps: 3, squash: .5 }) } m.tube([[-.012, 0, 0], [.004, 0, 0]], .0135, { skin: 'paper', tint: 0xfaf6ec, seg: 20 }) }) })
    for (let i = 0; i < share(4, left); i++) m.piece('slice', 'cured', () => m.at([.108 + i * .011, y + .001 + i * .003, -.008 + i * .006], { ry: 1.35 - i * .12 }, () => P.slice(m, { wid: .105, h: .07, thick: .003, wave: .8, face: { skin: 'meat', tint: (u, v, p) => v > .84 ? 0xf3dcc4 : blend(0xcf7468, 0xe4a08e, clamp(.4 + noise(p[0] * 50, p[2] * 50, 4) * 1.4)) }, rim: { skin: 'skin', tint: 0x9a5a28 } })))
    parsley(m, .03, y + .003, .098, 1.8); parsley(m, .05, y + .003, -.096, 1.8)
    crumbs(m, left, 20, { r: .07, y, tint: 0xd98a78, skin: 'meat', stuff: 'cured' })
  }, { size: .202 })
  dish('pottedshrimps', 'Krabben in Butter', 'Potted shrimps', 'starter', 1750, (m, { left }) => {
    const b = W.plate(m, .11, 'gilt'), y = b.y
    m.at([-.012, y - .001, -.012], () => { const c = W.bowl(m, .034, .028, 'plain', { foot: .8 }), f = c.fill(.18 + .6 * left)
      m.item('butter', 'dairy', () => { if (left > 0) P.fill(m, f, { skin: 'fat', tint: 0xf0cc58, lumps: .0008 }); else m.at([.004, c.y, 0], () => P.pool(m, { r: .012, h: .0008, skin: 'fat', tint: 0xf0cc58 })) })
      m.item('shrimps', 'fish', () => some(9, left, i => { const a = i * 2.39996, d = Math.sqrt(i / 9) * .02; m.at([Math.cos(a) * d, f.y - .0015, Math.sin(a) * d], { ry: a * 2 }, () => shrimp(m, .52, 0xe07a52, 0xf6cbb0)) })) })
    m.item('toast', 'bread', () => some(3, left, i => m.at([.04 + i * .004, y + i * .0062, -.012 + i * .017], { ry: .5 + i * .3, rz: .1 * i }, () => toast(m, .042, .007))))
    m.piece('lemon', 'fruit', () => m.at([-.022, y, .044], { rx: .25 }, () => P.citrusSlice(m, { r: .017, h: .005 })))
    parsley(m, .02, y + .002, .046, 1.1)
    crumbs(m, left, 16, { r: .05, y })
  }, { size: .1 })
  dish('buffetsalad', 'Salat mit Roter Bete und Tomaten', 'Lettuce, beetroot and tomatoes', 'starter', 1850, (m, { left }) => {
    const b = W.cutbowl(m, .115, .085)
    m.item('leaves', 'leaf', () => { for (let i = 0; i < share(30, left); i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / 30) * .075; m.at([Math.cos(a) * d, Math.max(b.floor(Math.cos(a) * d, Math.sin(a) * d) + .006, (left >= 1 ? .05 : .02) + .02 * (1 - d / .08) + (i % 3) * .004), Math.sin(a) * d], { ry: -a, rz: .5 * d / .08 }, () => m.leaf({ len: .05, wid: .024, curl: .5, tip: .2, ruffle: .005, waves: 3, nu: 14, nv: 22, tint: (u, v) => blend([0x6f9a30, 0x86ac40, 0x9cbc58][i % 3], 0xe8efbc, clamp(.9 - v * 1.4 + (Math.abs(u - .5) < .06 ? .4 : 0))) })) } m.at([0, .034, 0], () => { if (left > 0) m.ball([.05, .022 * less(left), .05], { skin: 'leaf', tint: 0x8aac48, warp: .3, freq: 4, foot: .98, seg: 26 }) }) })
    const top = left >= 1 ? .082 : .05
    m.item('beet', 'cooked', () => some(9, left, i => { const a = i / 9 * TAU; m.at([Math.cos(a) * .042, top - .006, Math.sin(a) * .042], { ry: -a, rz: .34 }, () => m.puck({ r: .0165, h: .0038, bevel: .2, seg: 26, inner: 8, top: { skin: 'root', tint: (u, v) => Math.sin(v * 22) > .55 ? 0x9a2248 : 0x6a0e2c }, side: { skin: 'root', tint: 0x5a0c26 } })) }))
    m.item('tomato', 'fruit', () => some(5, left, i => { const a = i / 5 * TAU + .3; m.at([Math.cos(a) * .017, top + .002, Math.sin(a) * .017], { ry: -a, rz: .4 }, () => m.ball([.017, .0095, .0098], { skin: 'berry', tint: 0xc42a16, seg: 20 })) }))
    m.item('dressing', 'honey', () => m.at([0, .0125, 0], () => P.pool(m, { r: .021, h: .0006, skin: 'honey', tint: 0xc8a43a, lump: .6 })))
  }, { size: .117, needs: ['tomato'] })
  dish('lagertankard', 'Münchner Bier im Silberkrug', 'Iced lager in a silver tankard', 'drink', 1870, (m, { left }) => W.mug(m, .044, .125, 'plated', { liquid: 0xd89a2c, fill: left }), { size: .078 })

  // ---- Second class ---------------------------------------------------------
  dish('entreedish', 'Gemüse unter der Silberhaube', 'Vegetables under a silver cover', 'main', 1800, (m, { left }) => {
    const b = W.platter(m, .29, .205, 'plated', { deep: .024 }), y = b.y
    m.at([-.05, 0, 0], () => peas(m, share(190, left), y, .04))
    m.item('butter', 'dairy', () => { if (left > .5) m.at([-.05, y + .017, 0], () => m.block([.014, .007, .014], { skin: 'fat', tint: 0xf4d060, round: .2 })) })
    spuds(m, [[.02, -.03], [.052, -.036], [.024, .004], [.058, -.002], [.03, .038], [.064, .032], [.084, -.014], [.088, .014]].slice(0, share(8, left)), y, { r: .0155 })
    m.item('herbs', 'leaf', () => m.at([.05, 0, 0], () => P.chopped(m, share(40, left), { r: .036, y: y + .026, size: .0019 })))
    smears(m, left, y, { tint: 0xe9d27a, skin: 'fat', stuff: 'dairy', r: .05 })
    // The cover is lifted as soon as the first guest is served.
    if (left >= 1) m.at([0, .0225, 0], () => W.cloche(m, .272, .188, .082))
  }, { size: .148, hot: true, needs: ['potato'] })
  dish('bakedhaddock', 'Überbackener Schellfisch mit scharfer Sauce', 'Baked haddock with sharp sauce', 'main', 1750, (m, { left }) => {
    const b = W.plate(m, .14, 'blueline'), y = b.y
    smears(m, left, y, { tint: 0xb87a30 })
    m.item('fish', 'fish', () => { if (left > 0) m.at([-.012, y, -.024], { ry: .15 }, () => eaten(m, left, .056, [1, 0, 0], { skin: 'fillet', tint: 0xf6efe0 }, () => { const s = m.r() * 90; m.puck({ outline: t => { const a = t * TAU, c = Math.cos(a), q = Math.sin(a); return [c * .062, q * .027 * (1 - .28 * c) * (1 + .05 * noise(c * 3 + s, q * 3, 1))] }, h: .013, bevel: .5, dome: .008, rough: .0014, inner: 26, seg: 70, top: { skin: 'fillet', heat: .8, tint: (u, v, p) => blend(0xf4e6c4, 0xb87430, clamp(.25 + noise(p[0] * 55 + s, p[2] * 90, 2) * 1.2 + .3 * smooth(.6, 1, v)) * .8) }, side: { skin: 'fillet', tint: 0xf0e4ca } }); for (let i = 0; i < 70; i++) { const x = m.r.range(-.05, .042), z = m.r.range(-.017, .017); m.at([x, .0126 + .008 * (1 - (x / .062) ** 2 - (z / .025) ** 2), z], () => m.ball(m.r.range(.0008, .0019), { skin: 'crumb', tint: 0xb8742c, warp: .3, seg: 6 })) } })) })
    m.item('sauce', 'soup', () => { if (left > 0) m.at([-.012, y - .0004, .008], () => P.pool(m, { r: .03 * less(left), h: .0028, tint: 0xa8621e, oval: 1.9, lump: .25 })) })
    spuds(m, [[-.03, .05], [.0, .055], [.03, .048]].slice(0, share(3, left)), y)
    m.at([.066, 0, .008], () => peas(m, share(46, left), y, .018))
    m.piece('lemon', 'fruit', () => m.at([.058, y + .001, -.036], { rx: -.2 }, () => P.citrusSlice(m, { r: .0155, h: .0035 })))
    m.item('herbs', 'leaf', () => m.at([-.002, 0, .052], () => P.chopped(m, share(16, left), { r: .03, floor: (x, z) => y + (left >= .6 ? .031 - Math.min(Math.abs(x + .028), Math.abs(x - .002), Math.abs(x - .032)) ** 2 * 26 - z * z * 26 : .0004), size: .0017 })))
    rest(m, left, .126)
  }, { size: .127, hot: true, needs: ['potato'] })
  dish('curriedchicken', 'Hühnercurry mit Reis', 'Curried chicken and rice', 'main', 1780, (m, { left }) => {
    const b = W.plate(m, .14, 'blueline'), y = b.y
    smears(m, left, y, { tint: 0xc08a1c })
    m.item('curry', 'soup', () => { if (left > 0) m.at([.03, y, .004], () => P.pool(m, { r: .042 * less(left), h: .0065, tint: 0xb87a18, skin: 'sauce', lump: .18, oval: .95 })) })
    m.item('chicken', 'meat', () => m.at([.03, 0, .004], () => chunks(m, share(17, left), { r: .034 * Math.max(.6, less(left)), size: .0098, floor: y + .0035, tint: [0xd8a040, 0xc8902c, 0xe0b868], skin: 'meat', tall: .25 })))
    m.item('rice', 'cooked', () => { if (left > 0) m.at([-.042, y - .001, -.002], () => { P.mound(m, { r: .037 * less(left), h: .02, skin: 'curd', tint: 0xeee8d8, lump: .08 }); grains(m, share(420, left), { r: .037 * less(left), floor: dome(.0375 * less(left), .0205), tint: [0xf8f4e8, 0xf0e9d6], size: .0034 }) }) })
    m.item('onion', 'cooked', () => some(14, left, () => m.at([.03 + m.r.range(-.028, .028), y + .0075, .004 + m.r.range(-.026, .026)], { ry: m.r() * 6 }, () => P.cube(m, .0044, { skin: 'kraut', tint: 0xe6c060 }))))
    m.item('herbs', 'leaf', () => m.at([.03, 0, .004], () => P.chopped(m, share(34, left), { r: .034, y: y + .02, size: .0018 })))
    rest(m, left, .126)
  }, { size: .127, hot: true })
  dish('plumpudding', 'Plumpudding mit süßer Sauce', 'Plum pudding with sweet sauce', 'sweet', 1700, (m, { left }) => {
    const b = W.plate(m, .125, 'blueline'), y = b.y, r = .052, H = .058
    const bits = (x, Y, z) => { const n = noise(x * 210 + 5, Y * 210, z * 210), k = noise(x * 170, Y * 170 + 9, z * 170); return n > .34 ? 0x1c0c08 : k > .4 ? 0xc07a2c : blend(0x4a2412, 0x6a3a1c, .5 + n) }
    m.item('pudding', 'rusk', () => { if (left > 0) m.at([0, y, 0], { ry: -.75 }, () => eaten(m, left, r, [1, 0, 0], { skin: 'mince', tint: bits }, () => { m.sheet({ nu: 64, nv: 34, skin: 'mince', heat: .5, tint: (u, v, p) => bits(...p), f: (u, v) => { const a = u * TAU, k = v * Math.PI, c = Math.cos(k), q = Math.sin(k) ** .8; return [Math.cos(a) * r * q * (1 - .1 * c), H * (.5 + .5 * Math.sign(c) * Math.abs(c) ** .85), Math.sin(a) * r * q * (1 - .1 * c)] } }) })) })
    m.item('sauce', 'dairy', () => { if (left > 0) { m.at([0, y - .0004, 0], () => P.pool(m, { r: .064 * (.55 + .45 * less(left)), h: .0024, skin: 'cream', tint: 0xf3e2ae, lump: .16 })); if (left > .4) m.at([0, y, 0], { ry: -.75 }, () => m.cut([left >= 1 ? 1 : r * (left * 2 - 1) - .0012, 0, 0], [1, 0, 0], { skin: 'cream', tint: 0xf3e2ae }, () => { const s = m.r() * 90; m.sheet({ nu: 96, nv: 22, skin: 'cream', tint: 0xf5e6b6, f: (u, v) => { const a = u * TAU, run = .3 + .17 * Math.max(0, noise(Math.cos(a) * 3.2 + s, Math.sin(a) * 3.2, 1)) * 2.2, k = v * run * Math.PI, c = Math.cos(k), q = Math.sin(k) ** .8, t = .0022 * (1 - v ** 8); return [Math.cos(a) * (r * q * (1 - .1 * c) + t), H * (.5 + .5 * Math.sign(c) * Math.abs(c) ** .85) + t, Math.sin(a) * (r * q * (1 - .1 * c) + t)] } }) })) } })
    smears(m, left, y, { tint: 0xf0dca0, skin: 'cream', stuff: 'dairy', r: .045 })
    if (left > .5) m.at([-.004, 0, .004], () => holly(m, y + H))
    crumbs(m, left, 26, { r: .05, y: y + .0008, tint: 0x4a2412, skin: 'mince', stuff: 'rusk' })
  }, { size: .113, hot: true })

  // ---- Third class ----------------------------------------------------------
  dish('ricesoup', 'Reissuppe', 'Rice soup', 'soup', 1500, (m, { left }) => {
    const b = W.plate(m, .128, 'redring', { deep: .032 }), y = mix(.0095, .0215, left)
    m.item('soup', 'soup', () => { if (left > 0) P.fill(m, b.fill(y), { skin: 'broth', tint: 0xd0ab62 }); else m.at([.01, .0062, .01], () => P.pool(m, { r: .03, h: .0007, skin: 'broth', tint: 0xd0ab62, lump: .6 })) })
    m.item('rice', 'cooked', () => grains(m, left > 0 ? share(230, left) : 14, { r: left > 0 ? .078 : .04, floor: left > 0 ? y - .0008 : .007, tint: [0xf8f3e2, 0xefe6cc], size: .0036, tilt: .3 }))
    m.item('roots', 'cooked', () => some(18, left, i => m.at([m.r.range(-.052, .052), y - .003, m.r.range(-.052, .052)], { ry: m.r() * 6 }, () => P.cube(m, .0066, { skin: 'boiled', tint: i % 3 ? 0xd9772a : 0xf0e4bc }))))
    m.item('herbs', 'leaf', () => P.chopped(m, share(46, left), { r: .076, y, size: .0021 }))
    if (left < 1) m.at([.03, left > 0 ? .0235 : .013, .06], { ry: Math.PI / 2 - .5, rz: left > 0 ? .05 : -.1 }, () => W.cutlery(m, 'spoon', 'pewter'))
  }, { size: .117, hot: true })
  dish('roastbeefgravy', 'Roastbeef mit Sauce, Kartoffeln und Mais', 'Roast beef, gravy, potatoes and sweet corn', 'main', 1750, (m, { left }) => {
    const b = W.plate(m, .145, 'redring'), y = b.y
    smears(m, left, y)
    m.item('beef', 'meat', () => carve(m, share(4, left), y, { x: -.05, z: -.026, wid: .078, h: .056, thick: .0065, step: .0155, turn: .1, face: pinkFace(0xb87460, 0x86503a), rim: { skin: 'roast', tint: 0x55290f } }))
    m.item('gravy', 'soup', () => { if (left > 0) { m.at([-.012, y - .0004, -.018], () => P.pool(m, { r: .046 * less(left), h: .0026, tint: 0x55260c, oval: 1.3 })); if (left > .6) m.at([-.022, y + .026, -.02], { rz: .35 }, () => P.pool(m, { r: .016, h: .002, tint: 0x5c2a0e, oval: 1.3, lump: .5 })) } })
    spuds(m, [[.05, -.012], [.036, .024], [.068, .02], [.052, .05]].slice(0, share(4, left)), y, { r: .0175 })
    m.item('corn', 'cooked', () => m.at([-.03, 0, .046], () => orbs(m, share(125, left), { r: .026, size: .0034, floor: y, tint: [0xf0c43c, 0xe8b830, 0xf4d25c], tall: .8, long: 1.15, seg: 9 })))
    rest(m, left, .13, 'pewter')
  }, { size: .131, hot: true, needs: ['potato', 'maize'] })
  dish('boiledpotatoes', 'Schüssel Salzkartoffeln', 'Bowl of boiled potatoes', 'main', 1750, (m, { left }) => {
    const b = W.bowl(m, .112, .07, 'redring', { foot: .55 })
    const tops = []
    m.item('potato', 'cooked', () => m.heap(share(20, left), { r: .068, size: .0185, floor: b.floor, tall: 1 }, (i, p) => { tops.push(p); m.at([p.x, p.y - .015, p.z], { ry: p.a }, () => P.potato(m, { r: .0195, tint: 0xf3d594 })) }))
    m.item('herbs', 'leaf', () => { for (const p of tops) m.at([p.x, 0, p.z], () => P.chopped(m, 7, { r: .013, floor: (x, z) => p.y - .015 + .0355 - (x * x + z * z) * 26, size: .002 })) })
    m.item('water', 'soup', () => m.at([.01, b.y + .0008, 0], () => P.pool(m, { r: .017, h: .0006, skin: 'broth', tint: 0xe4d8b0, lump: .6 })))
  }, { size: .115, hot: true, needs: ['potato'] })
  dish('cabinbiscuits', 'Schiffszwieback für Passagiere', 'Cabin biscuits', 'bread', 1800, (m, { left }) => {
    const b = W.plate(m, .115, 'redring'), y = b.y, n = share(12, left)
    for (let i = 0; i < n; i++) m.piece('biscuit', 'rusk', () => { const layer = i < 5 ? 0 : i < 9 ? 1 : i < 11 ? 2 : 3, a = i * 1.35 + layer, d = [.036, .026, .015, .004][layer]; m.at([Math.cos(a) * d, y + layer * .0088 + (i % 5) * .0012, Math.sin(a) * d], { ry: a, rz: .06 }, () => biscuit(m, .031, .007)) })
    crumbs(m, left, 60, { r: .055, y, tint: 0xe0b870, stuff: 'rusk', always: true })
  }, { size: .105 })
  dish('breadbutter', 'Frisches Brot und Butter', 'Fresh bread and butter', 'bread', 1700, (m, { left }) => {
    const b = W.platter(m, .27, .2, 'redring'), y = b.y
    for (let i = 0; i < share(6, left); i++) m.piece('bread', 'bread', () => m.at([-.074 + i * .0165, y + .001, .001], { ry: Math.PI / 2 + m.r.range(-.05, .05) }, () => m.at([0, .024, 0], { rx: -Math.PI / 2 + 1.0 - (i === 0 ? .35 : 0) }, () => m.at([0, -.0055, 0], () => P.slice(m, { wid: .098, h: .084, thick: .0105, face: { skin: 'crumb', tint: 0xf1e0ba }, rim: { skin: 'crust', tint: 0xa8662a }, flat: .1 })))))
    m.item('butter', 'dairy', () => { if (left > 0) m.at([.083, y, 0], { ry: .1 }, () => eaten(m, left, .02, [0, 0, 1], { skin: 'fat', tint: 0xf3d472 }, () => { m.block([.026, .02, .042], { skin: 'fat', tint: 0xf4d878, round: .12, seg: 26 }); for (let i = 0; i < 5; i++) m.at([0, .0203, -.016 + i * .008], () => m.block([.024, .0012, .0022], { skin: 'fat', tint: 0xe8c65c, seg: 10 })) })) })
    crumbs(m, left, 34, { r: .06, y, tint: 0xe4c48c, always: true })
  }, { size: .137 })
  dish('coldmeats', 'Kaltes Fleisch, Käse und Eingelegtes', 'Cold meat, cheese and pickles', 'snack', 1750, (m, { left }) => {
    const b = W.plate(m, .145, 'redring'), y = b.y
    m.item('beef', 'cured', () => some(3, left, i => m.at([-.032 + i * .015, y + .001 + i * .0034, -.036 + i * .008], { ry: .3 + i * .25, rz: .04 }, () => P.slice(m, { wid: .074, h: .052, thick: .0032, wave: 1.4, face: { skin: 'meat', tint: (u, v, p) => { const n = noise(p[0] * 130, p[2] * 130, 6); return n > .3 ? 0xeecbb0 : blend(0xa8504a, 0xc47466, .5 + n) } }, rim: { skin: 'meat', tint: 0x7e3a30 } }))))
    m.item('ham', 'cured', () => some(2, left, i => m.at([.034 + i * .012, y + .003 + i * .0032, -.022 + i * .012], { ry: 1.1 + i * .3, rz: .06 }, () => P.slice(m, { wid: .07, h: .046, thick: .003, wave: 1.2, face: { skin: 'meat', tint: (u, v) => v > .82 ? 0xf3dcc4 : 0xdc8e80 }, rim: { skin: 'fat', tint: 0xe8c8a0 } }))))
    m.piece('cheese', 'cheese', () => { if (left > 0) m.at([.046, y, .034], { ry: -.4 }, () => eaten(m, left, .021, [1, 0, 0], { skin: 'cheese', tint: 0xefb850 }, () => m.block([.042, .02, .026], { skin: 'cheese', tint: 0xeeb44c, round: .08, warp: .03, seg: 28 }))) })
    m.item('onions', 'pickled', () => some(5, left, i => m.at([-.052 + (i % 3) * .0165, y - .001 + (i > 2 ? .0085 : 0), .036 + (i > 2 ? .006 : i % 2 * .013)], () => P.orb(m, .0082, { skin: 'pulp', tint: 0xb87a4a }))))
    m.item('gherkin', 'pickled', () => some(3, left, i => m.at([-.004 + i * .009, y + .006, .05 + i * .003], { ry: .9 }, () => m.ball([.018, .0062, .0066], { skin: 'peel', tint: 0x5c6e24, warp: .1, freq: 5, seg: 20 }))))
    m.item('brine', 'pickled', () => m.at([-.035, y - .0002, .042], () => P.pool(m, { r: .012 + .012 * less(left), h: .0006, skin: 'broth', tint: 0x8a5a24 })))
    rest(m, left, .13, 'pewter')
  }, { size: .131 })
  dish('stewedfigs', 'Gedünstete Feigen mit Reis', 'Stewed figs and rice', 'sweet', 1800, (m, { left }) => {
    const b = W.plate(m, .128, 'redring', { deep: .032 }), y = b.y
    m.item('syrup', 'honey', () => m.at([.022, y - .0002, .006], () => P.pool(m, { r: .046 * (.45 + .55 * less(left)), h: .0022 * (.3 + .7 * left), skin: 'honey', tint: 0x7a2e12, lump: .22 })))
    m.item('rice', 'porridge', () => { if (left > 0) m.at([-.03, y, -.006], () => { const k = less(left); P.mound(m, { r: .044 * k, h: .022, skin: 'porridge', tint: 0xf3ead2, lump: .16 }); grains(m, share(260, left), { r: .042 * k, floor: dome(.044 * k, .0222), tint: [0xfaf6ea, 0xf0e6cc], size: .0036 }) }); else m.at([-.03, 0, 0], () => grains(m, 12, { r: .03, floor: y + .0005, tint: 0xf0e6cc })) })
    some(5, left, i => m.piece('fig', 'fruit', () => { const a = i * 1.15 - 1.3; m.at([.03 + Math.cos(a) * .024 * (i < 4 ? 1 : 0), y + (i < 4 ? 0 : .017), .004 + Math.sin(a) * .03 * (i < 4 ? 1 : 0)], { ry: a, rz: .5 }, () => { const s = m.r() * 90; m.at([0, .0125, 0], () => m.ball([.0175, .0128, .0165], { skin: 'jelly', seg: 40, warp: .16, tint: (u, v) => blend(0x8a4a22, 0x5a2814, .5 + .5 * Math.sin(u * TAU * 11)), shape: (q, u) => { const k = 1 + .028 * Math.sin(u * TAU * 11 + s); return [q[0] * k + (q[1] > .009 ? .002 : 0), q[1], q[2] * k] } })); m.at([0, .024, 0], () => m.ball([.0028, .003, .0028], { skin: 'root', tint: 0x5a3a1c, seg: 9 })) }) }))
    if (left < 1) m.at([.03, left > 0 ? .0235 : .013, .06], { ry: Math.PI / 2 - .5, rz: left > 0 ? .05 : -.1 }, () => W.cutlery(m, 'spoon', 'pewter'))
  }, { size: .117, hot: true })
  dish('milktea', 'Tee mit Milch in der weißen Tasse', 'Tea with milk in a plain white cup', 'drink', 1800, (m, { left }) => W.cup(m, .046, .066, 'redring', { liquid: 0xa8683a, fill: left }), { size: .086, hot: true, needs: ['tea'] })
  dish('teapotmilk', 'Große Teekanne mit Milchkrug', 'Large teapot with a jug of milk', 'drink', 1800, (m, { left }) => {
    m.at([-.025, 0, -.015], { ry: .5 }, () => { teapot(m, .074, 'redring', { tall: 1.05 }) })
    m.at([.095, 0, .062], { ry: -.6 }, () => creamer(m, 'redring', left, 1.15))
  }, { size: .147, hot: true, needs: ['tea'] })

  // ---- Crew mess ------------------------------------------------------------
  dish('peasoup', 'Erbsensuppe mit Pökelfleisch', 'Pea soup with salt pork', 'soup', 1600, (m, { left }) => {
    const b = W.plate(m, .125, 'enamel', { deep: .036 }), y = mix(.0095, .0245, left)
    m.item('soup', 'soup', () => { if (left > 0) P.fill(m, b.fill(y), { skin: 'porridge', tint: 0x9a9a3e, lumps: .0022 }); else m.at([-.008, .0062, .008], () => P.pool(m, { r: .034, h: .0009, skin: 'porridge', tint: 0x9a9a3e, lump: .7 })) })
    m.item('pork', 'cured', () => some(8, left, i => { const a = i * 2.39996, d = Math.sqrt((i + .3) / 8) * .056; m.at([Math.cos(a) * d, y - .005, Math.sin(a) * d], { ry: m.r() * 6, rz: m.r.range(-.3, .3) }, () => m.block([.019, .013, .014], { skin: 'fat', seg: 18, warp: .1, tint: (u, v, p) => p[1] > .002 ? 0xf0d0ac : 0xb06250 })) }))
    m.item('roots', 'cooked', () => some(14, left, i => m.at([m.r.range(-.055, .055), y - .004, m.r.range(-.055, .055)], { ry: i }, () => P.cube(m, .0084, { skin: 'boiled', tint: carrots[i % 3] }))))
    m.item('peas', 'cooked', () => some(34, left, () => m.at([m.r.range(-.06, .06), y - .0005, m.r.range(-.06, .06)], () => m.ball(.0036, { skin: 'boiled', tint: 0xb0ac52, seg: 9 }))))
    if (left < 1) m.at([.03, left > 0 ? .027 : .013, .06], { ry: Math.PI / 2 - .5, rz: left > 0 ? .05 : -.1 }, () => W.cutlery(m, 'spoon', 'tin'))
  }, { size: .115, hot: true })
  dish('boiledbeef', 'Gekochtes Rindfleisch mit Möhren', 'Boiled beef and carrots', 'main', 1700, (m, { left }) => {
    const b = W.plate(m, .145, 'enamel'), y = b.y
    smears(m, left, y, { tint: 0x9a7038, skin: 'broth' })
    m.item('broth', 'soup', () => { if (left > 0) m.at([0, y - .0004, 0], () => P.pool(m, { r: .056 * less(left), h: .0016, skin: 'broth', tint: 0x9a7038, oval: 1.15 })) })
    for (let i = 0; i < share(3, left); i++) m.piece('beef', 'meat', () => m.at([-.032 + i * .015, y + .001 + i * .0088, -.03 + i * .007], { ry: .2 + i * .2, rz: .07 }, () => P.slice(m, { wid: .084, h: .052, thick: .0098, face: { skin: 'meat', tint: (u, v, p) => v > .9 ? 0xe8cfa8 : blend(0x8a5442, 0xb07a62, clamp(.5 + noise(p[0] * 40, p[2] * 160, 6))) }, rim: { skin: 'fat', tint: 0xdcbc90 } })))
    m.item('carrots', 'cooked', () => some(6, left, i => m.at([-.05 + i * .013 + (i > 3 ? -.034 : 0), y + (i > 3 ? .01 : .0005), .042 + (i % 2) * .004], { ry: 1.25 + m.r.range(-.15, .15) }, () => P.carrot(m, { len: .054, r: .0074, skin: 'boiled', tint: 0xdc7624 }))))
    spuds(m, [[.05, -.006], [.066, .022], [.04, .03]].slice(0, share(3, left)), y, { r: .0195 })
    rest(m, left, .13, 'tin')
  }, { size: .131, hot: true, needs: ['potato'] })
  dish('marmaladejar', 'Orangenmarmelade im Steinguttopf', 'Orange marmalade in a stoneware jar', 'snack', 1790, (m, { left }) => {
    const r = .036, h = .082, y = mix(.012, .066, left)
    ware(m, () => { m.lathe([[0, .003], [r * .93, 0], [r, .004], [r, h * .74], [r * .9, h * .84], [r * .93, h * .9], [r * .93, h], [r * .82, h], [r * .82, h * .86], [r * .88, h * .7], [r * .88, .01], [0, .008]], { ...W.styles.plain, tint: 0xe9e2d2, seg: 52 }); m.at([-.004, Math.max(y - .012, .023), .006], { rx: -.32, rz: 1.18 }, () => m.at([.043, 0, 0], { ry: Math.PI, s: .62 }, () => W.cutlery(m, 'spoon', 'plated'))) })
    m.item('marmalade', 'sweet', () => { const R = y > .056 ? r * .84 : r * .89; P.fill(m, { y, r: R }, { skin: 'jelly', tint: 0xd8740c, lumps: .0018 }); for (let i = 0; i < 2 + share(10, left); i++) m.at([m.r.range(-.02, .02), y - .0004, m.r.range(-.02, .02)], { ry: m.r() * 6 }, () => m.tube([[-.007, .001, 0], [0, .0022, .002], [.007, .001, 0]], .0013, { skin: 'jelly', tint: 0xf09a20, seg: 6, steps: 2 })) })
  }, { size: .042 })
  dish('enameltea', 'Tee in der Emailletasse', 'Tea in an enamel mug', 'drink', 1880, (m, { left }) => W.mug(m, .043, .088, { skin: 'glaze', tint: 0xefeee6, rings: [{ at: .0002, w: .0034, tint: 0x24386e }] }, { liquid: 0x8a4c22, foam: false, fill: left }), { size: .077, hot: true, needs: ['tea'] })

  // ---- Café -----------------------------------------------------------------
  dish('afternoontea', 'Tee in der Goldrandtasse', 'Tea in a gilt cup', 'drink', 1780, (m, { left }) => { W.cup(m, .045, .05, 'gilt', { liquid: 0x9c5220, fill: left }); m.at([.002, .0145, .05], { ry: 0, s: .55 }, () => W.cutlery(m, 'spoon', 'plated')) }, { size: .084, hot: true, needs: ['tea'] })
  dish('teaservice', 'Silbernes Teeservice', 'Silver tea service', 'drink', 1790, (m, { left }) => {
    const b = W.platter(m, .39, .27, 'plated', { deep: .012 })
    m.at([-.048, b.y - .001, -.028], { ry: .35 }, () => teapot(m, .058, 'plated'))
    m.at([.085, b.y - .001, -.018], { ry: -.5 }, () => creamer(m, 'plated', left, .95))
    m.at([.034, b.y - .001, .068], () => {
      ware(m, () => { const s = W.styles.plated; m.lathe([[0, .004], [.016, 0], [.018, .003], [.013, .009], [.028, .02], [.036, .038], [.037, .046], [.0352, .046], [.034, .038], [.026, .022], [0, .015]], { ...s, seg: 44 }); for (const e of [-1, 1]) m.tube([[e * .034, .04, 0], [e * .048, .044, 0], [e * .046, .028, 0], [e * .031, .026, 0]], .0024, { ...s, seg: 8 }) })
      m.item('sugar', 'sweet', () => m.heap(share(22, left), { r: .022, size: .0068, floor: () => .02, tall: 1 }, (i, p) => m.at([p.x, p.y - .001, p.z], { ry: p.a, rx: m.r.range(-.5, .5) }, () => P.cube(m, .0105, { skin: 'sugar', tint: 0xfbf8f0, round: .1 }))))
    })
  }, { size: .197, hot: true, needs: ['tea'] })
  dish('teasandwiches', 'Teesandwiches mit Gurke, Lachs und Ei', 'Tea sandwiches with cucumber, salmon and egg', 'snack', 1840, (m, { left }) => {
    const b = W.platter(m, .29, .2, 'gilt'), y = b.y + .0008
    m.at([0, 0, 0], { s: [1.18, 1, .8] }, () => doily(m, .088, b.y))
    for (let i = 0; i < share(9, left); i++) { const top = i > 5, k = top ? i - 6 : i; m.at([top ? (k - 1) * .048 : (k % 3 - 1) * .05, y + (top ? .0225 : 0), top ? 0 : (k < 3 ? -.037 : .037)], { ry: Math.PI / 2 + m.r.range(-.08, .08) }, () => finger(m, top ? k : k % 3 + (k > 2 ? 1 : 0))) }
    parsley(m, -.092, y, .004, 1.1); parsley(m, .092, y, -.004, 1.1)
    crumbs(m, left, 40, { r: .06, y, tint: 0xeedcb4 })
  }, { size: .147 })
  dish('scones', 'Scones mit Sahne und Konfitüre', 'Scones with cream and jam', 'sweet', 1820, (m, { left }) => {
    const b = W.plate(m, .145, 'gilt'), y = b.y
    for (let i = 0; i < share(4, left); i++) m.piece('scone', 'cake', () => m.at([[-.036, -.03, .022, -.012][i], y + (i === 3 ? .028 : 0), [-.032, .03, -.044, -.008][i]], () => scone(m)))
    if (left > 0) m.at([.038, y, .012], () => { m.piece('scone', 'cake', () => scone(m, { part: .55 })); m.item('jam', 'sweet', () => m.at([0, .0155, 0], () => P.mound(m, { r: .021, h: .005, skin: 'jelly', tint: 0x9a0f1c, lump: .3 }))); m.item('cream', 'dairy', () => m.at([0, .0185, 0], () => P.mound(m, { r: .0145, h: .0095, skin: 'cream', tint: 0xf9efcf, lump: .3 }))) })
    m.at([.028, y - .001, .06], () => { const c = W.bowl(m, .021, .02, 'porcelain', { foot: .6 }); m.item('jam', 'sweet', () => P.fill(m, c.fill(.25 + .55 * left), { skin: 'jelly', tint: 0x8a0e1a, lumps: .0014 })) })
    crumbs(m, left, 40, { r: .055, y, tint: 0xd9a050, skin: 'pastry', stuff: 'cake' })
  }, { size: .131 })
  dish('cakestand', 'Etagere mit Sandwiches, Scones und Petits Fours', 'Tiered stand with sandwiches, scones and petits fours', 'sweet', 1880, (m, { left }) => {
    const [a, b, c] = W.tiers(m)
    for (let i = 0; i < share(8, left); i++) { const t = i / 8 * TAU + .2; m.at([Math.cos(t) * .064, a.y, Math.sin(t) * .064], { ry: -t }, () => finger(m, i, .052, .021)) }
    for (let i = 0; i < share(5, left); i++) { const t = i / 5 * TAU; m.piece('scone', 'cake', () => m.at([Math.cos(t) * .046, b.y, Math.sin(t) * .046], () => scone(m, { r: .0205, h: .024 }))) }
    for (let i = 0; i < share(6, left); i++) { const t = i / 6 * TAU + .3; m.piece('cake', 'cake', () => m.at([Math.cos(t) * .034, c.y, Math.sin(t) * .034], { ry: -t }, () => fancy(m, i))) }
    m.at([0, 0, 0], () => { crumbs(m, left, 30, { r: .07, y: a.y }); crumbs(m, left, 20, { r: .05, y: b.y }) })
  }, { size: .117, tall: .32 })
  dish('victoriasponge', 'Victoria-Biskuittorte', 'Victoria sponge', 'sweet', 1861, (m, { left }) => {
    const b = W.plate(m, .145, 'cobalt'), y = b.y, layer = { skin: 'sponge', tint: 0xf0cf80 }
    doily(m, .088, y)
    m.item('sponge', 'cake', () => { if (left > 0) m.at([0, y + .001, 0], { ry: -.5 }, () => P.round(m, { r: .078, left: Math.min(left, 1), turn: .2, edge: .006, wobble: .012, layers: [{ h: .024, ...layer }, { h: .0035, skin: 'jelly', tint: 0xa8141e }, { h: .004, skin: 'cream', tint: 0xf8efd4 }, { h: .024, ...layer }], side: { skin: 'sponge', tint: (u, v) => { const h = v * .0555; return h > .0235 && h < .0285 ? 0xa8141e : h >= .0285 && h < .0325 ? 0xf8efd4 : blend(0xd9a04a, 0xf0cf80, .5 + .5 * noise(u * 40, v * 6, 1)) } }, top: { skin: 'sponge', tint: 0xd59a48 } })) })
    crumbs(m, left, 50, { r: .07, y: y + .001, tint: 0xe8c070, skin: 'sponge', stuff: 'cake' })
  }, { size: .131, dust: { sponge: .3 } })
  dish('toastrack', 'Toast im Silberständer', 'Toast in a silver rack', 'bread', 1780, (m, { left }) => {
    const b = W.rack(m)
    for (let i = 0; i < share(6, left); i++) m.piece('toast', 'bread', () => m.at([b.slots[i] + .0045, b.y, 0], { rz: Math.PI / 2 }, () => m.at([.0105, 0, 0], { ry: Math.PI * 1.25 }, () => toast(m, .056, .009))))
    crumbs(m, left, 26, { r: .04, y: .0004, always: true })
  }, { size: .085 })
}
const biscuit = (m, r = .031, h = .007) => { const s = m.r() * 90, hole = p => { const g = .0088 * r / .031; let d = 9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i + j * j < 7) d = Math.min(d, Math.hypot(p[0] - i * g, p[2] - j * g)); return d }
  m.puck({ outline: t => r * (1 + .012 * noise(Math.cos(t * TAU) * 2 + s, Math.sin(t * TAU) * 2, 1)), h, bevel: .4, rough: .0007, inner: 18, seg: 56, top: { skin: 'crust', heat: .6, tint: (u, v, p) => hole(p) < .0011 * r / .031 ? 0x8a5a28 : blend(0xecc98a, 0xc98f4a, clamp(.25 + noise(p[0] * 60 + s, p[2] * 60, 2) + .5 * smooth(.8, 1, v))) }, side: { skin: 'crust', tint: 0xd09a54 } }) }
/** Small jug with milk in it. */
function creamer(m, look, left, k = 1) {
  const s = W.styles[look], r = .03 * k, h = .062 * k
  ware(m, () => {
    const F = (u, v, e) => { const a = u * TAU, c = Math.cos(a), R = r * (v < .1 ? .62 + v * 1.4 : mix(.76, .8, v) + .24 * Math.sin(Math.min(1, v * 1.25) * Math.PI)) * e, lip = Math.max(0, -c) ** 6 * smooth(.7, 1, v); return [c * R - lip * r * .42, h * v + lip * h * .1, Math.sin(a) * R] }
    m.sheet({ ...s, nu: 48, nv: 22, f: (u, v) => F(u, v, 1), flip: true }); m.sheet({ ...s, nu: 48, nv: 22, f: (u, v) => { const p = F(u, .06 + .94 * v, .93); return p } })
    m.lathe([[0, .001], [r * .6, 0], [r * .64, h * .02]], { ...s, hard: true, seg: 40 }); m.lathe([[0, h * .06], [r * .66, h * .061]], { ...s, hard: true, flip: false, seg: 40 })
    m.tube([[r * .85, h * .84, 0], [r * 1.5, h * .93, 0], [r * 1.65, h * .55, 0], [r * .95, h * .3, 0]], .0031 * k, { ...s, seg: 9 })
    if (s.rings) m.tube(Array.from({ length: 40 }, (_, i) => { const p = F(i / 40, .93, 1.012); return p }), .0011, { skin: s.rings[0].skin ?? s.skin, tint: s.rings[0].tint, closed: true, seg: 6, steps: 1 })
  })
  const v = mix(.1, .74, left)
  m.item('milk', 'dairy', () => m.lathe([[0, h * v], [r * (mix(.76, .8, v) + .24 * Math.sin(Math.min(1, v * 1.25) * Math.PI)) * .945, h * v + .0004]], { hard: true, skin: 'cream', tint: 0xfaf6ea, seg: 40, flip: false }))
}
