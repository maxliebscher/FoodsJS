import * as W from './ware.js'
import * as P from './parts.js'
import antiquity from './world/antiquity.js'
import orient from './world/orient.js'
import africa from './world/africa.js'
import asia from './world/asia.js'
import americas from './world/americas.js'
import edge from './world/edge.js'
import larder from './world/larder.js'
import bakery from './world/bakery.js'
import liner from './world/liner.js'
import { TAU, blend, clamp, mix, noise, shade } from './math.js'

// One entry per dish. `from` is the first plausible year in Central Europe,
// `needs` lists ingredients with a known arrival date (see plan.js).
// `clears` marks dishes that can be eaten up: `left` may go down to 0.
const D = {}
const dish = (id, de, en, course, from, build, more = {}) => { D[id] = { id, de, en, course, from, build, size: .15, place: 'europe', ...more } }
const rye = { skin: 'ryecrumb', tint: 0xa37a4c }, wheat = { skin: 'crumb', tint: 0xeedcb4 }
const spread = (m, n, r, fn) => { const o = m.r() * TAU; for (let i = 0; i < n; i++) { const a = o + i / n * TAU; m.at([Math.cos(a) * r, 0, Math.sin(a) * r], { ry: -a }, () => fn(i, a)) } }
const cutBread = (m, n, opt, step = .014) => { for (let i = 0; i < n; i++) m.at([i * step, 0, m.r.range(-.004, .004)], { ry: Math.PI / 2, rx: 0 }, () => m.at([0, .012 + opt.h * .34, 0], { rx: -.5 - i * .12 }, () => P.slice(m, opt))) }
const layFlat = (m, x, y, z, ry, fn) => m.at([x, y, z], { ry }, fn)

// Marbling and inclusions follow the piece, not its parametrisation.
const fleck = (p, size, k = 0) => noise(p[0] / size + k, p[1] / size + 3.7 * k, p[2] / size)

// ---- Iron Age ---------------------------------------------------------------
dish('millet', 'Hirsebrei mit Beeren', 'Millet porridge with berries', 'main', -4000, m => {
  const b = W.bowl(m, .085, .06, 'coarse'), f = b.fill(.72)
  m.item('porridge', 'porridge', () => P.fill(m, f, { skin: 'porridge', tint: 0xd9b45c, lumps: .0045 }))
  m.item('berries', 'berry', () => m.at([.012, f.y - .002, -.008], () => P.berries(m, 26, { r: .03, kind: 'black', size: .0062 })))
  m.item('nuts', 'dried', () => { for (let i = 0; i < 9; i++) m.at([m.r.range(-.05, .0), f.y - .001, m.r.range(0, .045)], () => P.hazelnut(m, { r: .0065 })) })
}, { size: .09, hot: true })
dish('barleycakes', 'Gerstenfladen', 'Barley hearth cakes', 'bread', -5000, m => {
  const b = W.board(m, .27, .2, 'wood', { round: true })
  let y = b.y
  for (let i = 0; i < 4; i++) m.piece('bread', 'flatbread', () => { layFlat(m, m.r.range(-.012, .012), y, m.r.range(-.012, .012), m.r() * 6, () => P.flatbread(m, { r: m.r.range(.074, .085), h: .012, tint: 0xb78a50, skin: 'darkcrust' })); y += .0125 })
  m.piece('bread', 'flatbread', () => m.at([.115, .034, .05], { rz: .3, ry: -.4 }, () => P.flatbread(m, { r: .07, h: .011, tint: 0xb78a50, skin: 'darkcrust' })))
}, { size: .14 })
dish('saltham', 'Hallstätter Salzschinken', 'Salt-cured ham from Hallstatt', 'main', -900, (m, { left }) => {
  const b = W.board(m, .36, .2), cut = { skin: 'meat', heat: .1, tint: (u, v, p) => v > .9 ? 0xf0dcc0 : v > .85 ? 0xd9a88c : blend(0x96382f, 0xd9a08a, clamp(fleck(p, .016) * 1.6)) }
  m.item('ham', 'cured', () => m.at([-.035, b.y, 0], () => { P.long(m, { len: .27, wid: .135, h: .105, left: Math.min(.8, left * .8), end: .9, skin: 'roast', tint: 0x86441f, cut, rim: 0x3e1a0a }); m.tube([[-.12, .05, 0], [-.155, .056, 0], [-.185, .058, .004]], v => .012 - .003 * Math.sin(v * 3), { skin: 'bone', tint: 0xe1cfa9, seg: 14 }) }))
  for (let i = 0; i < 3; i++) m.piece('slice', 'cured', () => layFlat(m, .1 + i * .013, b.y + .001 + i * .004, .012 * (i - 1), .3 - i * .2, () => m.at([0, 0, 0], { rx: 0, rz: .1 }, () => P.slice(m, { wid: .1, h: .08, thick: .0035, face: cut, rim: { skin: 'roast', tint: 0x743616 }, wave: .6 }))))
}, { size: .2, open: true })
dish('beanpot', 'Ackerbohnen mit Speck', 'Broad beans with bacon', 'main', -800, m => {
  const b = W.pot(m, .1, .1, 'iron', { legs: true, bail: true, belly: 1.04 }), f = b.fill(.7)
  m.item('stew', 'soup', () => P.fill(m, f, { skin: 'sauce', tint: 0x7a5228, lumps: .002 }))
  m.item('beans', 'cooked', () => m.heap(80, { r: f.r * .86, size: .0085, floor: () => f.y - .009, tall: .2 }, (i, p) => m.at([p.x, p.y, p.z], { ry: p.a, rx: m.r.range(-.6, .6) }, () => m.ball([.0125, .0052, .0085], { skin: 'boiled', tint: m.r.pick([0xa88a4a, 0x8d9a52, 0x9b7440]), seg: 12, shape: q => { q[2] += q[0] * q[0] * 22; return q } }))))
  m.item('bacon', 'cured', () => { for (let i = 0; i < 11; i++) m.at([m.r.range(-.055, .055), f.y - .001, m.r.range(-.055, .055)], { ry: m.r() * 6, rz: m.r.range(-.4, .4) }, () => m.block([.022, .012, .009], { skin: 'fat', seg: 16, warp: .1, tint: (u, v, p) => Math.abs(p[1] - .001) < .0021 ? 0xe9c39a : 0x9c4030 })) })
}, { size: .13, hot: true })
dish('honeycomb', 'Honigwabe', 'Honeycomb', 'sweet', -9000, m => {
  const b = W.plate(m, .1, 'wood', { deep: .012 })
  m.item('honey', 'honey', () => m.at([0, b.y - .001, 0], () => P.pool(m, { r: .052, h: .0035, skin: 'honey', tint: 0xb8660c, lump: .4, oval: 1.15 })))
  m.item('comb', 'honey', () => m.at([-.002, b.y + .001, 0], { ry: .3 }, () => {
    const a = .0052, H = .021
    m.block([.088, H - .004, .06], { skin: 'honey', tint: 0xa55a0b, warp: .02, round: .06 })
    for (let j = -4; j <= 4; j++) for (let i = -5; i <= 5; i++) {
      const x = (i + (j & 1) * .5) * a * 1.72, z = j * a * 1.5
      if (Math.abs(x) > .044 || Math.abs(z) > .029) continue
      const cap = noise(x * 34, z * 34, 2) > -.02, hex = t => { const q = ((t * 6) % 1 - .5) * TAU / 6; return a * .866 / Math.cos(q) }
      m.sheet({ nu: 12, nv: 4, skin: 'honey', tint: cap ? 0xe3b65a : 0xc98a26, f: (u, v) => { const A = u * TAU + TAU / 12, R = hex(u) * [1, 1, .84, .74, 0][Math.round(v * 4)]; return [x + Math.cos(A) * R, H + [-.005, 0, .0003, cap ? .0006 : -.004, cap ? .0011 : -.0042][Math.round(v * 4)], z + Math.sin(A) * R] } })
    }
  }))
}, { size: .1 })
dish('hazelnuts', 'Haselnüsse', 'Hazelnuts', 'snack', -9000, m => {
  const b = W.bowl(m, .075, .042, 'wood')
  m.item('nuts', 'dried', () => m.heap(70, { r: .056, size: .0088, floor: b.floor, tall: .9 }, (i, p) => m.at([p.x, p.y - .0085, p.z], () => P.hazelnut(m))))
}, { size: .08 })
// ---- Rome -------------------------------------------------------------------
dish('panis', 'Panis quadratus', 'Panis quadratus', 'bread', -200, (m, { left }) => {
  const b = W.board(m, .24, .24, 'wood', { round: true })
  m.piece('bread', 'bread', () => m.at([0, b.y, 0], () => P.panis(m, { r: .1 })))
}, { size: .13 })
dish('moretum', 'Moretum, Kräuterkäse', 'Moretum, herbed cheese', 'starter', -100, m => {
  const b = W.plate(m, .135, 'sigillata'), y = b.y
  m.item('cheese', 'dairy', () => m.at([-.022, y, -.006], () => P.mound(m, { r: .047, h: .036, tint: 0xe6e3bd, skin: 'curd', lump: .12 })))
  m.item('herbs', 'leaf', () => { m.at([-.022, 0, -.006], () => P.chopped(m, 90, { r: .043, size: .0024, floor: (x, z) => y + .037 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / .0022)) })); m.at([-.02, y + .036, -.004], () => P.sprig(m, { s: .9 })) })
  m.item('oil', 'honey', () => m.at([-.022, y, -.006], () => P.pool(m, { r: .053, h: .0014, skin: 'honey', tint: 0xb89a22 })))
  for (let i = 0; i < 4; i++) m.piece('bread', 'flatbread', () => m.at([.046 + i * .007, y + .004 + i * .004, .03 - i * .021], { ry: i * .5, rz: .22 }, () => P.wedge(m, { r: .062, part: .17, taper: 1, edge: .004, layers: [{ h: .012, ...wheat }], side: { skin: 'crust', tint: 0xb37c3e }, top: { skin: 'crust', tint: 0xc4924e } })))
}, { size: .14 })
dish('olives', 'Oliven', 'Olives', 'snack', -3000, m => {
  const b = W.bowl(m, .062, .036, 'sigillata')
  m.item('olives', 'pickled', () => m.heap(44, { r: .044, size: .0082, floor: b.floor }, (i, p) => m.at([p.x, p.y - .008, p.z], { ry: p.a, rx: m.r.range(-.4, .4) }, () => P.olive(m, { tint: m.r.pick([0x66702a, 0x7b7d32, 0x3a2030, 0x4b2b38]) }))))
}, { size: .065 })
dish('figs', 'Feigen und Trauben', 'Figs and grapes', 'sweet', -2500, m => {
  const b = W.plate(m, .14, 'sigillata')
  m.item('grapes', 'berry', () => m.at([-.022, b.y, -.032], { ry: .4 }, () => P.grapes(m, { n: 74 })))
  for (let i = 0; i < 5; i++) m.piece('fig', 'fruit', () => m.at([[.052, .07, .028, -.052, .012][i], b.y, [.006, .035, .042, .05, .066][i]], () => P.fig(m)))
  for (let i = 0; i < 3; i++) m.piece('fig', 'fruit', () => m.at([-.022 + i * .03, b.y + .003, .034 + i % 2 * .026], { ry: i * 2, rx: .25 }, () => P.halfFig(m)))
}, { size: .15 })
dish('globi', 'Globi mit Honig und Mohn', 'Globi with honey and poppy seed', 'sweet', -160, m => {
  const b = W.plate(m, .1, 'sigillata')
  m.item('globi', 'cake', () => m.heap(13, { r: .042, size: .0165, floor: () => b.y, tall: 1.6 }, (i, p) => m.at([p.x, p.y, p.z], { ry: p.a }, () => {
    m.ball(.0162, { skin: 'honey', tint: 0x9c5718, warp: .07, freq: 3, seg: 22 })
    for (let k = 0; k < 34; k++) { const a = m.r() * TAU, h = Math.acos(m.r.range(-.1, 1)); m.at([Math.sin(h) * Math.cos(a) * .0165, Math.cos(h) * .0165, Math.sin(h) * Math.sin(a) * .0165], () => m.ball(.00062, { seg: 5, warp: 0, skin: 'seed', tint: 0x23232d })) }
  })))
  m.item('honey', 'honey', () => m.at([0, b.y - .0005, 0], () => P.pool(m, { r: .05, h: .0018, skin: 'honey', tint: 0xc27a14 })))
}, { size: .1 })
dish('romaneggs', 'Eier in Pinienkernsauce', 'Eggs in pine nut sauce', 'starter', 50, m => {
  const b = W.plate(m, .105, 'sigillata')
  m.item('sauce', 'dairy', () => m.at([0, b.y - .0005, 0], () => P.pool(m, { r: .053, h: .0035, skin: 'cream', tint: 0xd9b56e, lump: .15 })))
  spread(m, 6, .038, i => m.piece('egg', 'egg', () => m.at([0, b.y + .001, 0], { rz: .08 }, () => P.halfEgg(m))))
  m.item('nuts', 'dried', () => { for (let i = 0; i < 18; i++) { const a = m.r() * TAU, d = m.r() * .02; m.at([Math.cos(a) * d, b.y + .006, Math.sin(a) * d], { ry: m.r() * 6 }, () => m.ball([.0052, .0022, .0024], { skin: 'seed', tint: 0xecd29c, seg: 9 })) } })
  m.item('herbs', 'leaf', () => P.chopped(m, 40, { r: .052, y: b.y + .004 }))
}, { size: .11 })
dish('lucanica', 'Lucanica, Räucherwurst', 'Lucanian smoked sausage', 'main', -50, m => {
  const b = W.plate(m, .135, 'sigillata')
  for (let i = 0; i < 4; i++) m.piece('sausage', 'cured', () => m.at([m.r.range(-.006, .006), b.y + (i === 3 ? .021 : 0), i === 3 ? 0 : (i - 1) * .031], { ry: i === 3 ? .25 : m.r.range(-.08, .08) }, () => P.sausage(m, { len: .14, r: .0135, tint: 0x7a3218, grill: .7 })))
  m.item('lentils', 'cooked', () => m.at([0, 0, 0], () => m.heap(150, { r: .068, size: .0034, floor: () => b.y - .001, tall: .1 }, (i, p) => m.at([p.x, p.y, p.z], { rx: m.r.range(-.5, .5) }, () => m.ball([.0034, .0015, .0034], { skin: 'boiled', tint: m.r.pick([0x7d5a2c, 0x67481f, 0x8c6a38]), seg: 8, warp: 0 })))))
  m.item('herbs', 'leaf', () => m.at([.055, b.y + .006, .052], () => P.sprig(m, { s: 1.2 })))
}, { size: .14, hot: true })
dish('oysters', 'Austern', 'Oysters', 'starter', -300, (m, { left }) => {
  const b = W.plate(m, .15, 'silver')
  m.item('salt', 'sweet', () => m.at([0, b.y, 0], () => P.mound(m, { r: .09, h: .01, skin: 'sugar', tint: 0xf2f1ec, lump: .3 })))
  spread(m, 7, .062, i => m.piece('oyster', 'fish', () => m.at([0, b.y + .008, 0], { rz: .16 }, () => {
    const s = m.r() * 90, O = a => 1 + .17 * Math.cos(a) + .09 * noise(Math.cos(a) * 2.4 + s, Math.sin(a) * 2.4, 0) + .035 * Math.sin(a * 13)
    m.sheet({ nu: 44, nv: 14, skin: 'bone', tint: (u, v) => v > .84 ? 0x55584f : blend(0xf1eee6, 0xaeb2ba, v), f: (u, v) => { const a = u * TAU, R = .034 * v * O(a); return [Math.cos(a) * R, .013 * v ** 2.4 + (v > .84 ? .0014 * Math.sin(a * 17) : 0), Math.sin(a) * R * .76] } })
    m.sheet({ nu: 44, nv: 6, skin: 'bone', tint: 0x6a6a5e, flip: true, f: (u, v) => { const a = u * TAU, R = .034 * v * O(a) * 1.01; return [Math.cos(a) * R, -.004 + .0168 * v ** 2, Math.sin(a) * R * .76] } })
    if (i < 7 * left) m.at([-.002, .003, 0], () => m.ball([.02, .0055, .0145], { skin: 'jelly', warp: .22, freq: 2.8, seg: 30, tint: (u, v, p) => blend(0xc9bda2, 0x55524a, clamp((Math.hypot(p[0] / .02, p[2] / .0145) - .62) * 3)) }))
  })))
  m.piece('lemon', 'fruit', () => m.at([0, b.y + .009, 0], () => P.citrusSlice(m, { r: .021, h: .012 })))
}, { size: .16, clears: true })
// ---- Middle Ages ------------------------------------------------------------
dish('sucklingpig', 'Spanferkel', 'Suckling pig', 'main', -500, m => {
  const b = W.board(m, .62, .32, 'wood', { h: .022 })
  m.item('leaves', 'leaf', () => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; m.at([Math.cos(a) * .2, b.y, Math.sin(a) * .09], { ry: -a + m.r.range(-.4, .4) }, () => P.lettuce(m, 2, { r: .045, tint: 0x5b7d2c })) } })
  m.item('pig', 'meat', () => m.at([.025, b.y - .004, 0], () => { P.pig(m, {}); m.at([-.308, .025, 0], () => P.apple(m, { r: .021, stem: false })) }))
  for (let i = 0; i < 6; i++) m.piece('apple', 'fruit', () => m.at([-.13 + i * .055, b.y, (i & 1 ? 1 : -1) * .126], () => P.apple(m, { r: .022, tint: 0x8e3b16, second: 0xb98132, skin: 'skin' })))
}, { size: .34, hot: true })
dish('raisedpie', 'Hochgebaute Pastete', 'Raised game pie', 'main', 1200, (m, { left }) => {
  const b = W.plate(m, .15, 'pewter'), k = Math.min(left, .84), r = .098, h = .068, part = clamp(k, .06, 1) * TAU
  const fillTint = (u, v, p) => blend(0x8a4a38, 0xd8a98c, clamp(.5 + fleck(p, .009) * 1.5))
  m.item('pie', 'cake', () => m.at([0, b.y, 0], () => {
    P.round(m, { r, left: k, turn: .5, taper: .95, edge: .002, wobble: .012, layers: [{ h: .009, skin: 'pastry', tint: 0xdcae66 }, { h: h - .021, skin: 'mince', tint: fillTint }, { h: .004, skin: 'jelly', tint: 0xb98a3a }, { h: .008, skin: 'pastry', tint: 0xdcae66 }], side: { skin: 'pastry', tint: (u, v) => blend(0xb87430, 0x8a4c17, .5 + .5 * Math.sin(u * 260)) }, top: { skin: 'pastry', tint: 0xb87430, heat: .9 } })
    const n = 26
    for (let i = 0; i < n; i++) { const a = .5 + (i + .5) / n * part; m.at([Math.cos(a) * r * .97, h, Math.sin(a) * r * .97], { ry: -a }, () => m.ball([.0085, .0065, .0108], { skin: 'pastry', tint: 0xc07c34, seg: 14, shape: q => { q[1] += q[2] * .35; return q } })) }
    for (let i = 0; i < 9; i++) { const a = .75 + i / 9 * (part - .3), d = .054; m.at([Math.cos(a) * d, h - .001, Math.sin(a) * d], { ry: -a + 1.1 }, () => m.leaf({ skin: 'pastry', tint: 0xa8662a, len: .034, wid: .0105, curl: .12, fold: .25 })) }
  }))
}, { size: .16 })
dish('capon', 'Gebratener Kapaun', 'Roast capon', 'main', -200, m => {
  const b = W.plate(m, .175, 'pewter')
  m.item('gravy', 'soup', () => m.at([0, b.y, 0], () => P.pool(m, { r: .085, h: .002, tint: 0x7a3d14, oval: 1.15 })))
  m.item('bird', 'meat', () => m.at([-.018, b.y - .002, 0], { ry: .2 }, () => P.bird(m, { s: 1.05 })))
  for (let i = 0; i < 7; i++) m.piece('onion', 'cooked', () => { const a = i * .9 + .2; m.at([Math.cos(a) * .112, b.y + .008, Math.sin(a) * .1], () => P.onion(m, { r: .0145, tint: 0xc98a4c })) })
  m.item('herbs', 'leaf', () => { for (const a of [.6, 2.4, 4.1]) m.at([Math.cos(a) * .1, b.y + .009, Math.sin(a) * .088], { ry: a }, () => P.sprig(m, { s: 1.7, tint: 0x4a6b2a })) })
}, { size: .19, hot: true })
dish('pike', 'Hecht mit Kräutern', 'Pike with herbs', 'main', -1000, m => {
  const b = W.board(m, .4, .15)
  m.item('leaves', 'leaf', () => { for (let i = 0; i < 8; i++) m.at([-.15 + i * .043, b.y, (i & 1 ? 1 : -1) * .03], { ry: m.r() * 6 }, () => P.sprig(m, { s: 2.4, tint: 0x4d7a30 })) })
  m.item('fish', 'fish', () => m.at([0, b.y + .002, 0], () => P.fish(m, { len: .35, tint: 0x6f6a3a, belly: 0xcfc089 })))
}, { size: .21 })
dish('cheesewheel', 'Käselaib', 'Wheel of cheese', 'snack', -800, (m, { left }) => {
  const b = W.board(m, .3, .3, 'wood', { round: true })
  m.item('wheel', 'cheese', () => m.at([-.015, b.y, 0], () => P.wheel(m, { r: .112, h: .066, left: Math.min(left, .8), holes: 3 })))
  m.piece('wedge', 'cheese', () => m.at([.045, b.y, .03], { ry: .25 }, () => P.wedge(m, { r: .1, part: .085, edge: .006, layers: [{ h: .062, skin: 'cheese', tint: 0xf0cf74 }], side: { skin: 'rind', tint: 0xc08f3e }, top: { skin: 'rind', tint: 0xc08f3e } })))
}, { size: .16, open: true })
dish('trencher', 'Ragout auf Brotteller', 'Ragout on a bread trencher', 'main', 1100, m => {
  const b = W.board(m, .22, .19, 'wood', { h: .012 })
  m.item('bread', 'bread', () => m.at([0, b.y, 0], () => m.puck({ outline: t => { const a = t * TAU; return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .4 * .088, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .4 * .073] }, h: .024, bevel: .18, rough: .002, inner: 10, seg: 60, top: rye, side: { skin: 'darkcrust', tint: 0x6b3c1a } })))
  const y = b.y + .0235
  m.item('sauce', 'soup', () => m.at([0, y, 0], () => P.pool(m, { r: .053, h: .006, tint: 0x5d2a10, oval: 1.18 })))
  m.item('meat', 'meat', () => m.heap(17, { r: .042, size: .0115, floor: () => y + .001, tall: 1 }, (i, p) => m.at([p.x, p.y - .003, p.z], { ry: p.a, rx: p.a }, () => m.ball([.0135, .0095, .011], { pow: 3.4, skin: 'roast', tint: 0x7c3f1d, warp: .22, seg: 18 }))))
  m.item('roots', 'cooked', () => { for (let i = 0; i < 9; i++) { const a = i * 2.4, d = .02 + i * .0035; m.at([Math.cos(a) * d * 1.2, y + .013, Math.sin(a) * d], { ry: a, rx: .4 }, () => m.puck({ r: .0082, h: .005, top: { skin: 'boiled', tint: 0xe3d3a2 }, side: { skin: 'boiled', tint: 0xd6c08a }, seg: 16 })) } })
  m.item('herbs', 'leaf', () => P.chopped(m, 36, { r: .045, y: y + .022, size: .002 }))
}, { size: .12, hot: true })
dish('peasepottage', 'Erbsmus', 'Pease pottage', 'main', -3000, m => {
  const b = W.bowl(m, .08, .055, 'wood'), f = b.fill(.75)
  m.item('mash', 'porridge', () => P.fill(m, f, { skin: 'porridge', tint: 0xa9a04a, lumps: .004 }))
  m.item('onion', 'cooked', () => m.at([0, f.y, 0], () => P.strands(m, 16, { r: .024, h: .006, len: .03, w: .0012, skin: 'kraut', tint: 0x9c6224 })))
}, { size: .085, hot: true })
dish('gingerbread', 'Lebkuchen', 'Gingerbread', 'sweet', 1296, m => {
  const b = W.plate(m, .12, 'pewter')
  let y = b.y
  for (let i = 0; i < 6; i++) m.piece('cake', 'rusk', () => {
    const lay = i < 4, a = i / 4 * TAU + .4, x = lay ? Math.cos(a) * .042 : (i - 4.5) * .038, z = lay ? Math.sin(a) * .042 : .004
    m.at([x, y + (lay ? 0 : .0105), z], { ry: m.r() * 6 }, () => {
      m.puck({ r: .033, h: .0105, dome: .0028, bevel: .5, rough: .0012, inner: 8, seg: 32, top: { skin: 'crust', tint: i % 2 ? 0x7b4520 : 0x8b5227 }, side: { skin: 'crust', tint: 0x6b3a1a } })
      for (let k = 0; k < 5; k++) { const t = k / 5 * TAU; m.at([Math.cos(t) * .0155, .0126, Math.sin(t) * .0155], { ry: -t }, () => P.almond(m)) }
      m.at([0, .013, 0], () => m.ball([.0045, .002, .0045], { skin: 'jelly', tint: 0xa3161a, seg: 12 }))
    })
  })
}, { size: .125 })
dish('applebowl', 'Äpfel und Birnen', 'Apples and pears', 'sweet', -500, (m, { left }) => {
  const b = W.bowl(m, .125, .06, 'wood', { foot: .55 })
  const at = [[-.05, .0, .016], [.02, .05, .014], [.045, -.018, .014], [-.02, -.05, .014], [.0, .004, .05], [-.06, .045, .046]]
  at.slice(0, Math.ceil(at.length * left)).forEach(([x, z, y], i) => m.piece('fruit', 'fruit', () => m.at([x, y, z], () => i % 3 === 1 ? P.pear(m, {}) : P.apple(m, { r: m.r.range(.03, .034), tint: m.r.pick([0xb3261c, 0x9e2b1a, 0xc0461e]), second: m.r.pick([0xd9b13d, 0xb8b54a]) }))))
  m.item('stalks', 'fruit', () => { if (left < 1) for (let i = 0; i < 2; i++) m.at([.012 - i * .03, b.y + .001, .01 * i], { ry: i * 2 }, () => m.tube([[-.008, .002, 0], [0, .003, .001], [.009, .002, 0]], .0014, { skin: 'root', tint: 0x4b2e14, seg: 6 })) })
}, { size: .13, clears: true })
// ---- Lean years -------------------------------------------------------------
dish('watersoup', 'Wassersuppe', 'Water soup', 'soup', 800, m => {
  const b = W.bowl(m, .085, .05, 'coarse'), f = b.fill(.62)
  m.item('soup', 'soup', () => P.fill(m, f, { skin: 'broth', tint: 0xa8a07c }))
  m.item('bread', 'bread', () => { for (let i = 0; i < 4; i++) m.at([m.r.range(-.035, .035), f.y - .003, m.r.range(-.035, .035)], { ry: m.r() * 6, rz: m.r.range(-.25, .25) }, () => m.ball([.014, .0055, .011], { ...rye, tint: 0x7a5732, warp: .3, pow: 3, seg: 18 })) })
  m.item('herbs', 'leaf', () => P.chopped(m, 9, { r: .05, y: f.y, size: .0024 }))
}, { size: .09, hot: true })
dish('faminebread', 'Hungerbrot aus Kleie und Rinde', 'Famine bread of bran and bark', 'bread', 500, (m, { left }) => {
  const b = W.board(m, .27, .17)
  m.item('bread', 'bread', () => m.at([-.02, b.y, 0], () => P.long(m, { len: .19, wid: .11, h: .052, left: Math.min(left, .66), skin: 'darkcrust', tint: 0x4e3a28, warp: .16, cut: { skin: 'ryecrumb', tint: (u, v, p) => blend(0x6e5538, 0x3a2a1a, clamp(fleck(p, .006) * 2)) }, rim: 0x33251a })))
  m.item('crumbs', 'bread', () => { for (let i = 0; i < 22; i++) m.at([m.r.range(.06, .115), b.y, m.r.range(-.05, .05)], () => m.ball(m.r.range(.0012, .0035), { ...rye, tint: 0x5f472d, warp: .3, seg: 7 })) })
}, { size: .15 })
dish('jacketpotatoes', 'Drei Pellkartoffeln', 'Three potatoes in their skins', 'main', 1740, m => {
  const b = W.plate(m, .11, 'slip')
  for (let i = 0; i < 3; i++) m.piece('potato', 'cooked', () => m.at([[-.024, .026, .002][i], b.y, [-.012, -.016, .03][i]], () => P.potato(m, { r: .021, tint: 0xa67c45, skin: 'root' })))
  m.item('salt', 'sweet', () => m.at([.052, b.y + .002, .024], () => P.mound(m, { r: .011, h: .005, skin: 'sugar', tint: 0xf5f4ef })))
}, { size: .115, needs: ['potato'], hot: true })
dish('nettlesoup', 'Brennnesselsuppe', 'Nettle soup', 'soup', -500, m => {
  const b = W.plate(m, .12, 'enamel', { deep: .034 })
  m.item('soup', 'soup', () => P.fill(m, b.fill(.0225), { skin: 'broth', tint: 0x55702a, lumps: .0005 }))
  m.item('herbs', 'leaf', () => { P.chopped(m, 90, { r: .082, y: .0226, size: .0036, tint: 0x33561c }); for (let i = 0; i < 3; i++) m.at([m.r.range(-.04, .04), .0226, m.r.range(-.04, .04)], { ry: i * 2 }, () => m.leaf({ skin: 'herb', tint: 0x3c6420, len: .034, wid: .012, lobes: .12, curl: .1, nu: 8, nv: 26 })) })
  m.item('potato', 'cooked', () => { for (let i = 0; i < 5; i++) m.at([m.r.range(-.05, .05), .017, m.r.range(-.05, .05)], () => P.cube(m, .012, { skin: 'boiled', tint: 0xe2c878 })) })
}, { size: .125, hot: true, needs: [] })
dish('turnipstew', 'Steckrübeneintopf', 'Swede stew', 'main', 1750, m => {
  const b = W.plate(m, .125, 'enamel', { deep: .036 })
  m.item('stew', 'soup', () => P.fill(m, b.fill(.024), { skin: 'broth', tint: 0xb08a3c }))
  m.item('turnip', 'cooked', () => m.heap(46, { r: .078, size: .0085, floor: () => .013, tall: .25 }, (i, p) => m.at([p.x, p.y - .003, p.z], { ry: p.a, rx: m.r.range(-.5, .5) }, () => P.cube(m, .0145, { skin: 'boiled', tint: m.r.pick([0xe0a845, 0xd99a38, 0xe8bb62]) }))))
  m.item('potato', 'cooked', () => { for (let i = 0; i < 3; i++) m.at([m.r.range(-.05, .05), .021, m.r.range(-.05, .05)], { ry: i }, () => P.cube(m, .016, { skin: 'boiled', tint: 0xe9d9a2 })) })
  m.item('herbs', 'leaf', () => P.chopped(m, 26, { r: .075, y: .03 }))
}, { size: .13, hot: true, needs: ['potato', 'swede'] })
dish('warbread', 'K-Brot, Kriegsbrot', 'K-bread, wartime loaf', 'bread', 1914, (m, { left }) => {
  const b = W.board(m, .3, .17), cut = { skin: 'ryecrumb', tint: (u, v, p) => blend(0x8a6a48, 0xc2a878, clamp(fleck(p, .007) * 1.8)) }
  m.item('bread', 'bread', () => m.at([-.035, b.y, 0], () => P.long(m, { len: .21, wid: .1, h: .078, left: Math.min(left, .6), end: .3, skin: 'darkcrust', tint: 0x4a2f1b, cut, rim: 0x2e1c10 })))
  for (let i = 0; i < 2; i++) m.piece('slice', 'bread', () => layFlat(m, .088 + i * .008, b.y + i * .009, i * .012, 1.4 + i * .3, () => P.slice(m, { wid: .097, h: .076, thick: .0085, face: cut, rim: { skin: 'darkcrust', tint: 0x4a2f1b } })))
}, { size: .17, needs: ['potato'] })
dish('turnipcutlet', 'Steckrübenkotelett', 'Swede cutlet', 'main', 1916, m => {
  const b = W.plate(m, .125, 'plain')
  for (let i = 0; i < 2; i++) m.piece('cutlet', 'cooked', () => m.at([-.022 + i * .03, b.y + i * .007, -.018 + i * .018], { ry: .5 + i, rz: i * -.09 }, () => P.patty(m, { r: .034, h: .012, tint: 0xb07a30, oval: 1.25 })))
  for (let i = 0; i < 3; i++) m.piece('potato', 'cooked', () => m.at([-.05 + i * .036, b.y, .045 - i * i * .004], () => P.potato(m, { r: .0165 })))
}, { size: .13, hot: true, needs: ['potato', 'swede'] })
dish('ersatzcoffee', 'Ersatzkaffee', 'Ersatz coffee', 'drink', 1780, m => { W.cup(m, .042, .062, 'enamel', { saucer: false, liquid: 0x3a2412 }) }, { size: .06, hot: true })
dish('cornbread', 'Maisbrot', 'Maize bread', 'bread', 1946, (m, { left }) => {
  const b = W.board(m, .28, .17), cut = { skin: 'sponge', tint: 0xe9bd4c }
  m.item('bread', 'bread', () => m.at([-.03, b.y, 0], () => P.long(m, { len: .2, wid: .1, h: .07, left: Math.min(left, .68), end: .25, skin: 'crust', tint: 0xc08a34, cut })))
  m.piece('slice', 'bread', () => layFlat(m, .092, b.y, .005, 1.3, () => P.slice(m, { wid: .096, h: .07, thick: .011, face: cut, rim: { skin: 'crust', tint: 0xb87e2c } })))
}, { size: .16, needs: ['maize'] })
dish('lardbread', 'Schmalzstulle', 'Bread and dripping', 'snack', 1100, m => {
  const b = W.board(m, .25, .16)
  for (let i = 0; i < 2; i++) m.piece('bread', 'bread', () => layFlat(m, -.052 + i * .098, b.y, m.r.range(-.01, .01), .15 + i * .2, () => {
    P.slice(m, { wid: .1, h: .078, thick: .012, face: rye, rim: { skin: 'darkcrust', tint: 0x5c351a } })
    m.item('lard', 'cured', () => m.at([0, .011, 0], () => { m.puck({ outline: t => { const a = t * TAU; return [Math.cos(a) * .042, Math.sin(a) * .031] }, h: .0035, rough: .0022, inner: 12, top: { skin: 'fat', tint: 0xf3ead8 }, side: { skin: 'fat', tint: 0xf3ead8 } }); P.crackling(m, 24, { r: .029, y: .0035, size: .003 }) }))
    m.item('gherkin', 'pickled', () => { for (let k = 0; k < 3; k++) m.at([-.018 + k * .017, .0165, .003], { rz: .15, ry: k }, () => m.puck({ r: .0085, h: .0026, seg: 22, top: { skin: 'pulp', tint: (u, v) => v > .8 ? 0x5f7a2c : 0xb9bd62 }, side: { skin: 'peel', tint: 0x4f6a22 } })) })
  }))
}, { size: .14 })
// ---- 1900 -------------------------------------------------------------------
const klos = (m, n, r0, y, tint = 0xe4d49c) => { for (let i = 0; i < n; i++) m.piece('dumpling', 'cooked', () => { const a = i / n * TAU + .3; m.at([n > 1 ? Math.cos(a) * r0 : 0, y, n > 1 ? Math.sin(a) * r0 : 0], () => P.dumpling(m, { r: .03, tint })) }) }
const roastSlices = (m, n, y, { x = 0, z = 0, tint = 0x8a5238, wid = .085, h = .06, rim = 0x4b210f, step = .016, face } = {}) => { for (let i = 0; i < n; i++) m.at([x + i * step, y + .002, z], { ry: Math.PI / 2 }, () => m.at([0, h * .3, 0], { rx: -.42 }, () => P.slice(m, { wid, h, thick: .008, face: face ?? { skin: 'meat', tint }, rim: { skin: 'roast', tint: rim }, flat: .25 }))) }
dish('sauerbraten', 'Sauerbraten mit Klößen und Rotkohl', 'Sauerbraten with dumplings and red cabbage', 'main', 1750, m => {
  const b = W.plate(m, .15, 'onion'), y = b.y
  m.item('sauce', 'soup', () => m.at([-.018, y, -.02], () => P.pool(m, { r: .062, h: .0032, tint: 0x4e210c, oval: 1.2 })))
  m.item('roast', 'meat', () => m.at([-.062, y, -.034], { ry: .1 }, () => roastSlices(m, 4, .001, { tint: 0x7d4a34 })))
  m.at([.047, 0, .034], () => klos(m, 2, .031, y))
  m.item('cabbage', 'pickled', () => m.at([-.045, y, .044], () => P.strands(m, 90, { r: .036, h: .02, len: .036, w: .0014, skin: 'kraut', tint: 0x8a2358 })))
  m.item('herbs', 'leaf', () => m.at([.045, y + .055, .03], () => P.sprig(m)))
}, { size: .155, hot: true, needs: ['potato'] })
dish('roastgoose', 'Gänsebraten', 'Roast goose', 'main', 800, m => {
  const b = W.plate(m, .2, 'silver')
  m.item('gravy', 'soup', () => m.at([0, b.y, 0], () => P.pool(m, { r: .1, h: .002, tint: 0x6b3010, oval: 1.12 })))
  m.item('goose', 'meat', () => m.at([-.02, b.y - .002, 0], () => P.bird(m, { s: 1.25, tint: 0xa05c28, goose: 1 })))
  for (let i = 0; i < 6; i++) m.piece('apple', 'fruit', () => { const a = i / 6 * TAU + .5; m.at([Math.cos(a) * .125, b.y + .005, Math.sin(a) * .115], () => P.apple(m, { r: .021, tint: 0x9a3c18, second: 0xc2882f, skin: 'skin' })) })
  m.item('herbs', 'leaf', () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.at([Math.cos(a) * .13, b.y + .008, Math.sin(a) * .115], { ry: a * 2 }, () => P.sprig(m, { s: 1.8, tint: 0x4d6e2c })) } })
}, { size: .22, hot: true })
dish('consomme', 'Kraftbrühe mit Eierstich', 'Consommé royale', 'soup', 1800, (m, { left }) => {
  const b = W.plate(m, .12, 'onion', { deep: .032 }), y = mix(.0095, .021, left), n = k => Math.ceil(k * left)
  m.item('soup', 'soup', () => left > 0 ? P.fill(m, b.fill(y), { skin: 'broth', tint: 0x9a5c14 }) : m.at([.008, b.y, .01], () => P.pool(m, { r: .026, h: .0007, skin: 'broth', tint: 0x9a5c14, lump: .6 })))
  m.item('royale', 'egg', () => { for (let i = 0; i < n(12); i++) m.at([m.r.range(-.05, .05), y - .006, m.r.range(-.05, .05)], { ry: m.r() * 6 }, () => m.puck({ outline: t => { const q = (t * 4) % 1; return .0085 / Math.max(.72, Math.cos((q - .5) * TAU / 4)) }, h: .009, bevel: .12, seg: 16, top: { skin: 'white', tint: 0xf3dc88 }, side: { skin: 'white', tint: 0xecd074 } })) })
  m.item('roots', 'cooked', () => { for (let i = 0; i < n(10); i++) m.at([m.r.range(-.06, .06), y - .003, m.r.range(-.055, .055)], () => P.cube(m, .006, { skin: 'boiled', tint: 0xdc7a22 })) })
  m.item('herbs', 'leaf', () => P.chopped(m, n(40), { r: .08, y }))
}, { size: .125, hot: true, clears: true })
dish('gugelhupf', 'Gugelhupf', 'Gugelhupf', 'sweet', 1700, (m, { left }) => {
  const b = W.plate(m, .15, 'onion')
  m.item('cake', 'cake', () => m.at([0, b.y - .001, 0], { ry: 1 }, () => P.gugelhupf(m, { left: Math.min(left, .84) })))
}, { size: .155, dust: { cake: .5 } })
dish('winejelly', 'Weingelee', 'Wine jelly', 'sweet', 1700, (m, { left }) => {
  const b = W.plate(m, .105, 'porcelain')
  m.item('jelly', 'sweet', () => m.at([0, b.y, 0], () => {
    if (left > 0) P.jellymould(m, { left, tint: v => blend(0x8e0f1e, 0xc42a30, v) })
  }))
  m.item('cream', 'dairy', () => { if (left >= 1) m.at([0, b.y + .056, 0], () => P.rosette(m, { r: .015, h: .018 })); spread(m, 8, .06, i => { if (i < 8 * left) m.at([0, b.y + .001, 0], () => P.rosette(m, { r: .008, h: .009 })) }) })
  if (left >= 1) m.piece('cherry', 'berry', () => m.at([0, b.y + .068, 0], () => P.orb(m, .0078, { tint: 0x8c0a18 })))
  m.item('traces', 'sweet', () => { if (left < 1) for (let i = 0; i < 3; i++) m.at([.02 - i * .022, b.y, .012 * i - .01], () => P.pool(m, { r: .008, h: .0007, skin: 'jelly', tint: 0x9a1420, lump: .7 })) })
}, { size: .11, clears: true })
dish('carp', 'Karpfen blau', 'Carp in blue', 'main', 1600, m => {
  const b = W.plate(m, .19, 'onion')
  m.item('fish', 'fish', () => m.at([0, b.y + .002, -.022], () => P.fish(m, { len: .29, tint: 0x4e7290, belly: 0xb8c6c8 })))
  for (let i = 0; i < 5; i++) m.piece('potato', 'cooked', () => m.at([-.075 + i * .036, b.y, .063 - Math.abs(i - 2) * .006], () => P.potato(m, { r: .0165, tint: 0xecd27a })))
  for (let i = 0; i < 3; i++) m.piece('lemon', 'fruit', () => m.at([-.02 + i * .026, b.y + .036, -.02], { rx: .3, rz: i * .1 }, () => P.citrusSlice(m, { r: .0165, h: .003 })))
  m.item('herbs', 'leaf', () => { P.chopped(m, 40, { r: .03, y: b.y + .03 }); m.at([.1, b.y + .004, .04], () => P.sprig(m, { s: 2 })) })
}, { size: .2, hot: true, needs: ['potato'] })
// ---- Economic miracle -------------------------------------------------------
dish('cheesehedgehog', 'Käseigel', 'Cheese hedgehog', 'snack', 1952, m => {
  const b = W.plate(m, .12, 'pastel'), R = .052
  m.item('melon', 'fruit', () => m.at([0, b.y - .004, 0], () => m.ball([R * 1.15, R, R], { skin: 'citrus', tint: 0xd9b84c, foot: .98, seg: 40, warp: .03 })))
  for (let i = 0; i < 46; i++) m.piece('bite', 'cheese', () => {
    const y = 1 - .9 * (i + .5) / 46, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = [Math.cos(a) * q * 1.15, y, Math.sin(a) * q]
    m.along([d[0] * R, b.y - .004 + d[1] * R, d[2] * R], d, () => {
      m.item('ware', 'ware', () => m.tube([[0, -.004, 0], [0, .014, 0], [0, .034, 0]], .0007, { skin: 'wood', tint: 0xe0c48c, seg: 5, steps: 1 }))
      m.at([0, .006, 0], () => m.block([.0125, .0115, .0125], { skin: 'cheese', tint: i % 3 ? 0xf2c94e : 0xf3e0a0, round: .08, warp: .01, seg: 14 }))
      m.at([0, .0225, 0], () => i % 2 ? m.ball(.0068, { skin: 'berry', tint: i % 4 === 1 ? 0x3b1838 : 0xa9b84c, seg: 14, warp: .02 }) : m.ball(.0062, { skin: 'berry', tint: i % 4 ? 0x8f9a3a : 0xb0151f, seg: 14, warp: .02 }))
    })
  })
}, { size: .12 })
dish('toasthawaii', 'Toast Hawaii', 'Toast Hawaii', 'snack', 1955, m => {
  const b = W.plate(m, .12, 'pastel'), sq = k => t => { const a = t * TAU, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** .3 * .05 * k, Math.sign(s) * Math.abs(s) ** .3 * .05 * k] }
  m.at([0, b.y, 0], { ry: .3 }, () => {
    m.item('toast', 'bread', () => m.puck({ outline: sq(1), h: .012, bevel: .15, seg: 48, top: { skin: 'crumb', tint: 0xd9a75c }, side: { skin: 'crust', tint: 0xa9692a } }))
    m.item('ham', 'cured', () => m.at([.001, .012, 0], () => m.puck({ outline: sq(1.04), h: .003, rough: .001, seg: 48, inner: 8, top: { skin: 'meat', tint: 0xe09a92 }, side: { skin: 'meat', tint: 0xd98c84 } })))
    m.item('pineapple', 'fruit', () => m.at([0, .0145, 0], () => m.lathe([[.014, 0], [.036, 0], [.0375, .004], [.036, .0085], [.0145, .0085], [.013, .004], [.014, 0]], { skin: 'pulp', tint: 0xf2cd3e, seg: 44 })))
    m.item('cheese', 'cheese', () => { const s = m.r() * 9; m.sheet({ nu: 60, nv: 26, skin: 'cheese', heat: .9, tint: (u, v, p) => blend(0xf4bb3a, 0xb86a1a, clamp(noise(p[0] * 60 + s, p[2] * 60, 2) * 1.7 - .1)), f: (u, v) => { const [x, z] = sq(1.02 + .09 * noise(Math.cos(u * TAU) * 2 + s, Math.sin(u * TAU) * 2, 0))(u), X = x * v, Z = z * v, d = Math.hypot(X, Z), ring = P.smooth(.007, .017, d) * (1 - P.smooth(.033, .043, d)); return [X, .0162 + .0085 * ring - (v > .86 ? (v - .86) * .055 : 0), Z] } }) })
    m.piece('cherry', 'sweet', () => m.at([0, .0165, 0], () => P.orb(m, .0092, { tint: 0xc20f1c, skin: 'jelly' })))
  })
}, { size: .125, hot: true, needs: ['pineapple'] })
dish('russianeggs', 'Russische Eier', 'Russian eggs', 'starter', 1880, m => {
  const b = W.plate(m, .13, 'pastel')
  m.item('salad', 'leaf', () => m.at([0, b.y, 0], () => P.lettuce(m, 9, { r: .066, tint: 0x8fb545 })))
  spread(m, 7, .05, i => m.piece('egg', 'egg', () => m.at([0, b.y + .007, 0], () => {
    P.halfEgg(m, { pipe: false })
    m.item('cream', 'dairy', () => m.at([-.002, .017, 0], () => P.rosette(m, { r: .0115, h: .012, tint: 0xf5e19a })))
    m.item('caviar', 'fish', () => { for (let k = 0; k < 9; k++) m.at([m.r.range(-.005, .002), .026 + m.r() * .002, m.r.range(-.003, .003)], () => m.ball(.0013, { seg: 7, skin: 'berry', tint: 0x18171c, warp: 0 })) })
  })))
  m.at([0, b.y + .006, 0], () => { for (let i = 0; i < 4; i++) m.piece('tomato', 'fruit', () => m.at([Math.cos(i * 1.6) * .012, 0, Math.sin(i * 1.6) * .012], { ry: -i * 1.6, rz: .3 }, () => m.ball([.014, .009, .008], { skin: 'berry', tint: 0xcc2414, seg: 18 }))) })
}, { size: .135, needs: ['tomato'] })
dish('potatosalad', 'Kartoffelsalat mit Würstchen', 'Potato salad with frankfurters', 'main', 1870, m => {
  const b = W.plate(m, .135, 'plain')
  m.item('salad', 'cooked', () => m.at([-.02, 0, .018], () => { m.heap(62, { r: .05, size: .0072, floor: () => b.y, tall: .7 }, (i, p) => m.at([p.x, p.y - .004, p.z], { ry: p.a, rx: m.r.range(-.7, .7), rz: m.r.range(-.5, .5) }, () => m.puck({ r: m.r.range(.0088, .0122), h: .0042, rough: .0008, seg: 16, inner: 3, top: { skin: 'boiled', tint: 0xe6c668 }, side: { skin: 'boiled', tint: 0xdab558 } }))) }))
  m.item('cream', 'dairy', () => m.at([-.02, b.y, .018], () => P.mound(m, { r: .053, h: .022, skin: 'cream', tint: 0xf0e4bd, lump: .25 })))
  for (let i = 0; i < 2; i++) m.piece('sausage', 'cured', () => m.at([.01, b.y + .003, -.046 - i * .024], { ry: -.12 }, () => P.sausage(m, { len: .155, r: .0102, bow: .13, tint: 0xb0502a })))
  m.item('mustard', 'pickled', () => m.at([.066, b.y, .02], () => P.mound(m, { r: .017, h: .009, skin: 'cream', tint: 0xc9971f, swirl: .0018 })))
  m.item('gherkin', 'pickled', () => { for (let i = 0; i < 6; i++) m.at([m.r.range(-.055, .015), .031, m.r.range(-.012, .045)], { ry: m.r() * 6, rz: .3 }, () => P.cube(m, .0062, { skin: 'peel', tint: 0x6b8432 })) })
  m.item('herbs', 'leaf', () => m.at([-.02, 0, .018], () => P.chopped(m, 50, { r: .044, y: b.y + .024, size: .002 })))
}, { size: .14, needs: ['potato'] })
dish('frankfurterkranz', 'Frankfurter Kranz', 'Frankfurt crown cake', 'sweet', 1735, (m, { left }) => {
  const b = W.plate(m, .15, 'porcelain'), k = Math.min(left, .86), a1 = TAU * k, R = .068, w = .037, H = .068
  const sec = t => { const a = t * TAU, c = Math.cos(a), s = Math.sin(a); return [R + Math.sign(c) * Math.abs(c) ** .55 * w, H / 2 + Math.sign(s) * Math.abs(s) ** .55 * H / 2] }
  m.item('cake', 'cake', () => m.at([0, b.y, 0], { ry: .8 }, () => {
    m.sheet({ nu: 60, nv: 90, skin: 'mince', tint: 0xd9a24e, heat: .3, f: (u, v) => { const [r, y] = sec(u), a = v * a1; return [Math.cos(a) * r, y, Math.sin(a) * r] } })
    const pal = [{ c: 0xebc873, s: 'sponge' }, { c: 0xfaf0d2, s: 'cream' }, { c: 0xb0182a, s: 'jelly' }]
    for (const a of [.001, a1 - .001]) [[0, .26, 0], [.26, .32, 1], [.32, .35, 2], [.35, .58, 0], [.58, .65, 1], [.65, .68, 2], [.68, .95, 0], [.95, 1, 1]].forEach(([lo, hi, p]) => m.sheet({ nu: 14, nv: 3, wrap: false, skin: pal[p].s, tint: pal[p].c, f: (u, v) => { const y = mix(lo, hi, v) * H, e = Math.max(0, 1 - Math.abs(y / H * 2 - 1) ** 3.6) ** (1 / 3.6), r = R + (u * 2 - 1) * w * .97 * Math.max(.45, e); return [Math.cos(a) * r, y, Math.sin(a) * r] } }))
    for (let i = 0; i < 700; i++) { const a = m.r() * a1, [r, y] = sec(m.r.range(-.06, .56)); m.at([Math.cos(a) * r, y, Math.sin(a) * r], { ry: m.r() * 6, rx: m.r() * 6 }, () => m.ball([.0031, .002, .0025], { skin: 'nut', tint: m.r.pick([0xc07d2c, 0xd9a24e, 0xa86420]), pow: 4, seg: 6, warp: .2 })) }
    const n = Math.round(11 * k)
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * a1; m.at([Math.cos(a) * R, H - .001, Math.sin(a) * R], () => { m.item('cream', 'dairy', () => P.rosette(m, { r: .0115, h: .012, tint: 0xfbeecb })); m.item('cherry', 'sweet', () => m.at([0, .009, 0], () => P.orb(m, .0058, { skin: 'jelly', tint: 0xb80f1e }))) }) }
  }))
}, { size: .155 })
// ---- Saxony -----------------------------------------------------------------
dish('stollen', 'Dresdner Christstollen', 'Dresden Christmas stollen', 'sweet', 1474, (m, { left }) => {
  const b = W.board(m, .38, .16), fruit = (u, v, p) => { const n = fleck(p, .0078, 1), k = fleck(p, .0088, 5); return n > .3 ? 0x3c1a12 : k > .36 ? 0xd98a1e : k < -.42 ? 0xf5e6c4 : 0xe6c47e }
  m.item('stollen', 'rusk', () => m.at([-.035, b.y, 0], () => {
    P.long(m, { len: .29, wid: .115, h: .068, left: Math.min(left, .78), end: .45, skin: 'crust', tint: 0xb9803a, warp: .09, cut: { skin: 'sponge', tint: fruit }, rim: 0x8a5520, seg: 48 })
  }))
  for (let i = 0; i < 2; i++) m.piece('slice', 'rusk', () => layFlat(m, .108 + i * .018, b.y + i * .008, .008 * i, 1.5 - i * .25, () => P.slice(m, { wid: .108, h: .064, thick: .011, face: { skin: 'sponge', tint: fruit }, rim: { skin: 'crust', tint: 0xb9803a } })))
  m.item('sugar', 'sweet', () => { for (let i = 0; i < 40; i++) m.at([m.r.range(-.17, .17), b.y, m.r.range(-.07, .07)], () => m.ball(m.r.range(.0006, .0018), { skin: 'sugar', tint: 0xffffff, seg: 6 })) })
}, { size: .2, dust: { stollen: .97 } })
dish('eierschecke', 'Dresdner Eierschecke', 'Dresden Eierschecke', 'sweet', 1850, m => {
  const b = W.plate(m, .115, 'onion')
  for (let i = 0; i < 2; i++) m.piece('cake', 'pie', () => m.at([i ? .03 : -.026, b.y, i ? .018 : -.014], { ry: i ? -.5 : .35 }, () => {
    const w = .048, d = .076, layer = (y, h, o, dome = 0) => m.at([0, y, 0], () => m.ball([w / 2, h / 2, d / 2], { pow: 14, warp: .006, seg: 44, ...o, shape: q => { q[1] += h / 2; if (dome && q[1] > h * .7) q[1] += dome * noise(q[0] * 50 + i * 9, q[2] * 50, 1); return q } }))
    layer(0, .0105, { skin: 'sponge', tint: 0xdcae62 }); layer(.0098, .0165, { skin: 'curd', tint: 0xffe6b4 })
    layer(.0256, .0145, { skin: 'cream', heat: .9, tint: (u, v, p) => p[1] > .0125 ? blend(0xe0a23a, 0x9c5a18, clamp(.2 + noise(p[0] * 60, p[2] * 60, i) * 1.4)) : 0xf2cf6c }, .003)
  }))
}, { size: .12 })
dish('quarkkeulchen', 'Quarkkeulchen mit Apfelmus', 'Saxon quark pancakes with apple sauce', 'sweet', 1780, m => {
  const b = W.plate(m, .125, 'onion')
  for (let i = 0; i < 4; i++) m.piece('cake', 'cake', () => m.at([-.034 + i * .02, b.y + .003 + i * .0035, -.022 + (i & 1) * .012], { ry: i * 1.3, rz: i ? .3 : 0 }, () => P.patty(m, { r: .0285, h: .0145, oval: 1.15, tint: 0xcf8d34, skin: 'pastry' })))
  m.item('applesauce', 'porridge', () => m.at([-.006, b.y, .043], () => P.mound(m, { r: .029, h: .013, skin: 'porridge', tint: 0xe3c06a, lump: .16 })))
  m.item('raisins', 'dried', () => { for (let i = 0; i < 9; i++) m.at([m.r.range(-.05, .055), b.y + .001, m.r.range(-.04, .04)], () => P.orb(m, .0036, { tint: 0x3a1c14, warp: .3, skin: 'nut' })) })
}, { size: .13, hot: true, needs: ['potato'], dust: { cake: .42 } })
dish('allerlei', 'Leipziger Allerlei', 'Leipziger Allerlei', 'main', 1815, m => {
  const b = W.plate(m, .145, 'onion'), y = b.y
  m.item('sauce', 'dairy', () => m.at([0, y - .0005, 0], () => P.pool(m, { r: .078, h: .004, skin: 'cream', tint: 0xf1d99a, lump: .1 })))
  m.item('asparagus', 'cooked', () => { for (let i = 0; i < 6; i++) m.at([.004, y + .002 + (i > 3 ? .011 : 0), -.043 + (i % 4) * .0135 + (i > 3 ? .007 : 0)], { ry: m.r.range(-.06, .06) }, () => P.spear(m, { len: .13 })) })
  m.item('carrots', 'cooked', () => { for (let i = 0; i < 7; i++) m.at([-.052 + i * .009, y + .003, .034 + m.r.range(-.006, .006)], { ry: 1.2 + m.r.range(-.3, .3) }, () => P.carrot(m, { len: .052, r: .0072, skin: 'boiled', tint: 0xe37a20 })) })
  m.item('peas', 'cooked', () => m.at([.036, 0, .037], () => m.heap(90, { r: .031, size: .0039, floor: () => y + .002, tall: .8 }, (i, p) => m.at([p.x, p.y, p.z], () => m.ball(.0039, { seg: 9, warp: .03, skin: 'boiled', tint: shade(0x7ea53a, m.r.range(.88, 1.12)) })))))
  m.item('morels', 'cooked', () => { for (let i = 0; i < 5; i++) m.at([-.036 + i * .021, y + .016, .004 + (i & 1) * .01], { rz: 1.2, ry: i }, () => { m.tube([[0, 0, 0], [0, .012, 0]], .0042, { skin: 'mushroom', tint: 0xe2cfa6, seg: 10 }); m.at([0, .021, 0], () => m.ball([.0085, .0135, .0085], { skin: 'eyed', tint: 0x6d4a28, warp: .16, freq: 7, seg: 22 })) }) })
  m.item('crayfish', 'fish', () => { for (let i = 0; i < 4; i++) m.at([.052 - i * .012, y + .01, -.002 + i * .009], { ry: i * 1.1 }, () => m.tube([[-.012, .004, 0], [0, .008, .006], [.012, .004, 0], [.009, .003, -.008]], v => .0062 * (1 - .45 * v) * (1 + .09 * Math.sin(v * 34)), { skin: 'fillet', tint: (u, v) => blend(0xe4582a, 0xf6d3bc, .5 + .5 * Math.sin(v * 34)), seg: 12 })) })
  m.item('herbs', 'leaf', () => P.chopped(m, 60, { r: .075, y: y + .014 }))
}, { size: .15, hot: true })
dish('larks', 'Leipziger Lerchen', 'Leipzig larks', 'sweet', 1876, m => {
  const b = W.plate(m, .105, 'porcelain')
  spread(m, 4, .038, i => m.piece('lark', 'rusk', () => m.at([0, b.y, 0], () => {
    m.lathe([[0, 0], [.021, 0], [.0265, .02], [.0245, .0215], [.021, .0195]], { skin: 'pastry', tint: 0xc98d3e, seg: 72, hard: true })
    m.sheet({ nu: 40, nv: 8, skin: 'sponge', tint: 0xc07a30, heat: .8, f: (u, v) => { const a = u * TAU, r = .0235 * v; return [Math.cos(a) * r, .0195 + .0075 * (1 - v * v), Math.sin(a) * r] } })
    for (const e of [0, Math.PI / 2]) m.at([0, 0, 0], { ry: e + .4 }, () => m.tube([[-.0245, .0205, 0], [-.012, .0262, 0], [0, .0285 + e * .001, 0], [.012, .0262, 0], [.0245, .0205, 0]], .0026, { skin: 'pastry', tint: 0xd59a48, squash: .55, seg: 9 }))
  })))
}, { size: .11 })
dish('potatosoup', 'Sächsische Kartoffelsuppe', 'Saxon potato soup', 'soup', 1780, m => {
  const b = W.bowl(m, .09, .058, 'slip'), f = b.fill(.76)
  m.item('soup', 'soup', () => P.fill(m, f, { skin: 'porridge', tint: 0xe0b354, lumps: .0022 }))
  m.item('sausage', 'cured', () => { for (let i = 0; i < 8; i++) { const a = i * 2.4, d = .012 + i * .0055; m.at([Math.cos(a) * d, f.y - .001, Math.sin(a) * d], { rz: m.r.range(-.3, .3), rx: m.r.range(-.3, .3) }, () => m.puck({ r: .0105, h: .0065, seg: 20, top: { skin: 'sausage', tint: 0xd9906e }, side: { skin: 'sausage', tint: 0x9c4524 } })) } })
  m.item('roots', 'cooked', () => { for (let i = 0; i < 16; i++) m.at([m.r.range(-.05, .05), f.y - .003, m.r.range(-.05, .05)], { ry: i }, () => P.cube(m, .0072, { skin: 'boiled', tint: m.r.pick([0xe07a24, 0xf0dc98, 0xf0dc98]) })) })
  m.item('herbs', 'leaf', () => P.chopped(m, 60, { r: .058, y: f.y + .003, size: .0021 }))
}, { size: .095, hot: true, needs: ['potato'] })
dish('coffee', 'Kaffee im Zwiebelmuster', 'Coffee in Blue Onion china', 'drink', 1739, (m, { left }) => W.cup(m, .042, .06, 'onion', { liquid: 0x1f0f07, fill: left }), { size: .08, hot: true, needs: ['coffee'], clears: true })
// ---- Palatinate -------------------------------------------------------------
const saumagen = { skin: 'salami', heat: .1, tint: (u, v, p) => { const n = fleck(p, .009, 1), k = fleck(p, .0085, 5); return n > .3 ? 0xf0d98c : k > .34 ? 0xe08a34 : k < -.38 ? 0x7da04a : blend(0xc9806a, 0xdca28a, .5 + n) } }
dish('pfalzplate', 'Pfälzer Teller', 'Palatinate platter', 'main', 1800, m => {
  const b = W.plate(m, .16, 'plain'), y = b.y
  m.item('kraut', 'pickled', () => m.at([-.028, y, -.034], () => P.strands(m, 170, { r: .056, h: .034, len: .045, w: .0013, tint: 0xd9bf62 })))
  m.item('saumagen', 'meat', () => { for (let i = 0; i < 2; i++) m.at([-.055 + i * .044, y + .012 + i * .004, .026], { rx: .2, rz: i * -.12, ry: i }, () => P.slice(m, { wid: .078, h: .078, flat: 0, thick: .013, face: { ...saumagen, tint: (u, v, p) => blend(saumagen.tint(u, v, p), 0x8a4a1c, v > .6 ? .35 : .12) }, rim: { skin: 'skin', tint: 0xa9602c } })) })
  m.piece('dumpling', 'meat', () => m.at([.058, y, .025], () => P.dumpling(m, { r: .031, tint: 0x7a4a30, skin: 'mince', squash: .85 })))
  m.piece('sausage', 'meat', () => m.at([.022, y + .013, -.036], { ry: .5 }, () => P.sausage(m, { len: .135, r: .0145, tint: 0xa8602c, grill: .75, bow: .22 })))
  m.item('gravy', 'soup', () => m.at([.03, y, .04], () => P.pool(m, { r: .05, h: .0025, tint: 0x63300f })))
  m.item('herbs', 'leaf', () => m.at([0, 0, 0], () => P.chopped(m, 30, { r: .08, y: y + .025 })))
}, { size: .165, hot: true, needs: ['potato'] })
dish('dampfnudeln', 'Dampfnudeln mit Weinsoße', 'Steamed dumplings with wine sauce', 'main', 1700, m => {
  const b = W.pan(m, .135, 'iron', { h: .05 })
  m.item('crust', 'flatbread', () => m.at([0, b.y, 0], () => m.puck({ r: .107, h: .003, rough: .001, top: { skin: 'fried', tint: 0xb06a22 }, side: { skin: 'fried', tint: 0xa8621e } })))
  for (let i = 0; i < 6; i++) m.piece('dumpling', 'bread', () => { const a = i / 5 * TAU; m.at([i < 5 ? Math.cos(a) * .067 : 0, b.y + .001, i < 5 ? Math.sin(a) * .067 : 0], () => { const r = .039; m.at([0, r * .74, 0], () => m.ball([r, r * .95, r], { skin: 'boiled', warp: .06, foot: .22, seg: 34, tint: (u, v, p) => blend(0xeed9a6, 0xb06a20, 1 - P.smooth(-r * .72, -r * .36, p[1])) })) }) })
}, { size: .15, hot: true })
dish('winesauce', 'Weinsoße', 'Wine sauce', 'sauce', 1700, m => {
  const b = W.bowl(m, .058, .05, 'slip'), f = b.fill(.74)
  m.item('sauce', 'dairy', () => P.fill(m, f, { skin: 'cream', tint: 0xf2dc92, lumps: .0004 }))
}, { size: .065, hot: true })
dish('weckworscht', 'Weck, Worscht un Woi', 'Roll, sausage and wine', 'snack', 1800, m => {
  const b = W.board(m, .3, .19, 'wood', { handle: true })
  for (let i = 0; i < 2; i++) m.piece('roll', 'bread', () => m.at([-.09 + i * .02, b.y, -.035 + i * .075], { ry: .4 + i }, () => P.bun(m, { r: .038, h: .043 })))
  const ring = (tint, x, z, len, face, ry) => m.piece('sausage', 'cured', () => m.at([x, b.y, z], { ry }, () => { P.long(m, { len, wid: .046, h: .044, left: .74, end: .2, flat: .06, warp: .03, skin: 'sausage', tint, cut: { skin: 'salami', tint: face }, rim: shade(tint, .8) }); for (let i = 0; i < 3; i++) m.at([len * .3 + i * .012, .001, .003 * i], { rz: .16 }, () => m.puck({ r: .0215, h: .006, bevel: .15, seg: 28, top: { skin: 'salami', tint: face }, side: { skin: 'sausage', tint } })) }))
  ring(0x8d4a2c, .03, -.043, .15, 0xb98672, .1)
  ring(0x3d1512, .035, .036, .14, (u, v, p) => fleck(p, .0055, 2) > .12 ? 0xefdcc8 : 0x54191a, -.12)
  m.item('mustard', 'pickled', () => m.at([-.012, b.y, .0], () => P.mound(m, { r: .013, h: .007, skin: 'cream', tint: 0xb98a22 })))
}, { size: .17 })
dish('schorle', 'Rieslingschorle im Dubbeglas', 'Riesling spritzer in a dimpled glass', 'drink', 1900, m => { W.dubbe(m) }, { size: .05 })
dish('onionpie', 'Zwiebelkuchen', 'Onion tart', 'main', 1500, (m, { left }) => {
  const b = W.board(m, .29, .29, 'wood', { round: true }), k = Math.min(left, .86)
  const topTint = (u, v, p) => blend(0xe9bb55, 0x9a5716, clamp(.1 + noise(p[0] * 45, p[2] * 45, 1) * 1.5))
  m.item('tart', 'pie', () => m.at([0, b.y, 0], () => {
    const w = P.round(m, { r: .118, left: k, turn: .4, edge: .003, taper: .95, layers: [{ h: .0055, skin: 'pastry', tint: 0xd9a75c }, { h: .0215, skin: 'curd', tint: 0xf8d088 }], side: { skin: 'pastry', tint: 0xbd7a30 }, top: { skin: 'cream', tint: topTint }, wave: (x, z, v) => .0022 * noise(x * 60, z * 60, 3) - .003 * P.smooth(.8, .95, v) })
    m.tube(Array.from({ length: 40 }, (_, i) => { const a = mix(w.a0 + .03, w.a1 - .03, i / 39); return [Math.cos(a) * .115, .0265, Math.sin(a) * .115] }), v => .0056 + .0008 * Math.sin(v * 190), { skin: 'pastry', tint: 0xb8742c, seg: 10, steps: 2 })
    for (let i = 0; i < 46; i++) { const a = m.r.range(w.a0 + .15, w.a1 - .15), d = Math.sqrt(m.r()) * .1; m.at([Math.cos(a) * d, .0262, Math.sin(a) * d], { ry: m.r() * 6 }, () => m.tube([[-.013, 0, -.004], [0, .0018, .003], [.013, 0, -.003]], .0014, { skin: 'kraut', tint: m.r.pick([0xdfae52, 0xb87a2a, 0xf0d48a]), seg: 6, steps: 3, squash: .6 })) }
    m.item('bacon', 'cured', () => { for (let i = 0; i < 34; i++) { const a = m.r.range(w.a0 + .15, w.a1 - .15), d = Math.sqrt(m.r()) * .1; m.at([Math.cos(a) * d, .0255, Math.sin(a) * d], { ry: m.r() * 6 }, () => m.block([.009, .005, .006], { skin: 'roast', tint: m.r.pick([0x9c3f26, 0xb95a38, 0xd99a6a]), seg: 10, warp: .1 })) } })
  }))
}, { size: .155, hot: true })
dish('chestnuts', 'Keschde, geröstete Kastanien', 'Roast chestnuts', 'snack', -100, m => {
  const b = W.pan(m, .1, 'iron', { h: .03 })
  m.item('nuts', 'dried', () => m.heap(26, { r: .07, size: .0145, floor: () => b.y, tall: .6 }, (i, p) => m.at([p.x, p.y - .003, p.z], { ry: p.a, rx: m.r.range(-.5, .5) }, () => m.ball([.0165, .0115, .0145], { skin: 'berry', seg: 22, warp: .04, tint: (u, v, q) => Math.abs(q[2]) < .0012 && q[1] > 0 && Math.abs(q[0]) < .009 ? 0xefd08a : q[0] > .0125 ? 0xa98052 : 0x4e2210, shape: q => { if (q[0] < 0) q[2] *= 1 + q[0] * 22; return q } }))))
}, { size: .12, hot: true })
dish('grapes', 'Weintrauben', 'Wine grapes', 'sweet', -400, m => {
  const b = W.basket(m, .115, .05)
  m.item('white', 'berry', () => m.at([-.02, b.y + .012, -.024], { ry: .3 }, () => P.grapes(m, { n: 90, tint: 0xb3b450, r: .0092, len: .14 })))
  m.item('red', 'berry', () => m.at([.018, b.y + .016, .03], { ry: 2.7 }, () => P.grapes(m, { n: 90, len: .14 })))
}, { size: .12 })
// ---- Europe -----------------------------------------------------------------
dish('pizza', 'Pizza Margherita', 'Pizza Margherita', 'main', 1889, (m, { left }) => {
  const b = W.board(m, .31, .31, 'wood', { round: true, h: .012 }), s = m.r() * 90, R = .135, k = left
  const pc = { top: (x, z) => { const d = Math.hypot(x, z) / R; return .0055 + .0125 * Math.exp(-(((d - .92) / .052) ** 2)) * (1 + .45 * noise(x * 28 + s, z * 28, 0)) } }
  m.item('pizza', 'flatbread', () => m.at([0, b.y, 0], () => m.sheet({ nu: 130, nv: 50, skin: 'crust', heat: .8, wrap: k > .99, tint: (u, v, p) => { const n = noise(p[0] * 60 + s, p[2] * 60, 5); return v < .84 ? 0xb4291a : blend(0xd9a052, 0x24120a, clamp((n - .22) * 1.9)) }, f: (u, v) => { const a = u * TAU * Math.min(1, k), r = R * v * (1 + .025 * noise(Math.cos(a) * 2 + s, Math.sin(a) * 2, 0)), x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, v > .985 ? 0 : pc.top(x, z), z] } })))
  const on = (d, a) => d < R * .8 && a < TAU * k
  m.item('sauce', 'soup', () => m.at([0, b.y + .0012, 0], () => m.sheet({ nu: 100, nv: 30, wrap: k > .99, skin: 'sauce', tint: (u, v, p) => blend(0xa62a12, 0xc4552a, clamp(noise(p[0] * 70, p[2] * 70, s))), f: (u, v) => { const a = u * TAU * Math.min(1, k), r = R * .845 * v * (1 + .03 * noise(Math.cos(a) * 3 + s, Math.sin(a) * 3, 2)), x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, pc.top(x, z) + .0012 * noise(x * 90, z * 90, 2) - (v > .97 ? .001 : -.0004), z] } })))
  m.item('mozzarella', 'dairy', () => { for (let i = 0; i < 15; i++) { const a = i * 2.4 + .4, d = .018 + Math.sqrt(i / 15) * .085; if (on(d, a % TAU)) m.at([Math.cos(a) * d, b.y + .0062, Math.sin(a) * d], { ry: a }, () => P.pool(m, { r: m.r.range(.012, .018), h: .0036, skin: 'cheese', tint: 0xfaf0d8, lump: .24 })) } })
  m.item('basil', 'leaf', () => { for (let i = 0; i < 8; i++) { const a = i * 2.4 + 1.2, d = .02 + i * .0095; if (on(d, a % TAU)) m.at([Math.cos(a) * d, b.y + .0095, Math.sin(a) * d], { ry: a * 3, rz: .06 }, () => m.leaf({ skin: 'herb', tint: 0x2f6b22, len: .031, wid: .0105, curl: .35, fold: -.3 })) } })
}, { size: .16, hot: true, needs: ['tomato'] })
dish('baguette', 'Baguette und Weichkäse', 'Baguette and soft cheese', 'snack', 1920, m => {
  const b = W.board(m, .4, .19, 'wood')
  m.item('baguette', 'bread', () => m.at([-.02, b.y, -.048], { ry: .05 }, () => P.long(m, { len: .44, wid: .062, h: .05, left: .8, end: .2, tint: 0xb8762f, score: .009, scores: 6, slant: .9, cut: wheat, warp: .04 })))
  for (let i = 0; i < 3; i++) m.piece('slice', 'bread', () => layFlat(m, .115 + i * .02, b.y + i * .006, .012 + i * .02, i, () => P.slice(m, { wid: .06, h: .048, thick: .012, face: wheat, rim: { skin: 'crust', tint: 0xb06c28 } })))
  m.item('cheese', 'cheese', () => m.at([-.08, b.y, .038], () => P.round(m, { r: .045, left: .84, turn: -.2, edge: .008, layers: [{ h: .026, skin: 'cheese', tint: 0xf5e2a0 }], side: { skin: 'curd', tint: 0xf6f1e4 }, top: { skin: 'curd', tint: 0xf6f1e4 } })))
  m.item('grapes', 'berry', () => m.at([.03, b.y, .05], { ry: .3 }, () => P.grapes(m, { n: 34, len: .08, r: .0078 })))
}, { size: .23 })
dish('croissant', 'Croissants', 'Croissants', 'bread', 1839, m => {
  const b = W.plate(m, .125, 'porcelain')
  for (let i = 0; i < 3; i++) m.piece('croissant', 'flatbread', () => m.at([[-.034, .036, .002][i], b.y + (i === 2 ? .027 : 0), [0, .006, -.006][i]], { ry: [1.45, 1.7, .25][i] }, () => P.croissant(m, { r: .05 })))
}, { size: .13 })
dish('paella', 'Paella', 'Paella', 'main', 1840, m => {
  const b = W.pan(m, .16, 'iron', { h: .035 }), y = .017
  m.item('rice', 'cooked', () => { P.fill(m, { y: y - .002, r: .143 }, { skin: 'porridge', tint: 0xd9971f, lumps: .003 }); for (let i = 0; i < 620; i++) { const a = m.r() * TAU, d = Math.sqrt(m.r()) * .136; m.at([Math.cos(a) * d, y + .0006, Math.sin(a) * d], { ry: m.r() * 6, rz: m.r.range(-.5, .5) }, () => m.ball([.0036, .0014, .0015], { skin: 'boiled', tint: m.r.pick([0xeab63a, 0xdf9f22, 0xf0c65a]), seg: 6, warp: 0 })) } })
  m.item('mussels', 'fish', () => spread(m, 8, .105, i => m.at([0, y + .003, 0], { rz: .35, ry: .5 }, () => { for (const e of [-1, 1]) m.at([0, .003, 0], { rx: e * .55 }, () => m.sheet({ nu: 26, nv: 8, skin: 'berry', tint: (u, v) => 0x1c2030, f: (u, v) => { const a = u * TAU, c = Math.cos(a); return [c * .021 * v, .009 * (1 - v * v), Math.sin(a) * .0115 * v * (1 - .35 * c)] } })); m.at([.001, .006, 0], () => m.ball([.0125, .0055, .0065], { skin: 'fillet', tint: 0xe58a2c, warp: .2, seg: 16 })) })))
  m.item('shrimp', 'fish', () => spread(m, 6, .055, i => m.at([0, y + .005, 0], { ry: i }, () => m.tube([[-.018, .004, .004], [-.008, .009, -.009], [.01, .009, -.008], [.018, .004, .006], [.008, .003, .013]], v => .0082 * (1 - .55 * v) * (1 + .08 * Math.sin(v * 40)), { skin: 'fillet', tint: (u, v) => blend(0xd9481c, 0xf5b691, .5 + .5 * Math.sin(v * 40)), seg: 14 }))))
  m.item('peppers', 'cooked', () => { for (let i = 0; i < 11; i++) { const a = i * 2.4, d = .02 + i * .01; m.at([Math.cos(a) * d, y + .002, Math.sin(a) * d], { ry: a * 2 }, () => m.tube([[-.018, 0, 0], [0, .003, .004], [.018, 0, -.002]], .0033, { skin: 'berry', tint: 0xba1e12, squash: .5, seg: 8 })) } })
  m.item('peas', 'cooked', () => { for (let i = 0; i < 44; i++) { const a = m.r() * TAU, d = Math.sqrt(m.r()) * .13; m.at([Math.cos(a) * d, y + .0018, Math.sin(a) * d], () => m.ball(.0036, { skin: 'boiled', tint: 0x7a9e35, seg: 8 })) } })
  for (let i = 0; i < 3; i++) m.piece('lemon', 'fruit', () => m.at([Math.cos(i * 2.1 + 1) * .118, y + .002, Math.sin(i * 2.1 + 1) * .118], { ry: i * 2 }, () => P.wedge(m, { r: .024, part: .2, edge: .001, layers: [{ h: .014, skin: 'pulp', tint: 0xf4d94a }], side: { skin: 'citrus', tint: 0xeebf1d }, top: { skin: 'pulp', tint: 0xf4d94a } })))
}, { size: .18, hot: true, needs: ['tomato', 'paprika'] })
dish('smorrebrod', 'Smørrebrød', 'Smørrebrød', 'snack', 1883, m => {
  const b = W.board(m, .32, .15, 'slate', { h: .008 })
  for (let i = 0; i < 3; i++) m.at([-.1 + i * .1, b.y, 0], { ry: .08 * (i - 1) }, () => {
    m.piece('bread', 'bread', () => m.at([0, 0, 0], () => m.block([.084, .01, .1], { ...rye, tint: 0x5e3d22, round: .07, warp: .01 })))
    m.item('butter', 'dairy', () => m.at([0, .0095, 0], () => m.block([.08, .002, .096], { skin: 'cream', tint: 0xf5e3a2, round: .1 })))
    if (i === 0) { m.item('salmon', 'fish', () => { for (let k = 0; k < 4; k++) m.at([m.r.range(-.006, .006), .011 + k * .002, -.032 + k * .021], { ry: m.r.range(-.3, .3), rx: .12 }, () => m.leaf({ skin: 'fillet', tint: (u, v) => blend(0xec6c36, 0xf8c6a2, Math.sin(v * 44 + Math.abs(u - .5) * 9) > .72 ? .7 : 0), len: .07, wid: .02, tip: .1, curl: .12, ruffle: .0035, waves: 2, nu: 12, nv: 26 })) }); m.item('herbs', 'leaf', () => m.at([0, .021, 0], () => P.sprig(m, { s: 1.2, tint: 0x5c8a3c }))) }
    if (i === 1) { for (let k = 0; k < 4; k++) m.piece('egg', 'egg', () => m.at([0, .012 + k * .001, -.033 + k * .022], { rx: .14 }, () => m.puck({ outline: t => [Math.cos(t * TAU) * .024, Math.sin(t * TAU) * .018], h: .0045, inner: 10, seg: 28, top: { skin: 'white', tint: (u, v) => v < .58 ? 0xf2b431 : 0xfaf6ec }, side: { skin: 'white', tint: 0xfaf6ec } }))); m.item('shrimp', 'fish', () => { for (let k = 0; k < 9; k++) m.at([m.r.range(-.02, .02), .018, m.r.range(-.035, .035)], { ry: m.r() * 6 }, () => m.tube([[-.006, .002, 0], [0, .003, .005], [.006, .002, 0]], v => .0026 * (1 - .4 * v), { skin: 'fillet', tint: 0xf2a183, seg: 8, steps: 4 })) }) }
    if (i === 2) { m.item('beef', 'meat', () => { for (let k = 0; k < 3; k++) m.at([m.r.range(-.006, .006), .011 + k * .003, -.026 + k * .025], { ry: k * .4 }, () => m.leaf({ skin: 'meat', tint: (u, v) => Math.abs(u - .5) > .42 ? 0x5a2a18 : 0xb8544a, len: .066, wid: .022, tip: .1, ruffle: .004, waves: 2, curl: .1, nu: 12, nv: 20 })) }); m.item('onion', 'cooked', () => m.at([0, .017, 0], () => P.strands(m, 26, { r: .025, h: .009, len: .024, w: .0011, skin: 'fried', tint: 0xb06a22 }))) }
  })
}, { size: .18 })
dish('pierogi', 'Piroggen mit Zwiebeln', 'Pierogi with onions', 'main', 1200, m => {
  const b = W.plate(m, .125, 'slip')
  for (let i = 0; i < 8; i++) m.piece('pierogi', 'cooked', () => { const a = i / 7 * TAU, top = i === 7; m.at([top ? 0 : Math.cos(a) * .046, b.y + (top ? .012 : 0), top ? 0 : Math.sin(a) * .046], { ry: -a + 1.5, rz: top ? .1 : .16 }, () => m.sheet({ nu: 44, nv: 16, skin: 'boiled', tint: (u, v, p) => blend(0xf0e2b8, 0xb87428, clamp(noise(p[0] * 60 + i, p[2] * 60, 1) * 1.5)), f: (u, v) => { const A = u * Math.PI, half = v * 2 - 1, r = .032 * Math.sqrt(1 - Math.abs(half) ** 3) + .0001; const x = Math.cos(A) * r, z = Math.sin(A) * r * .92 * (1 + .03 * Math.sin(A * 26) * (1 - Math.abs(half))); return [x, .0095 + half * .0095 * (1 - (z / .034) ** 2 * .72), z - .012] }, wrap: false })) })
  m.item('onion', 'cooked', () => m.at([0, b.y + .024, 0], () => P.strands(m, 34, { r: .03, h: .006, len: .032, w: .0013, skin: 'kraut', tint: 0xa8641e })))
}, { size: .13, hot: true })
// ---- Modern -----------------------------------------------------------------
dish('currywurst', 'Currywurst mit Pommes', 'Currywurst with fries', 'main', 1949, m => {
  const t = { skin: 'paper', tint: 0xf0ede4 }
  m.item('ware', 'ware', () => { const O = (k, a) => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** .42 * .1 * k, Math.sign(s) * Math.abs(s) ** .42 * .06 * k] }; m.sheet({ nu: 80, nv: 14, ...t, f: (u, v) => { const k = v < .5 ? v * 1.6 : .8 + (v - .5) * .4, h = v < .5 ? 0 : (v - .5) * 2; const [x, z] = O(k, u * TAU); return [x, .0012 + .026 * h + (v > .96 ? .0014 : 0) + .0009 * h * Math.sin(u * 210), z] } }) })
  m.item('fries', 'cooked', () => m.at([-.04, 0, 0], () => m.heap(40, { r: .026, size: .0068, floor: () => .005, tall: .5 }, (i, p) => m.at([p.x, p.y, p.z], { ry: p.a, rz: m.r.range(-.1, .22) }, () => P.fry(m, { len: m.r.range(.038, .054), y: 0, tint: m.r.pick([0xe9a83a, 0xdd952a, 0xefb650]) })))))
  m.item('sausage', 'meat', () => { for (let i = 0; i < 8; i++) m.at([.014 + (i % 4) * .019, .0125 + (i > 3 ? .001 : 0), (i > 3 ? .017 : -.017)], { rz: Math.PI / 2 - .55, ry: m.r.range(-.3, .3) }, () => m.puck({ r: .0135, h: .0145, bevel: .1, seg: 24, top: { skin: 'sausage', tint: 0xdba07e }, side: { skin: 'sausage', tint: 0x9a4a20 } })) })
  m.item('sauce', 'soup', () => { const s = m.r() * 90; m.at([.042, .021, 0], () => m.sheet({ nu: 56, nv: 20, skin: 'sauce', tint: 0xa3240c, f: (u, v) => { const a = u * TAU, k = v * (1 + .2 * noise(Math.cos(a) * 2 + s, Math.sin(a) * 2, 1)), x = Math.cos(a) * .038 * k, z = Math.sin(a) * .031 * k; return [x, .0085 * (1 - v ** 4) - .008 * v ** 5 + .0035 * noise(x * 80 + s, z * 80, 3), z] } })) })
  m.item('spice', 'dried', () => { for (let i = 0; i < 90; i++) { const a = m.r() * TAU, d = Math.sqrt(m.r()); m.at([.042 + Math.cos(a) * d * .03, .0302 - d * d * .003, Math.sin(a) * d * .023], () => m.ball(.0008, { seg: 5, warp: 0, skin: 'seed', tint: 0xd98a12 })) } })
}, { size: .115, hot: true, needs: ['tomato', 'potato'] })
dish('doener', 'Döner Kebab', 'Doner kebab', 'main', 1972, m => {
  const b = W.board(m, .24, .16, 'slate', { h: .008 })
  m.at([0, b.y, .012], () => {
    const half = (rx, y, inner) => m.piece('bread', 'flatbread', () => m.at([0, y, -.045], { rx }, () => m.puck({ outline: t => { const a = t * TAU; return [Math.cos(a) * .088, .045 + Math.sin(a) * .05] }, h: .014, bevel: .45, rough: .0025, inner: 14, seg: 60, top: { skin: inner ? 'crumb' : 'crust', tint: inner ? 0xeed9a8 : (u, v, p) => blend(0xd29a4c, 0x7a3e14, clamp(noise(p[0] * 45, p[2] * 45, 4) * 1.6)) }, side: { skin: 'crust', tint: 0xcf9a50 } })))
    half(0, 0, true); half(-.86, .016, false)
    m.item('salad', 'leaf', () => { for (let i = 0; i < 9; i++) m.at([-.066 + i * .0165, .015, .028 + m.r() * .008], { ry: -1.5 + m.r.range(-.5, .5), rz: .15 }, () => m.leaf({ len: .044, wid: .017, ruffle: .005, waves: 3, curl: .5, tint: m.r.pick([0x86ad3c, 0xb4c868]), nu: 10, nv: 14 })) })
    m.item('cabbage', 'leaf', () => m.at([0, .014, .012], () => { for (let i = 0; i < 40; i++) m.at([m.r.range(-.07, .07), m.r.range(.004, .018), m.r.range(.012, .044)], { ry: m.r() * 6 }, () => m.tube([[-.013, 0, 0], [0, .004, .004], [.013, 0, 0]], .0012, { skin: 'kraut', tint: 0x7a2a5e, seg: 6, steps: 3 })) }))
    m.item('meat', 'meat', () => { for (let i = 0; i < 30; i++) m.at([m.r.range(-.068, .068), .02 + m.r() * .021, m.r.range(-.012, .042)], { ry: m.r() * 6, rz: m.r.range(-.4, .4), rx: m.r.range(-.5, .5) }, () => m.leaf({ skin: 'roast', tint: m.r.pick([0x9a5a30, 0x84451f, 0xb0744a]), len: .036, wid: .009, tip: .1, ruffle: .003, waves: 2, curl: .5, nu: 6, nv: 10 })) })
    for (let i = 0; i < 4; i++) m.piece('tomato', 'fruit', () => m.at([-.05 + i * .033, .03, .038], { rx: .9, ry: i }, () => m.puck({ r: .0155, h: .004, seg: 26, inner: 8, top: { skin: 'pulp', tint: (u, v) => v > .8 ? 0xc22a16 : Math.sin(u * 32) > .2 && v > .3 ? 0xe88a4a : 0xd6452a }, side: { skin: 'berry', tint: 0xb81f10 } })))
    m.item('sauce', 'dairy', () => m.at([0, .042, .026], () => P.drizzle(m, { r: .055, y: 0, n: 5, w: .0026, skin: 'cream', tint: 0xf8f4e6 })))
  })
}, { size: .13, hot: true, needs: ['tomato'] })
dish('burger', 'Hamburger', 'Hamburger', 'main', 1971, m => {
  const b = W.board(m, .17, .17, 'wood', { round: true })
  let y = b.y
  const B = .052
  m.item('bun', 'bread', () => m.at([0, y, 0], () => m.puck({ r: B, h: .014, bevel: .4, top: { skin: 'crumb', tint: 0xe9c98c }, side: { skin: 'crust', tint: 0xc07a30 } }))); y += .0135
  m.item('salad', 'leaf', () => m.at([0, y, 0], () => spread(m, 9, .02, i => m.leaf({ len: .043, wid: .023, ruffle: .004, waves: 3, curl: -.12, tint: 0x84b03c, nu: 14, nv: 16 })))); y += .004
  m.item('patty', 'meat', () => m.at([0, y, 0], () => m.puck({ r: .054, h: .0155, bevel: .45, rough: .003, inner: 14, seg: 60, top: { skin: 'mince', tint: 0x5e2f18 }, side: { skin: 'mince', tint: 0x54290f } }))); y += .0155
  m.item('cheese', 'cheese', () => m.at([0, y, 0], { ry: .5 }, () => m.sheet({ nu: 48, nv: 18, skin: 'cheese', tint: 0xf2a21c, f: (u, v) => { const a = u * TAU, c = Math.cos(a), s = Math.sin(a), k = .054 / Math.max(Math.abs(c), Math.abs(s)) * v, d = k; return [c * Math.min(k, .0555 + (k - .0555) * .25), .0022 - Math.max(0, d - .05) * .75, s * Math.min(k, .0555 + (k - .0555) * .25)] } }))); y += .0024
  for (let i = 0; i < 3; i++) m.piece('tomato', 'fruit', () => m.at([Math.cos(i * 2.1) * .023, y + i * .0006, Math.sin(i * 2.1) * .023], () => m.puck({ r: .0265, h: .0055, seg: 30, inner: 8, top: { skin: 'pulp', tint: 0xd6452a }, side: { skin: 'berry', tint: 0xb81f10 } }))); y += .0062
  m.item('onion', 'cooked', () => { for (let i = 0; i < 3; i++) m.at([Math.cos(i * 2.1 + 1) * .017, y, Math.sin(i * 2.1 + 1) * .017], () => m.tube(Array.from({ length: 14 }, (_, j) => [Math.cos(j / 14 * TAU) * .024, .0015, Math.sin(j / 14 * TAU) * .024]), .0021, { closed: true, skin: 'kraut', tint: 0xe6cfe0, seg: 8, steps: 3 })) }); y += .0035
  m.item('bun', 'bread', () => m.at([0, y - .002, 0], () => { m.lathe([[0, 0], [B * .96, 0], [B * 1.03, .007], [B * .96, .02], [B * .66, .034], [0, .0405]], { skin: 'crust', tint: (u, v) => v < .3 ? 0xe2b26a : 0xb8661f, seg: 56, wobble: .02, heat: .8 }); for (let i = 0; i < 90; i++) { const a = m.r() * TAU, q = Math.sqrt(m.r()) * .8, yy = .0403 * (1 - q ** 2.7) + .0008; m.at([Math.cos(a) * q * B, yy, Math.sin(a) * q * B], { ry: m.r() * 6, rz: q * -.3 }, () => m.ball([.0019, .0007, .0011], { skin: 'seed', tint: 0xf5e6bd, seg: 7, warp: 0 })) } }))
}, { size: .09, hot: true, needs: ['tomato'] })
dish('schnitzel', 'Schnitzel mit Pommes', 'Schnitzel with fries', 'main', 1831, m => {
  const b = W.plate(m, .15, 'plain')
  m.piece('schnitzel', 'meat', () => m.at([-.018, b.y + .004, -.022], { ry: .3, rx: .06 }, () => P.patty(m, { r: .053, h: .0095, oval: 1.5, lump: .32, tint: 0xcf8d30 })))
  m.item('fries', 'cooked', () => m.at([.03, 0, .05], () => m.heap(34, { r: .036, size: .0068, floor: () => b.y, tall: .5 }, (i, p) => m.at([p.x, p.y - .002, p.z], { ry: p.a, rz: m.r.range(-.3, .3) }, () => P.fry(m, { len: m.r.range(.045, .066), y: 0, tint: m.r.pick([0xe9a83a, 0xdd952a, 0xefb650]) })))))
  m.piece('lemon', 'fruit', () => m.at([-.022, b.y + .016, -.018], { rx: .05 }, () => P.citrusSlice(m, { r: .022, h: .0055 })))
  m.item('herbs', 'leaf', () => { m.at([-.05, b.y + .002, .045], () => P.lettuce(m, 4, { r: .032 })); m.at([-.02, b.y + .022, -.018], () => P.sprig(m)) })
}, { size: .155, hot: true, needs: ['potato'] })
dish('pretzels', 'Laugenbrezeln', 'Pretzels', 'bread', 1477, m => {
  const b = W.basket(m, .125, .045)
  for (let i = 0; i < 5; i++) m.piece('pretzel', 'flatbread', () => m.at([[-.035, .038, 0, -.022, .026][i], b.y + [.002, .004, .026, .046, .05][i], [.018, .014, -.03, .02, -.004][i]], { ry: i * 1.3, rz: [.12, -.1, .16, .1, -.18][i] }, () => P.pretzel(m, { r: .058 })))
}, { size: .13 })
dish('friedegg', 'Spiegelei mit Speck', 'Fried eggs and bacon', 'main', -500, m => {
  const b = W.pan(m, .115, 'iron')
  for (let i = 0; i < 2; i++) m.piece('egg', 'egg', () => m.at([-.034 + i * .062, b.y, -.012 + i * .024], () => P.friedEgg(m, { r: .037 })))
  m.item('bacon', 'cured', () => { for (let i = 0; i < 3; i++) m.at([-.05 + i * .006, b.y + .004, .036 + i * .013], { ry: .1 + i * .05 }, () => m.leaf({ skin: 'roast', tint: (u, v) => Math.sin(u * 13 + Math.sin(v * 9)) > .15 ? 0xe0b083 : 0x8e2f1c, len: .098, wid: .0125, tip: 0, ruffle: .0028, waves: 3.5, curl: 0, nu: 14, nv: 36 })) })
  m.item('herbs', 'leaf', () => P.chopped(m, 26, { r: .06, y: b.y + .004, size: .0022 }))
}, { size: .14, hot: true })
// ---- Sweet things -----------------------------------------------------------
dish('blackforest', 'Schwarzwälder Kirschtorte', 'Black Forest gateau', 'sweet', 1915, (m, { left }) => {
  const b = W.plate(m, .155, 'porcelain'), k = Math.min(left, .84), r = .112
  const cocoa = { skin: 'sponge', tint: 0x4a2413 }, cream = { skin: 'cream', tint: 0xfdf8ec }, cherry = { skin: 'jelly', tint: (u, v) => Math.sin(u * 44) > -.1 ? 0x5c0714 : 0x8c1222 }
  m.item('cake', 'cake', () => m.at([0, b.y, 0], () => {
    const w = P.round(m, { r, left: k, turn: .55, edge: .003, layers: [{ h: .015, ...cocoa }, { h: .01, ...cherry }, { h: .009, ...cream }, { h: .014, ...cocoa }, { h: .012, ...cream }, { h: .013, ...cocoa }, { h: .007, ...cream }], side: cream, top: cream })
    m.item('choco', 'sweet', () => { for (let i = 0; i < 640; i++) { const side = i < 380, a = m.r.range(w.a0 + .04, w.a1 - .04), d = side ? r + .0006 : Math.sqrt(m.r()) * .06, y = side ? .03 * m.r() ** 1.3 + .002 : w.y + m.r() * .004; m.at([Math.cos(a) * d, y, Math.sin(a) * d], { ry: m.r() * 6, rz: m.r.range(-.6, .6) }, () => m.leaf({ skin: 'choco', tint: 0x3b1a0d, len: m.r.range(.007, .015), wid: .0026, curl: m.r.range(.5, 2.2), nu: 2, nv: 5 })) } })
    const n = Math.round(12 * k)
    for (let i = 0; i < n; i++) { const a = mix(w.a0, w.a1, (i + .5) / n); m.at([Math.cos(a) * r * .8, w.y - .0004, Math.sin(a) * r * .8], () => { m.item('cream', 'dairy', () => P.rosette(m, { r: .0145, h: .015 })); m.item('cherry', 'berry', () => m.at([0, .011, 0], () => { P.orb(m, .0078, { tint: 0x7a0a18 }); m.tube([[0, .014, 0], [.003, .026, .001], [.009, .035, .002]], .0007, { skin: 'root', tint: 0x5c4a1c, seg: 5, steps: 3 }) })) }) }
  }))
}, { size: .16 })
dish('berliner', 'Berliner, Fastnachtsküchle', 'Berliner doughnuts', 'sweet', 1532, m => {
  const b = W.plate(m, .125, 'pastel')
  const spots = [[-.038, 0, -.022], [.038, 0, -.022], [0, 0, .042], [0, .034, 0]]
  spots.forEach(([x, y, z], i) => m.piece('berliner', 'cake', () => m.at([x, b.y + y, z], { ry: i }, () => m.at([0, .0205, 0], () => m.ball([.0375, .021, .0375], { skin: 'fried', warp: .03, pow: 2.5, foot: .06, seg: 40, tint: (u, v, p) => blend(0x9c5419, 0xf0d29a, Math.exp(-((p[1] / .0045) ** 2)) * .9) })))))
  m.item('jam', 'sweet', () => m.at([0, b.y + .052, .037], () => m.ball([.006, .004, .003], { skin: 'jelly', tint: 0x9a0f22, seg: 14 })))
}, { size: .13, dust: { berliner: .6 } })
dish('rotegruetze', 'Rote Grütze mit Vanillesoße', 'Red berry compote with custard', 'sweet', 1800, m => {
  const b = W.bowl(m, .078, .05, 'porcelain'), f = b.fill(.62)
  m.item('compote', 'sweet', () => P.fill(m, f, { skin: 'jelly', tint: 0x7a0a1c, lumps: .001 }))
  m.item('berries', 'berry', () => { for (const [k, n, s] of [['rasp', 9, .0085], ['currant', 26, .0048], ['cherry', 7, .0085], ['black', 5, .0085]]) m.at([0, f.y - .005, 0], () => P.berries(m, n, { r: .05, size: s, kind: k, tall: .1 })) })
  m.item('custard', 'dairy', () => m.at([.008, f.y + .0045, .006], () => P.pool(m, { r: .027, h: .0055, skin: 'cream', tint: 0xf6dc84, lump: .55 })))
}, { size: .085 })
dish('waffles', 'Waffeln mit Kirschen', 'Waffles with cherries', 'sweet', 1500, m => {
  const b = W.plate(m, .125, 'pastel')
  for (let i = 0; i < 2; i++) m.piece('waffle', 'cake', () => m.at([i * .012, b.y + .004 + i * .0135, i * -.008], { ry: i * .7, rz: i * .05 }, () => P.waffle(m, {})))
  m.item('cherries', 'berry', () => m.at([-.012, b.y + .029, .008], () => { P.pool(m, { r: .027, h: .004, skin: 'jelly', tint: 0x7a0a1a }); P.berries(m, 11, { r: .022, size: .0078, kind: 'cherry', tall: .5 }) }))
  m.item('cream', 'dairy', () => m.at([.03, b.y + .029, -.02], () => P.rosette(m, { r: .02, h: .023 })))
}, { size: .13, hot: true, dust: { waffle: .5 } })
dish('spaghettiice', 'Spaghettieis', 'Spaghetti ice cream', 'sweet', 1969, m => {
  const b = W.plate(m, .11, 'porcelain')
  m.item('ice', 'dairy', () => m.at([0, b.y, 0], () => P.strands(m, 85, { r: .05, h: .034, len: .1, w: .0025, squash: 1, skin: 'cream', tint: 0xf8e6b0, loops: 5 })))
  m.item('sauce', 'sweet', () => m.at([0, b.y + .037, 0], () => { const s = m.r() * 9; m.sheet({ nu: 50, nv: 18, skin: 'jelly', tint: 0xb80f1e, f: (u, v) => { const a = u * TAU, k = v * (1 + .42 * noise(Math.cos(a) * 2.6 + s, Math.sin(a) * 2.6, 1)), r = .033 * k; return [Math.cos(a) * r, .008 * (1 - v ** 2) - .011 * v ** 4, Math.sin(a) * r] } }) }))
  m.item('choco', 'sweet', () => { for (let i = 0; i < 46; i++) { const a = m.r() * TAU, d = Math.sqrt(m.r()) * .023; m.at([Math.cos(a) * d, b.y + .046 - d * .25, Math.sin(a) * d], { ry: m.r() * 6 }, () => m.leaf({ skin: 'cream', tint: 0xfbf3dc, len: .007, wid: .0014, curl: 1, nu: 2, nv: 4 })) } })
}, { size: .115 })
dish('strudel', 'Apfelstrudel', 'Apple strudel', 'sweet', 1696, m => {
  const b = W.plate(m, .13, 'porcelain'), face = { skin: 'pulp', tint: (u, v, p) => { const n = fleck(p, .0085, 6); return v < .1 ? 0xc08438 : n > .34 ? 0x3e1c12 : n < -.3 ? 0xa9713a : 0xecc877 } }
  for (let i = 0; i < 2; i++) m.piece('strudel', 'cake', () => m.at([-.004, b.y, -.024 + i * .05], { ry: .25 + i * .15 }, () => { P.long(m, { len: .1, wid: .062, h: .041, left: .93, end: .08, skin: 'flaky', tint: 0xc27f30, cut: face, rim: 0x9c5c1c, seg: 40 }) }))
  m.item('custard', 'dairy', () => m.at([.045, b.y, .012], () => P.pool(m, { r: .04, h: .0028, skin: 'cream', tint: 0xf5dc88 })))
}, { size: .135, hot: true, dust: { strudel: .55 } })
// ---- Drinks -----------------------------------------------------------------
dish('mead', 'Met', 'Mead', 'drink', -1500, m => W.beaker(m, { look: 'coarse', liquid: 0xc98a1c, r: .038 }), { size: .042 })
dish('mulsum', 'Mulsum', 'Mulsum', 'drink', -200, m => W.beaker(m, { look: 'sigillata', liquid: 0x5a160e }), { size: .04 })
dish('winecup', 'Wein im Goldpokal', 'Wine in a gilt goblet', 'drink', 900, m => W.goblet(m), { size: .045 })
dish('winejug', 'Weinkrug', 'Wine jug', 'drink', -500, m => W.jug(m, .058, .19, 'clay'), { size: .08 })
dish('beer', 'Bier im Steinkrug', 'Beer in a stoneware mug', 'drink', 1400, m => W.mug(m), { size: .07 })
dish('waterjug', 'Wasserkrug', 'Water jug', 'drink', -3000, m => W.jug(m, .052, .16, 'coarse'), { size: .075 })
dish('riesling', 'Riesling im Römer', 'Riesling in a Römer glass', 'drink', 1650, (m, { left }) => W.wineglass(m, { look: 'roemer', fill: left }), { size: .042, clears: true })
dish('redwine', 'Rotwein', 'Red wine', 'drink', 1700, (m, { left }) => W.wineglass(m, { liquid: 0x5e0b1c, fill: left }), { size: .04, clears: true })

for (const kitchen of [antiquity, orient, africa, asia, americas, edge, larder, bakery, liner]) kitchen(D)
for (const d of Object.values(D)) Object.freeze(d)
export const dishes = Object.freeze(D)
