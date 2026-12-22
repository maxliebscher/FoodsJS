import { BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardNodeMaterial, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace, UnsignedByteType, Vector2 } from 'three/webgpu'
import { abs, attribute, cross, dFdx, dFdy, dot, clamp as tclamp, mix as tmix, normalView, normalize, positionView, positionWorld, sign, texture, uniform, varying, vec2 } from 'three/tsl'
import { TAU, clamp, mix, noise, shade, smooth, stream } from '../src/math.js'
import { blob, canvas, css, detail, disc, mottle, path } from './brush.js'

const mod = (x, n) => ((x % n) + n) % n
/** Height above the ground colour, roughness, metal. */
const relief = (h, rough, metal = 0) => css([h, rough, metal])

// ---- Material ----------------------------------------------------------------
/** One lit material for every table top. Tables only swap its textures and numbers. */
export function topMaterial() {
  const blank = new DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, RGBAFormat, UnsignedByteType); blank.needsUpdate = true
  const u = { span: uniform(new Vector2(1, 1)), tile: uniform(20), bump: uniform(.5), grit: uniform(.6), gloss: uniform(.2), lift: uniform(.001), texel: uniform(.001), seat: uniform(new Vector2(1, 0)) }
  const m = varying(attribute('metres', 'vec2')), tone = varying(attribute('tone', 'vec4')), at = vec2(m.x.div(u.span.x).add(.5), m.y.div(u.span.y).negate().add(.5))
  const map = texture(blank, at), aux = texture(blank, at), fine = texture(blank, m.mul(u.tile)), seat = texture(blank, vec2(positionWorld.x.div(u.seat.x).add(.5), positionWorld.z.sub(u.seat.y).div(u.seat.x).add(.5)))
  const e = vec2(u.texel.div(u.span.x), u.texel.div(u.span.y)), hx = aux.sample(at.add(vec2(e.x, 0))).x.sub(aux.sample(at.sub(vec2(e.x, 0))).x), hy = aux.sample(at.sub(vec2(0, e.y))).x.sub(aux.sample(at.add(vec2(0, e.y))).x)
  const plain = tone.w, body = plain.oneMinus()
  const slope = vec2(hx, hy).mul(u.lift).div(u.texel.mul(2)).mul(body).add(fine.xy.sub(.5).mul(u.bump))
  const sx = dFdx(positionView), sy = dFdy(positionView), r1 = cross(sy, normalView), r2 = cross(normalView, sx), det = dot(sx, r1)
  const g = r1.mul(dot(slope, dFdx(m))).add(r2.mul(dot(slope, dFdy(m)))).mul(sign(det))
  const material = new MeshStandardNodeMaterial({ side: 2 })
  material.name = 'demo.top'
  material.normalNode = normalize(normalView.mul(abs(det)).sub(g))
  // Dishes darken what they stand on: tight at the foot, wide around them.
  const under = seat.x.mul(.62).oneMinus().mul(seat.y.mul(.38).oneMinus())
  material.colorNode = tmix(map.rgb, tone.rgb, plain).mul(fine.z.sub(.5).mul(u.grit).add(1)).mul(tmix(tone.x, 1, plain)).mul(under)
  material.roughnessNode = tclamp(tmix(aux.y, .7, plain).add(fine.w.sub(.5).mul(u.gloss)), .04, 1)
  material.metalnessNode = aux.z.mul(body)
  material.aoNode = under
  return {
    material,
    set(top, shadeMap, size, cz) { map.value = top.map; aux.value = top.aux; fine.value = top.fine; seat.value = shadeMap; u.span.value.set(...top.span); u.seat.value.set(size, cz); u.texel.value = top.span[0] / top.aux.image.width; for (const k of ['tile', 'bump', 'grit', 'gloss', 'lift']) u[k].value = top.o[k] },
    clear() { map.value = aux.value = fine.value = seat.value = blank }
  }
}

// ---- Shapes ------------------------------------------------------------------
class Shell {
  constructor() { this.p = []; this.m = []; this.t = []; this.i = [] }
  /** f(u, v) returns position, metres on the painted sheet and tone. tone[3] = 1 ignores the paint. */
  sheet(nu, nv, f, wrap = false) {
    const first = this.p.length / 3
    for (let y = 0; y <= nv; y++) for (let x = 0; x <= nu; x++) { const [p, m, t] = f(wrap && x === nu ? 0 : x / nu, y / nv); this.p.push(...p); this.m.push(...m); this.t.push(...(typeof t === 'number' ? [t, t, t, 0] : t)) }
    for (let y = 0; y < nv; y++) for (let x = 0; x < nu; x++) { const a = first + y * (nu + 1) + x, b = a + nu + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b) }
    return this
  }
  box(x, y, z, w, h, d, tone) { const q = [...tone, 1]; for (const [a, b, o] of [[[w, 0, 0], [0, h, 0], [0, 0, d]], [[-w, 0, 0], [0, h, 0], [0, 0, -d]], [[0, 0, -d], [0, h, 0], [w, 0, 0]], [[0, 0, d], [0, h, 0], [-w, 0, 0]]]) this.sheet(1, 1, (u, v) => [[0, 1, 2].map(k => [x, y, z][k] + (o[k] + a[k] * (u * 2 - 1) + b[k] * (v * 2 - 1)) / 2), [u * (Math.abs(a[0]) + Math.abs(a[2])), v * h], q]) }
  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('metres', new BufferAttribute(new Float32Array(this.m), 2)); g.setAttribute('tone', new BufferAttribute(new Float32Array(this.t), 4))
    g.setIndex(this.i); g.computeVertexNormals()
    return g
  }
}
/** Rounded rectangle: point and outward direction for t in 0..1, evenly spaced along the rim. */
function rim(W, D, R) {
  const a = W / 2 - R, b = D / 2 - R, q = R * Math.PI / 2, L = 4 * (a + b) + 4 * q
  return t => {
    let s = mod(t, 1) * L
    for (const [x, z, dx, dz, len] of [[a, b + R, -1, 0, 2 * a], [-a - R, b, 0, -1, 2 * b], [-a, -b - R, 1, 0, 2 * a], [a + R, -b, 0, 1, 2 * b]]) {
      if (s <= len) return [x + dx * s, z + dz * s, -dz * 0 + (dx ? 0 : Math.sign(x)), dx ? Math.sign(z) : 0, s, len]
      s -= len
      if (s <= q) { const k = s / R, n0 = dx ? [0, Math.sign(z)] : [Math.sign(x), 0], n1 = [dx, dz], c = Math.cos(k), v = Math.sin(k), n = [n0[0] * c + n1[0] * v, n0[1] * c + n1[1] * v], cx = dx ? dx * a : Math.sign(x) * a, cz = dx ? Math.sign(z) * b : dz * b; return [cx + n[0] * R, cz + n[1] * R, n[0], n[1], 0, 0] }
      s -= q
    }
    return [a, b + R, 0, 1, 0, 1]
  }
}
/** A board, slab or tray. wob(x, z) moves the outline for rough stone. */
function slab(S, W, D, cz, { t = .035, bevel = .004, round = .012, wob = 0, seed = 1, y = -.0014 } = {}) {
  const at = rim(W, D, round), n = 260, prof = []
  for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; prof.push([bevel * (1 - Math.sin(a)), -bevel * (1 - Math.cos(a))]) }
  prof.push([wob * .3, -t * .55], [bevel, -t], [.12, -t])
  const edge = (u, inset, drop) => { const [x, z, nx, nz] = at(u), w = wob ? wob * (noise(x * 5, z * 5, seed) + .5 * noise(x * 14, z * 14, seed + 2) + .6 * noise(x * 9, drop * 26 + z * 9, seed + 4) * (drop < 0 ? 1 : 0)) : 0; return [x + nx * (w - inset), z + nz * (w - inset), nx, nz] }
  S.sheet(n, 6, (u, v) => { const [x, z] = edge(u, prof[0][0], 0), k = 1 - v, X = x * k, Z = z * k; return [[X, y, cz + Z], [X, Z], 1] }, true)
  let run = 0
  const runs = prof.map((p, i) => i ? run += Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]) : 0)
  S.sheet(n, prof.length - 1, (u, v) => { const i = Math.round(v * (prof.length - 1)), [x, z, nx, nz] = edge(u, prof[i][0], prof[i][1]), d = runs[i]; return [[x, y + prof[i][1], cz + z], [x + nx * (d - 0), z + nz * d], mix(1, .5, smooth(.3, 1, v))] }, true)
}
/** Cloth over the top, falling in folds. drop in metres, deep = how far folds swing out. */
function drape(S, W, D, cz, { drop = .3, deep = .022, folds = 21, round = .03, seed = 1, y = -.0014 } = {}) {
  const at = rim(W, D, round), n = deep > .006 ? 420 : 160, nv = 12, ph = u => folds * TAU * u + 1.9 * noise(Math.cos(u * TAU) * 2.2, Math.sin(u * TAU) * 2.2, seed) * 2
  S.sheet(n, 5, (u, v) => { const [x, z] = at(u), k = 1 - v; return [[x * k, y, cz + z * k], [x * k, z * k], 1] }, true)
  S.sheet(n, nv, (u, v) => {
    const [x, z, nx, nz, s, len] = at(u), d = v ** 1.35 * drop, bend = .009, corner = len ? 0 : 1, swing = smooth(.012, drop * .8, d), k = .5 + .5 * Math.sin(ph(u)), pull = Math.pow(k, 1.5)
    const out = (d < bend * 1.57 ? bend * Math.sin(d / bend) : bend) + deep * swing * (pull * 1.5 - .35) + corner * deep * 1.9 * swing + d * .05, down = d < bend * 1.57 ? bend * (1 - Math.cos(d / bend)) : d - bend * .57
    const hem = drop * .035 * noise(u * 9, 2, seed) * v
    return [[x + nx * out, y - down - hem, cz + z + nz * out], [x + nx * d, z + nz * d], mix(1, .42 + .75 * k, swing * .9) * mix(1, .8, v)]
  }, true)
}
/** What carries the top. It stands in the shade, but it stands. */
function base(S, W, D, cz, kind, tint, y) {
  const c = shade(tint, 1).map(v => v ** 2.2), dim = k => c.map(v => v * k), H = .76
  if (kind === 'legs') {
    for (const e of [-1, 1]) { S.box(0, y - .04, cz + e * (D / 2 - .06), W - .12, .08, .022, dim(1.1)); S.box(e * (W / 2 - .06), y - .04, cz, .022, .08, D - .12, dim(1.1)) }
    for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(a * (W / 2 - .065), (y - H) / 2, cz + b * (D / 2 - .065), .055, H + y, .055, dim(.9))
  } else {
    const at = rim(W - .04, D - .04, kind === 'rock' ? .2 : .03), wood = !['rock', 'clay', 'metal'].includes(kind), n = wood ? 420 : 120
    // Boards with open joints; a wall of stone or clay is only worn.
    S.sheet(n, 14, (u, v) => {
      const [x, z, nx, nz] = at(u), down = v * (H + y), along = Math.abs(nx) > .7 ? z : x, j = wood ? smooth(.012, .002, Math.abs(((along / .16 + 90.5) % 1) - .5) * .16) : 0, tone = wood ? 1 + .3 * noise(Math.floor(along / .16 + .5) * 7.3, 1, 3) : 1 + .25 * noise(x * 6 + z * 6, down * 7, 3)
      const w = kind === 'rock' ? .05 * noise(x * 5, z * 5 + down * 5, 3) + .03 * noise(x * 13, z * 13 + down * 11, 5) + v * .08 : -.006 * j, k = mix(2.1, .5, v ** .6) * tone * (1 - .75 * j)
      return [[x + nx * w, y - down, cz + z + nz * w], [x * nz - z * nx + (x + z) * .2, down], [...dim(k), 1]]
    }, true)
  }
}

// ---- Painting ----------------------------------------------------------------
/** Boards along x, each with its own growth rings, knots and scars. */
function planks({ c, h, W, D, SW, SD, r }, { n = 5, tint, dark = 0x24160c, gap = .003, spread = .16, worn = .4, rough = .62, knots = 2 }) {
  const w = D / n
  for (let i = -1; i <= n; i++) {
    const z0 = -D / 2 + i * w, col = shade(tint, r.range(1 - spread, 1 + spread))
    for (const k of [c, h]) { k.save(); k.beginPath(); k.rect(-SW / 2, z0, SW, w); k.clip() }
    c.fillStyle = css(col); c.fillRect(-SW / 2, z0, SW, w)
    const eyes = Array.from({ length: r.int(0, knots) }, () => [r.range(-W * .45, W * .45), z0 + w * r.range(.2, .8), r.range(.004, .009)]), lean = r.range(-.02, .02), s = r() * 90
    const flow = (x, z) => { let q = z + lean * x + .012 * noise(x * 1.7 + s, z * 9, 1) + .004 * noise(x * 5 + s, z * 20, 4); for (const [a, b, k] of eyes) { const dx = (x - a) / (k * 6), e = Math.exp(-dx * dx); q += Math.sign(z - b || 1) * k * 1.5 * e * Math.exp(-(((z - b) / (k * 5)) ** 2)) } return q }
    for (let j = 0; j < 58; j++) { const z = z0 + (j + r()) / 58 * w * 1.1 - w * .05, P = Array.from({ length: 30 }, (_, k) => { const x = -SW / 2 + k / 29 * SW; return [x, flow(x, z)] }), deep = r(); path(c, P, false, true); c.lineWidth = r.range(.0004, .0026); c.strokeStyle = css(deep < .68 ? dark : 0xffe3b4, r.range(.05, .24)); c.stroke() }
    for (const [a, b, k] of eyes) { for (let q = 7; q > 0; q--) { c.strokeStyle = css(dark, .22); c.lineWidth = .0007; c.beginPath(); c.ellipse(a, b, k * (.5 + q * .2) * 1.35, k * (.35 + q * .14), .1, 0, 7); c.stroke() } disc(c, a, b, k * .8, css(dark, .75), k * .55); disc(h, a, b, k * .7, relief(.42, .8), k * .5) }
    // Hands and scrubbing pale the middle, dirt keeps to the joints.
    const g = c.createLinearGradient(0, z0, 0, z0 + w); g.addColorStop(0, css(dark, .5)); g.addColorStop(.07, css(dark, .08)); g.addColorStop(.5, css(0xfff0d8, .07 * worn)); g.addColorStop(.93, css(dark, .08)); g.addColorStop(1, css(dark, .5)); c.fillStyle = g; c.fillRect(-SW / 2, z0, SW, w)
    for (const k of [c, h]) k.restore()
    h.fillStyle = relief(.12, .95); h.fillRect(-SW / 2, z0 - gap / 2, SW, gap); c.fillStyle = css(shade(dark, .5), .95); c.fillRect(-SW / 2, z0 - gap / 2, SW, gap)
  }
  mottle(c, W, D, { f: 3.4, amount: .34, seed: s0(r), dark, stretch: .35 })
  for (let i = 0; i < 46 * worn; i++) { const x = r.range(-W / 2, W / 2), z = r.range(-D / 2, D / 2), a = r.range(-.5, .5), l = r.range(.01, .07); path(c, [[x, z], [x + Math.cos(a) * l, z + Math.sin(a) * l]]); c.lineWidth = r.range(.0003, .0009); c.strokeStyle = css(r() < .5 ? 0xf0dcbc : dark, .34); c.stroke(); path(h, [[x, z], [x + Math.cos(a) * l, z + Math.sin(a) * l]]); h.lineWidth = .0008; h.strokeStyle = relief(.42, rough); h.stroke() }
  for (let i = 0; i < 3 * worn; i++) { const x = r.range(-W * .42, W * .42), z = r.range(-D * .42, D * .42), q = r.range(.026, .036); c.lineWidth = .0045; c.strokeStyle = css(dark, .12); c.beginPath(); c.arc(x, z, q, r() * 7, r() * 7 + 4.6); c.stroke() }
}
const s0 = r => Math.floor(r() * 40) + 3
/** Ironed creases and lazy waves: height only, the light does the rest. */
function creases({ h, W, D, r }, rough, { fold = true, wave = .1, tone = .5 } = {}) {
  h.fillStyle = relief(tone, rough); h.fillRect(-9, -9, 18, 18)
  mottle(h, W + .2, D + .2, { f: 4.5, amount: wave * 2, seed: s0(r), dark: [0, rough, 0], pale: [1, rough, 0] })
  if (!fold) return
  for (const [x0, z0, x1, z1] of [[0, -D, 0, D], [-W, 0, W, 0], [-W / 4, -D, -W / 4, D], [W / 4, -D, W / 4, D]]) for (const [w, a] of [[.02, .1], [.009, .16], [.003, .22]]) { h.lineWidth = w; h.strokeStyle = css([1, rough, 0], a); path(h, [[x0, z0], [x1, z1]]); h.stroke() }
}
/** Pigment in stone: long veins that wander, fork and fade. */
function veins({ c, r, W, D }, col, n, wide = 1, alpha = .5) {
  const run = (x, z, a, len, w, k) => { const P = [[x, z]]; for (let i = 0; i < len; i++) { a += r.range(-.16, .16) + (r() < .16 ? r.range(-.5, .5) : 0); x += Math.cos(a) * .03; z += Math.sin(a) * .03; P.push([x, z]); if (k && r() < .07) run(x, z, a + r.sign() * r.range(.4, 1), len * .5, w * .55, k - 1) } for (const [q, f] of [[22, .05], [8, .08], [2.6, .16], [1, .3]]) { path(c, P, false, true); c.lineWidth = w * q; c.strokeStyle = css(col, alpha * f); c.stroke() } }
  for (let i = 0; i < n; i++) run(r.range(-W * .7, W * .5), r.range(-D * .7, D * .7), r.range(.35, .75), r.int(18, 46), r.range(.0006, .0024) * wide, 2)
}
/** Flat strips over and under one another, two by two, as mats are plaited. */
function plait({ c, h, SW, SD, r }, a, b, s, turn = 0, rough = .72, dark = 0x3a2a12) {
  for (const k of [c, h]) { k.save(); k.rotate(turn) }
  const R = turn ? Math.hypot(SW, SD) / 2 : 0, X = turn ? R : SW / 2, Z = turn ? R : SD / 2, nx = Math.ceil(X / s), nz = Math.ceil(Z / s)
  c.fillStyle = css(dark); c.fillRect(-X, -Z, 2 * X, 2 * Z); h.fillStyle = relief(.1, .9); h.fillRect(-X, -Z, 2 * X, 2 * Z)
  const warp = Array.from({ length: 2 * nx + 6 }, () => r.range(.84, 1.12)), weft = Array.from({ length: 2 * nz + 6 }, () => r.range(.84, 1.12)), g = s * .06
  for (let j = -nz; j < nz; j++) for (let i = -nx; i < nx; i++) {
    const q = mod(i + j, 4), up = q < 2
    if (up ? q !== 0 : mod(i - 2 + j, 4) !== 0) continue
    // Each strip shows over two crossings.
    const x = i * s, z = j * s, col = shade(up ? a : b, (up ? weft[j + nz] : warp[i + nx]) * r.range(.93, 1.07))
    for (const [k, w] of [[c, 0], [h, 1]]) {
      k.save(); k.translate(x, z); if (!up) { k.translate(s, 0); k.rotate(Math.PI / 2) }
      const L = 2 * s, G = k.createLinearGradient(0, 0, L, 0)
      if (w) { G.addColorStop(0, relief(.25, rough + .1)); G.addColorStop(.25, relief(.75, rough)); G.addColorStop(.75, relief(.75, rough)); G.addColorStop(1, relief(.25, rough + .1)) } else { G.addColorStop(0, css(shade(col, .55))); G.addColorStop(.16, css(shade(col, .95))); G.addColorStop(.5, css(shade(col, 1.07))); G.addColorStop(.84, css(shade(col, .95))); G.addColorStop(1, css(shade(col, .55))) }
      k.fillStyle = G; k.fillRect(0, g, L, s - 2 * g)
      if (!w) for (let e = 0; e < 4; e++) { const y = g + (s - 2 * g) * r(); k.strokeStyle = css(r() < .5 ? dark : 0xfff3cf, r.range(.1, .3)); k.lineWidth = s * .03; k.beginPath(); k.moveTo(0, y); k.lineTo(L, y + s * r.range(-.05, .05)); k.stroke() }
      k.restore()
    }
  }
  for (const k of [c, h]) k.restore()
}
const star = (c, x, z, R, q, n, turn = 0) => { path(c, Array.from({ length: 2 * n }, (_, i) => { const a = turn + i / n * Math.PI, d = i & 1 ? q : R; return [x + Math.cos(a) * d, z + Math.sin(a) * d] }), true) }
const petals = (c, x, z, n, r0, r1, w, fill, turn = 0) => { c.fillStyle = fill; for (let i = 0; i < n; i++) { const a = turn + i / n * TAU, m = (r0 + r1) / 2; c.beginPath(); c.ellipse(x + Math.cos(a) * m, z + Math.sin(a) * m, (r1 - r0) / 2, w, a, 0, 7); c.fill() } }
const palmette = (c, x, z, s, a, cols) => { c.save(); c.translate(x, z); c.rotate(a); c.scale(s, s); for (const [k, col] of [[1, cols[0]], [.72, cols[1]], [.42, cols[2]]]) { c.fillStyle = css(col); c.beginPath(); c.moveTo(0, -.5 * k); c.bezierCurveTo(.75 * k, -.45 * k, .6 * k, .5 * k, 0, .95 * k); c.bezierCurveTo(-.6 * k, .5 * k, -.75 * k, -.45 * k, 0, -.5 * k); c.fill() } c.restore() }
/** A knotted carpet: guard stripes, a running border, a field of vines and, if wanted, a medallion. */
function carpet({ c, h, W, D, SW, SD, r }, [field, edge, line, small, leaf], aim) {
  h.fillStyle = relief(.5, .92); h.fillRect(-9, -9, 18, 18)
  const a = W / 2 + .012, b = D / 2 + .012, box = (e, col) => { c.fillStyle = css(col); c.fillRect(-a + e, -b + e, 2 * (a - e), 2 * (b - e)) }
  c.fillStyle = css(shade(edge, .7)); c.fillRect(-9, -9, 18, 18)
  for (const [e, col] of [[-.09, line], [-.085, shade(field, .7)], [-.03, line], [-.026, small], [-.014, edge], [-.008, line]]) box(e, col)
  box(0, line); box(.003, small); box(.011, line); box(.0145, edge); box(.0965, line); box(.0995, small); box(.108, line); box(.111, field)
  const walk = (e, step, f) => { for (const [x0, z0, x1, z1, t] of [[-a + e, -b + e, a - e, -b + e, 0], [a - e, -b + e, a - e, b - e, 1], [a - e, b - e, -a + e, b - e, 2], [-a + e, b - e, -a + e, -b + e, 3]]) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / step)); for (let i = 0; i < n; i++) { const k = i / n; f(mix(x0, x1, k), mix(z0, z1, k), t * Math.PI / 2, i, L / n) } } }
  walk(.007, .017, (x, z, t, i) => { star(c, x, z, .0036, .002, 4, t); c.fillStyle = css(i & 1 ? edge : field); c.fill() })
  walk(.104, .017, (x, z, t, i) => { star(c, x, z, .0036, .002, 4, t); c.fillStyle = css(i & 1 ? field : edge); c.fill() })
  walk(.0555, .094, (x, z, t, i, s) => {
    c.save(); c.translate(x, z); c.rotate(t); c.lineWidth = .0022; c.strokeStyle = css(leaf)
    if (i) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * .25, -.05, s * .35, .05, s * .5, 0); c.bezierCurveTo(s * .65, -.05, s * .75, .05, s, 0); c.stroke() }
    petals(c, s / 2, 0, 8, .002, .019, .0052, css(small)); petals(c, s / 2, 0, 8, .002, .012, .0036, css(line), .39); disc(c, s / 2, 0, .005, css(field))
    for (const q of [-1, 1]) { petals(c, s * .22, q * .021, 5, 0, .0085, .0032, css(q > 0 ? line : small)); petals(c, s * .8, q * .021, 5, 0, .0085, .0032, css(q > 0 ? small : line)); disc(c, s * .22, q * .021, .0024, css(field)); disc(c, s * .8, q * .021, .0024, css(field)) }
    if (i) palmette(c, 0, 0, .024, i & 1 ? 0 : Math.PI, [line, field, small]); else { star(c, 0, 0, .026, .013, 8); c.fillStyle = css(line); c.fill(); star(c, 0, 0, .019, .009, 8); c.fillStyle = css(field); c.fill() }
    c.restore()
  })
  // The field: scrolling vines with blossoms at the turns, mirrored left and right, front and back.
  c.save(); c.beginPath(); c.rect(-a + .111, -b + .111, 2 * (a - .111), 2 * (b - .111)); c.clip()
  const A = a - .111, B = b - .111, coil = [], q = .105
  for (let i = 0; i * q < A + q; i++) for (let j = 0; j * q < B + q; j++) coil.push([i * q + q / 2, j * q + q / 2, (i + j) & 1 ? 1 : -1])
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { c.save(); c.scale(sx, sz); for (const [x, z, e] of coil) {
    c.strokeStyle = css(leaf); c.lineWidth = .0018; c.beginPath(); for (let k = 0; k < 40; k++) { const t = k / 39, w = e * (t * 8.4), R = q * (.52 - .43 * t); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(w) * R, z + Math.sin(w) * R) } c.stroke()
    for (let k = 0; k < 9; k++) { const t = k / 9, w = e * t * 8.4, R = q * (.52 - .43 * t), X = x + Math.cos(w) * R, Z = z + Math.sin(w) * R; c.fillStyle = css(k % 3 ? leaf : line); c.beginPath(); c.ellipse(X + Math.cos(w) * .006, Z + Math.sin(w) * .006, .0062, .0023, w + e * .8, 0, 7); c.fill() }
    petals(c, x, z, 6, .001, .0135, .0042, css(line)); petals(c, x, z, 6, .001, .009, .003, css(small), .5); disc(c, x, z, .003, css(edge))
  } c.restore() }
  if (aim) {
    const lobe = (R, k, col) => { c.fillStyle = css(col); path(c, Array.from({ length: 160 }, (_, i) => { const t = i / 160 * TAU, d = R * (1 + k * Math.abs(Math.cos(t * 8))); return [Math.cos(t) * d * 1.18, Math.sin(t) * d * .92] }), true); c.fill() }
    for (const e of [-1, 1]) { palmette(c, e * .335, 0, .062, e * -Math.PI / 2, [line, edge, small]); palmette(c, 0, e * .262, .05, e > 0 ? 0 : Math.PI, [line, edge, small]) }
    lobe(.212, .13, line); lobe(.206, .13, edge); lobe(.168, .1, line); lobe(.164, .1, shade(small, .92)); lobe(.105, .16, line); lobe(.101, .16, edge)
    for (let i = 0; i < 16; i++) { const t = i / 16 * TAU + .196; petals(c, Math.cos(t) * .226, Math.sin(t) * .176, 5, 0, .012, .004, css(i & 1 ? small : line), t); disc(c, Math.cos(t) * .226, Math.sin(t) * .176, .003, css(field)); palmette(c, Math.cos(t) * .165, Math.sin(t) * .128, .026, t + Math.PI / 2, [field, line, edge]) }
    petals(c, 0, 0, 12, .01, .085, .0095, css(line)); petals(c, 0, 0, 12, .01, .062, .0075, css(small), .26); disc(c, 0, 0, .017, css(line)); disc(c, 0, 0, .012, css(field))
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { c.save(); c.translate(sx * A, sz * B); c.scale(sx, sz); for (const [R, col] of [[.2, line], [.194, edge]]) { c.fillStyle = css(col); c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= 40; i++) { const t = Math.PI + i / 40 * Math.PI / 2, d = R * (1 + .1 * Math.abs(Math.cos(t * 8))); c.lineTo(Math.cos(t) * d * 1.1, Math.sin(t) * d * .9) } c.fill() } petals(c, -.07, -.055, 8, .004, .034, .0075, css(small)); petals(c, -.07, -.055, 8, .004, .02, .005, css(line), .39); c.restore() }
  }
  c.restore()
  // Every dye lot differs a little: long bands across the weave.
  for (let z = -SD / 2; z < SD / 2;) { const w = r.range(.012, .07); c.fillStyle = css(r() < .5 ? 0x000000 : 0xffe6b0, r.range(0, .09)); c.fillRect(-SW / 2, z, SW, w); z += w }
}

/** Every top: its shape, its paint, its fine structure. */
const tops = {
  planks: { form: { round: .008, t: .038, wob: .0012 }, base: ['legs', 0x4a3524], fine: 'wood', o: { tile: 5, bump: .5, grit: .5, gloss: .5, lift: .0016 }, draw: b => planks(b, { n: 5, tint: 0x7d5f42, gap: .0034, worn: .8 }) },
  poor: { form: { round: .006, t: .036, wob: .002 }, base: ['legs', 0x3a3028], fine: 'wood', o: { tile: 4.2, bump: .9, grit: .75, gloss: .4, lift: .0026 }, draw: b => planks(b, { n: 6, tint: 0x6e6050, dark: 0x1c1610, gap: .0055, spread: .22, worn: 2, rough: .8, knots: 3 }) },
  light: { form: { round: .02, t: .03 }, base: ['legs', 0xb08a5c], fine: 'wood', o: { tile: 5, bump: .22, grit: .3, gloss: .3, lift: .0006 }, draw: b => planks(b, { n: 6, tint: 0xc39a68, dark: 0x6a4522, gap: .0012, spread: .09, worn: .3, rough: .42, knots: 1 }) },
  slab: { form: { round: .05, t: .07, wob: .016, bevel: .012 }, base: ['rock', 0x5a5044], fine: 'stone', o: { tile: 5.2, bump: 1.7, grit: .9, gloss: .4, lift: .004 }, draw: b => { const { c, h, W, D, r } = b; c.fillStyle = css(0x82796b); c.fillRect(-9, -9, 18, 18); h.fillStyle = relief(.5, .86); h.fillRect(-9, -9, 18, 18); mottle(c, W + .2, D + .2, { f: 3, amount: .75, seed: 5, dark: 0x4a4136, pale: 0xb0a48e }); mottle(c, W + .2, D + .2, { f: 13, amount: .5, seed: 9, dark: 0x3a332b, pale: 0xa89a82 }); mottle(h, W + .2, D + .2, { f: 9, amount: .9, seed: 9, dark: [0, .95, 0], pale: [1, .74, 0] }); veins(b, 0x2a241d, 5, 1.2, .55); veins(b, 0xc4b496, 3, .9, .3); for (let i = 0; i < 90; i++) blob(c, r.range(-W / 2, W / 2), r.range(-D / 2, D / 2), r.range(.004, .02), r() < .4 ? 0x7a6a3c : r() < .5 ? 0x9c9a88 : 0x3a342c, .3) } },
  clay: { form: { round: .03, t: .06, wob: .006, bevel: .012 }, base: ['clay', 0x8a6a48], fine: 'clay', o: { tile: 4.5, bump: 1, grit: .55, gloss: .3, lift: .003 }, draw: b => { const { c, h, W, D, r } = b; c.fillStyle = css(0xb58f63); c.fillRect(-9, -9, 18, 18); h.fillStyle = relief(.6, .88); h.fillRect(-9, -9, 18, 18); mottle(c, W + .2, D + .2, { f: 3, amount: .5, seed: 4, dark: 0x7a5530, pale: 0xdcbc8c }); for (let i = 0; i < 1400; i++) { const x = r.range(-W / 2, W / 2), z = r.range(-D / 2, D / 2), a = r() * TAU, l = r.range(.004, .014); c.strokeStyle = css(r() < .6 ? 0xe2c98e : 0x7c5a34, .5); c.lineWidth = r.range(.0004, .001); path(c, [[x, z], [x + Math.cos(a) * l, z + Math.sin(a) * l]]); c.stroke() } for (let i = 0; i < 9; i++) { let x = r.range(-W / 2, W / 2), z = r.range(-D / 2, D / 2), a = r() * TAU; const P = [[x, z]]; for (let k = 0; k < 11; k++) { a += r.range(-.8, .8); x += Math.cos(a) * .013; z += Math.sin(a) * .013; P.push([x, z]) } for (const [k, s, q] of [[c, css(0x4a3018, .7), .0011], [h, relief(.12, .95), .0016]]) { path(k, P); k.strokeStyle = s; k.lineWidth = q; k.stroke() } } } },
  marble: { form: { round: .012, t: .03, bevel: .005 }, base: ['legs', 0x4a4038], fine: 'smooth', o: { tile: 3, bump: .05, grit: .25, gloss: .22, lift: .0002 }, draw: (b, t) => { const { c, h, W, D } = b, warm = t.year < 1000; c.fillStyle = css(warm ? 0xb4aa97 : 0xb4b1ac); c.fillRect(-9, -9, 18, 18); h.fillStyle = relief(.5, warm ? .34 : .24); h.fillRect(-9, -9, 18, 18); mottle(c, W + .1, D + .1, { f: 2.2, amount: .42, seed: 6, dark: warm ? 0x8c8272 : 0x85878a, pale: 0xf0ebe0 }); veins(b, warm ? 0x7c6a50 : 0x5c6066, 7, 1.7, .8); veins(b, warm ? 0xa07c46 : 0x8a8274, 4, .9, .6); mottle(c, W + .1, D + .1, { f: 9, amount: .16, seed: 12, dark: 0x8c8272 }) } },
  laminate: { form: { round: .05, t: .026 }, base: ['legs', 0x9a9a96], fine: 'smooth', o: { tile: 4, bump: .05, grit: .2, gloss: .25, lift: .0005 }, draw: b => { const { c, h, W, D, r } = b; c.fillStyle = css(0xdcc67c); c.fillRect(-9, -9, 18, 18); h.fillStyle = relief(.5, .3); h.fillRect(-9, -9, 18, 18); for (let i = 0; i < 2600; i++) { const x = r.range(-W / 2, W / 2), z = r.range(-D / 2, D / 2), a = r() * TAU, l = r.range(.004, .013); c.strokeStyle = css(r.pick([0xb8933c, 0xf3e6b4, 0xa88a4c]), .42); c.lineWidth = .0006; path(c, [[x, z], [x + Math.cos(a) * l, z + Math.sin(a) * l * .6]]); c.stroke() } metalEdge(b, 0xb4b6b4) } },
  counter: { form: { round: .06, t: .034 }, base: ['metal', 0x7c2028], fine: 'smooth', o: { tile: 4, bump: .05, grit: .2, gloss: .25, lift: .0006 }, draw: b => { const { c, h, W, D, r } = b; c.fillStyle = css(0xa9c2bc); c.fillRect(-9, -9, 18, 18); h.fillStyle = relief(.5, .24); h.fillRect(-9, -9, 18, 18); mottle(c, W, D, { f: 4, amount: .1, seed: 3, dark: 0x5f7a76 })
    // The boomerangs of a fifties counter.
    for (let i = 0; i < 150; i++) { const x = r.range(-W / 2, W / 2), z = r.range(-D / 2, D / 2); c.save(); c.translate(x, z); c.rotate(r() * TAU); const s = r.range(.014, .024); c.strokeStyle = css(r.pick([0x3f7470, 0xf0f4ee, 0xd07a6c, 0x5f9a94]), .95); c.lineWidth = s * .24; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s, s * .55); c.quadraticCurveTo(0, -s * .75, s, s * .55); c.stroke(); c.restore() } metalEdge(b, 0xc6cacb) } },
  steel: { form: { round: .02, t: .03 }, base: ['metal', 0x3a4046], fine: 'steel', o: { tile: 6, bump: .2, grit: .4, gloss: .3, lift: .0006 }, draw: b => { const { c, h, W, D, SW, SD, r } = b; c.fillStyle = css(0x8d9296); c.fillRect(-9, -9, 18, 18); h.fillStyle = relief(.5, .42, 1); h.fillRect(-9, -9, 18, 18); mottle(c, W, D, { f: 3, amount: .3, seed: 8, dark: 0x4a4e52, pale: 0xc4c8ca }); mottle(h, W, D, { f: 5, amount: .4, seed: 4, dark: [.5, .3, 1], pale: [.5, .62, .85] }); for (let i = 0; i < 420; i++) { const x = r.range(-W / 2, W / 2), z = r.range(-D / 2, D / 2), a = r.range(-.35, .35) + (r() < .2 ? 1.3 : 0), l = r.range(.01, .13); path(c, [[x, z], [x + Math.cos(a) * l, z + Math.sin(a) * l]]); c.lineWidth = r.range(.0002, .0007); c.strokeStyle = css(r() < .5 ? 0xd6dadc : 0x565b5f, .4); c.stroke() } h.strokeStyle = relief(.9, .3, 1); h.lineWidth = .008; h.strokeRect(-W / 2 + .012, -D / 2 + .012, W - .024, D - .024) } },
  white: { form: { round: .03, t: .03 }, base: ['metal', 0x6a7278], fine: 'smooth', o: { tile: 4, bump: .05, grit: .15, gloss: .2, lift: .0012 }, draw: b => { const { c, h, W, D, r } = b; c.fillStyle = css(0xc6cacd); c.fillRect(-9, -9, 18, 18); h.fillStyle = relief(.6, .46); h.fillRect(-9, -9, 18, 18); mottle(c, W, D, { f: 3, amount: .1, seed: 3, dark: 0x6a7278, pale: 0xffffff })
    for (const x of [-W / 6, W / 6]) { c.fillStyle = css(0x4a5156); c.fillRect(x - .0012, -D, .0024, 2 * D); h.fillStyle = relief(.1, .7); h.fillRect(x - .0018, -D, .0036, 2 * D) }
    // Hook-and-loop strips keep a meal in place, the holes take the clips.
    for (const z of [-D / 2 + .045, D / 2 - .045]) { c.fillStyle = css(0x2f4f86); c.fillRect(-W / 2 + .05, z - .011, W - .1, .022); h.fillStyle = relief(.85, .95); h.fillRect(-W / 2 + .05, z - .011, W - .1, .022); for (let i = 0; i < 2200; i++) disc(c, r.range(-W / 2 + .05, W / 2 - .05), z + r.range(-.0105, .0105), .0005, css(r() < .5 ? 0x5f82bc : 0x1c3460, .7)) }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [x, z] of [[W / 2 - .025, D / 2 - .022], [W / 6 + .014, D / 2 - .08]]) { disc(c, sx * x, sz * z, .0046, css(0x9aa1a5)); disc(h, sx * x, sz * z, .0046, relief(.75, .3, 1)); path(c, [[sx * x - .003, sz * z - .001], [sx * x + .003, sz * z + .001]]); c.lineWidth = .0009; c.strokeStyle = css(0x33383c); c.stroke() } metalEdge(b, 0xaeb4b8) } },
  lacquer: { form: { round: .025, t: .03, bevel: .007 }, base: ['block', 0x240a08], fine: 'smooth', o: { tile: 3, bump: .03, grit: .2, gloss: .13, lift: .0004 }, draw: (b, t) => { const { c, h, W, D, r } = b, red = t.id === 'hangzhou'; c.fillStyle = css(red ? 0x5a1410 : 0x2a1712); c.fillRect(-9, -9, 18, 18); h.fillStyle = relief(.4, .2); h.fillRect(-9, -9, 18, 18); mottle(c, W, D, { f: 2.4, amount: .28, seed: 3, dark: 0x120504, pale: red ? 0x8a2a1c : 0x54332a })
    const gold = (P, w, soft) => { for (const [k, s] of [[c, css(0xc79a48, .92)], [h, relief(.8, .34, 1)]]) { path(k, P, false, soft); k.lineWidth = w; k.strokeStyle = s; k.lineCap = 'round'; k.stroke() } }, a = W / 2 - .026, d = D / 2 - .026
    gold([[-a, -d], [a, -d], [a, d], [-a, d], [-a, -d]], .0018); gold([[-a + .008, -d + .008], [a - .008, -d + .008], [a - .008, d - .008], [-a + .008, d - .008], [-a + .008, -d + .008]], .0006)
    // Plum branches grow in from two corners.
    for (const e of [-1, 1]) { const at = (x, z) => [e * (a - .012 - x), e * (d - .012 - z)], limb = (x, z, an, n, w) => { const P = [[x, z]]; for (let i = 0; i < n; i++) { an += r.range(-.35, .35); x += Math.cos(an) * .02; z += Math.sin(an) * .014; P.push([x, z]); if (i > 1 && r() < .4 && w > .001) limb(x, z, an + r.sign() * .8, Math.ceil(n * .5), w * .6); if (r() < .55) { const [X, Z] = at(x + r.range(-.008, .008), z + r.range(-.008, .008)), s = r.range(.0028, .0046); for (const [k, f] of [[c, css(r() < .4 ? 0xb8402c : 0xd8b06a)], [h, relief(.85, .36, 1)]]) petals(k, X, Z, 5, 0, s * 1.7, s * .75, f, r()) } } gold(P.map(p => at(...p)), w, true) }; limb(0, .02, .15, 9, .0022); limb(.02, 0, 1.0, 5, .0016) } } },
  tatami: { form: { round: .004, t: .032, bevel: .003 }, base: ['block', 0x2e2018], fine: 'rush', o: { tile: 22, bump: .85, grit: 1, gloss: .5, lift: .0012 }, draw: b => { const { c, h, W, D, SW, SD, r } = b; c.fillStyle = css(0xa8a06a); c.fillRect(-9, -9, 18, 18); h.fillStyle = relief(.4, .66); h.fillRect(-9, -9, 18, 18)
    for (let x = -SW / 2; x < SW / 2;) { const w = r.range(.0012, .006); c.fillStyle = css(r.pick([0xc2b67c, 0x8f8c58, 0xb5a267, 0x97945f]), r.range(.05, .42)); c.fillRect(x, -SD / 2, w, SD); x += w }
    for (let z = -SD / 2; z < SD / 2; z += .0145) { c.fillStyle = css(0x5a5230, .11); c.fillRect(-SW / 2, z, SW, .0012) } mottle(c, W, D, { f: 2.2, amount: .3, seed: 3, dark: 0x7a6434, pale: 0xd8cb94 })
    // Cloth edging with a small woven crest.
    for (const e of [-1, 1]) { const z = e * (D / 2 - .012), k = .034; c.fillStyle = css(0x1f2a2c); c.fillRect(-SW / 2, Math.min(z - k / 2, e * SD / 2), SW, Math.abs(e * SD / 2 - z) + k / 2); h.fillStyle = relief(.8, .8); h.fillRect(-SW / 2, Math.min(z - k / 2, e * SD / 2), SW, Math.abs(e * SD / 2 - z) + k / 2); for (let x = -W / 2; x < W / 2; x += .026) { c.strokeStyle = css(0x9a8a58, .8); c.lineWidth = .0008; star(c, x, z - .001, .0082, .0048, 6); c.stroke(); disc(c, x, z - .001, .002, css(0x9a8a58, .8)) } } } },
  mat: { form: { round: .01, t: .026, wob: .0012 }, base: ['block', 0x6a5236], fine: 'wood', o: { tile: 9, bump: .35, grit: .45, gloss: .4, lift: .0024 }, draw: (b, t) => { const p = { egypt: [0xc9b27c, 0xb89c62, .013], ethiopia: [0xc8ac6c, 0xb8924e, .012] }[t.id] ?? [0xbda468, 0xa88c54, .015]; plait(b, p[0], p[1], p[2]); const { c, h, W, D, r } = b
    mottle(c, W, D, { f: 2.6, amount: .32, seed: 4, dark: 0x5a4018, pale: 0xeed9a4 })
    // Bound edge.
    for (const [x, z, w, d] of [[0, -D / 2, W + .1, .034], [0, D / 2, W + .1, .034], [-W / 2, 0, .034, D + .1], [W / 2, 0, .034, D + .1]]) { c.fillStyle = css(shade(p[1], .78)); c.fillRect(x - w / 2, z - d / 2, w, d); h.fillStyle = relief(.8, .8); h.fillRect(x - w / 2, z - d / 2, w, d); const L = Math.max(w, d), q = w > d; for (let k = -L / 2; k < L / 2; k += .0062) { const s = q ? [[x + k, z - d / 2], [x + k + .008, z + d / 2]] : [[x - w / 2, z + k], [x + w / 2, z + k + .008]]; path(c, s); c.lineWidth = .0046; c.strokeStyle = css(shade(t.id === 'egypt' ? 0xc4a560 : p[0], r.range(.72, 1.05))); c.stroke(); path(h, s); h.lineWidth = .0026; h.strokeStyle = relief(1, .75); h.stroke() } } } },
  leafmat: { form: { round: .015, t: .024, wob: .003 }, base: ['block', 0x3c2e1c], fine: 'wood', o: { tile: 7, bump: .3, grit: .4, gloss: .4, lift: .0024 }, draw: b => { plait(b, 0x9a8f58, 0x877c46, .021, Math.PI / 4, .6, 0x2a2410); const { c, W, D } = b; mottle(c, W, D, { f: 2.6, amount: .45, seed: 5, dark: 0x4a3c18, pale: 0xcfc48c }) } },
  persian: { cloth: { drop: .15, deep: .004, folds: 7 }, base: ['legs', 0x3a2416], fine: 'pile', o: { tile: 15, bump: .8, grit: 1.1, gloss: .2, lift: .0004 }, draw: b => carpet(b, [0x7a1b20, 0x1a2745, 0xdac08a, 0xb9682f, 0x4f7358], true) },
  ottoman: { cloth: { drop: .15, deep: .004, folds: 7 }, base: ['legs', 0x3a2416], fine: 'pile', o: { tile: 15, bump: .8, grit: 1.1, gloss: .2, lift: .0004 }, draw: b => carpet(b, [0x1f3e58, 0x7c1d1a, 0xdcc78e, 0x3a7a72, 0xb9853a], false) },
  zellige: { form: { round: .006, t: .035 }, base: ['metal', 0x6a4a30], fine: 'smooth', o: { tile: 6, bump: .28, grit: .3, gloss: .25, lift: .0011 }, draw: b => { const { c, h, W, D, SW, SD, r } = b, s = .088, q = s / 2; c.fillStyle = css(0xb9ab90); c.fillRect(-9, -9, 18, 18); h.fillStyle = relief(.1, .9); h.fillRect(-9, -9, 18, 18)
    // Cut by hand: no two chips match in height, angle or glaze.
    const chip = (P, col) => { const f = r.range(.78, 1.2), g = .00055; const m = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), Q = P.map(p => { const d = Math.hypot(p[0] - m[0], p[1] - m[1]) || 1; return [p[0] - (p[0] - m[0]) / d * g * 1.6 + r.range(-g, g) * .5, p[1] - (p[1] - m[1]) / d * g * 1.6 + r.range(-g, g) * .5] }); path(c, Q, true); c.fillStyle = css(shade(col, f)); c.fill(); path(h, Q, true); h.fillStyle = relief(r.range(.62, .95), r.range(.14, .3)); h.fill() }
    const S8 = (R, k) => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, d = i & 1 ? k : R; return [Math.cos(a) * d, Math.sin(a) * d] }), R = s * .5, K = R * .7654
    for (let z = -Math.ceil(SD / 2 / s) * s; z <= SD / 2 + s; z += s) for (let x = -Math.ceil(SW / 2 / s) * s; x <= SW / 2 + s; x += s) { const A = S8(R, K), C = S8(R * .56, R * .56 * .7654), at = ([a, d]) => [x + a, z + d]; for (let i = 0; i < 16; i += 2) { const p = A[(i + 15) % 16], n = A[(i + 1) % 16]; chip([p, A[i], n, C[(i + 1) % 16], C[i], C[(i + 15) % 16]].map(at), i & 2 ? 0x1a5068 : 0x2a6a50) } chip(C.map(at), 0xd9d0b8); chip(S8(R * .2, R * .15).map(at), 0xc9962e)
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, u = Math.cos(a), v = Math.sin(a); chip([[0, 0], [0, -q], [K * .9239 - q, K * .3827 - q], [R * .7071 - q, R * .7071 - q], [K * .3827 - q, K * .9239 - q], [-q, 0]].map(([e, f]) => [x + q + u * e - v * f, z + q + v * e + u * f]), i & 1 ? 0xb98428 : 0xcdc3a8) } } } },
  cement: { form: { round: .006, t: .03 }, base: ['legs', 0x3c3834], fine: 'clay', o: { tile: 6, bump: .16, grit: .3, gloss: .3, lift: .0009 }, draw: (b, t) => { const { c, h, W, D, SW, SD, r } = b, s = .17, C = t.id === 'rio' ? [0x33506a, 0xcfc5ae, 0xa7683e, 0x7d99a0] : [0x8c4638, 0xcfc3a6, 0x3f6468, 0xb99a58]; h.fillStyle = relief(.6, .5); h.fillRect(-9, -9, 18, 18)
    for (let z = -Math.ceil(SD / 2 / s) * s; z <= SD / 2 + s; z += s) for (let x = -Math.ceil(SW / 2 / s) * s; x <= SW / 2 + s; x += s) { const f = r.range(.93, 1.05), q = s / 2, k = v => css(shade(v, f)); c.save(); c.beginPath(); c.rect(x - q, z - q, s, s); c.clip(); c.translate(x, z); c.fillStyle = k(C[1]); c.fillRect(-q, -q, s, s)
      for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); for (const [R, v] of [[.076, 0], [.068, 1], [.06, 2], [.034, 1], [.026, 0]]) disc(c, q, q, R, k(C[v])); petals(c, q, q, 8, .002, .018, .0036, k(C[1])); c.restore() }
      petals(c, 0, 0, 8, .012, .05, .0085, k(C[0])); petals(c, 0, 0, 8, .016, .04, .0045, k(C[3])); disc(c, 0, 0, .017, k(C[1])); petals(c, 0, 0, 8, .001, .014, .003, k(C[2])); c.restore(); c.strokeStyle = css(0x6f675a, .9); c.lineWidth = .0016; c.strokeRect(x - q, z - q, s, s); h.strokeStyle = relief(.2, .9); h.lineWidth = .0018; h.strokeRect(x - q, z - q, s, s) } mottle(c, W, D, { f: 3, amount: .32, seed: 6, dark: 0x4a3a28 }) } },
  aguayo: { cloth: { drop: .16, deep: .009, folds: 15 }, base: ['legs', 0x3a2818], fine: 'coarse', o: { tile: 17, bump: .9, grit: .95, gloss: .2, lift: .0004 }, draw: b => { const { c, SW, SD, r } = b; creases(b, .9, { fold: false, wave: .16 }); const C = [0x8a1f34, 0x6f1830, 0xb8662a, 0x235a50, 0xc49a40, 0x2a1d3a, 0x94304e, 0xd0c5aa, 0x2a4672], run = [[1, .04], [7, .003], [5, .034, 'd'], [7, .003], [6, .02], [2, .008], [4, .006], [3, .016], [4, .004], [0, .05], [2, .004], [8, .012], [7, .003], [5, .034, 'x'], [7, .003], [8, .012], [2, .004], [0, .02]]
    for (let z = -SD / 2, i = 0; z < SD / 2; i++) { const [k, w, p] = run[i % run.length]; c.fillStyle = css(C[k]); c.fillRect(-SW / 2, z, SW, w + .0005); const y = z + w / 2; if (p) for (let x = -SW / 2, j = 0; x < SW / 2; x += .034, j++) { const v = [C[4], C[7], C[6]][j % 3]; if (p === 'd') { for (const [s, q] of [[.0155, v], [.0105, C[5]], [.006, v]]) { star(c, x, y, s, s * .7071, 2 * 2 / 2 * 2 / 2); path(c, [[x - s, y], [x, y - s], [x + s, y], [x, y + s]], true); c.fillStyle = css(q); c.fill() } } else { c.strokeStyle = css(v); c.lineWidth = .0032; path(c, [[x - .014, y + .011], [x - .005, y - .011], [x + .005, y + .011], [x + .014, y - .011]]); c.stroke(); disc(c, x + .017, y, .0026, css(C[7])) } } z += w } } },
  wax: { cloth: { drop: .26, deep: .02, folds: 19 }, base: ['legs', 0x3a2818], fine: 'linen', o: { tile: 34, bump: .5, grit: .5, gloss: .25, lift: .0022 }, draw: b => { const { c, SW, SD, r } = b; creases(b, .72, { wave: .16 }); c.fillStyle = css(0x173c60); c.fillRect(-9, -9, 18, 18); const s = .19
    for (let i = -Math.ceil(SW / s); i <= SW / s; i++) for (let j = -Math.ceil(SD / s); j <= SD / s; j++) { const x = i * s * .866, z = (j + (i & 1) * .5) * s; for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; disc(c, x + Math.cos(a) * .085, z + Math.sin(a) * .085, .0034, css(0xe6b83a)) } petals(c, x, z, 14, .03, .074, .0088, css(0xeedfba)); petals(c, x, z, 14, .032, .069, .006, css(0xc9551c)); petals(c, x, z, 14, .036, .056, .0024, css(0xe9b13a)); disc(c, x, z, .031, css(0xeedfba)); disc(c, x, z, .0275, css(0x173c60)); petals(c, x, z, 8, .006, .025, .0042, css(0xe6b83a)); disc(c, x, z, .007, css(0xc9551c)); for (const e of [0, 1]) { const X = x + s * .29 * (e ? -1 : 1) * 1.99, Z = z; if (e) petals(c, X, Z, 4, .003, .016, .0044, css(0x4f8fae), .78) } }
    // Dye that crept through the cracked wax.
    for (let i = 0; i < 160; i++) { let x = r.range(-SW / 2, SW / 2), z = r.range(-SD / 2, SD / 2), a = r() * TAU; const P = [[x, z]]; for (let k = 0; k < 7; k++) { a += r.range(-.7, .7); x += Math.cos(a) * .011; z += Math.sin(a) * .011; P.push([x, z]) } path(c, P); c.lineWidth = .0005; c.strokeStyle = css(0x0f2a48, .7); c.stroke() } } },
  linen: { cloth: { drop: .28, deep: .024, folds: 21 }, base: ['legs', 0x4a3524], fine: 'linen', o: { tile: 26, bump: .75, grit: .55, gloss: .2, lift: .0024 }, draw: (b, t) => { const { c, h, W, D, SW, SD } = b, red = t.id === 'russia'; creases(b, .9, { wave: .2 }); c.fillStyle = css(red ? 0xcfc6b4 : 0xc9bda4); c.fillRect(-9, -9, 18, 18); mottle(c, SW, SD, { f: 2, amount: .12, seed: 3, dark: 0x8a7654 })
    const ink = css(red ? 0x9a2422 : 0x3c4f72), a = W / 2 - .03, d = D / 2 - .03, line = (e, w) => { c.strokeStyle = ink; c.lineWidth = w; c.strokeRect(-a + e, -d + e, 2 * (a - e), 2 * (d - e)) }
    if (!red) { line(0, .006); line(.012, .002); line(-.06, .002); line(-.09, .008); return }
    // Cross-stitch, one little x per thread crossing.
    const k = .0028, art = ['...#.......#...', '..###.....###..', '.##.##...##.##.', '##...##.##...##', '#..#..###..#..#', '..###..#..###..', '.#####.#.#####.', '..###..#..###..', '#..#..###..#..#', '##...##.##...##', '.##.##...##.##.', '..###.....###..', '...#.......#...'], n = 15, x = (X, Z) => { c.moveTo(X - k * .42, Z - k * .42); c.lineTo(X + k * .42, Z + k * .42); c.moveTo(X + k * .42, Z - k * .42); c.lineTo(X - k * .42, Z + k * .42) }
    c.strokeStyle = ink; c.lineWidth = k * .34; c.beginPath(); for (const [L, turn] of [[a, 0], [d, 1]]) for (const e of [-1, 1]) { const O = (turn ? a : d) * e, N = Math.floor((L * 2 - .075) / k / 2); for (let i = -N; i <= N; i++) { for (let j = 0; j < 13; j++) if (art[j][mod(i, n)] === '#') { const p = i * k, q = O - e * (j - 6) * k; turn ? x(q, p) : x(p, q) } for (const j of [-10, 10]) { const p = i * k, q = O + j * k; if (mod(i, 4) < 3) turn ? x(q, p) : x(p, q) } } } c.stroke() } },
  cloth: { cloth: { drop: .32, deep: .026, folds: 19 }, base: ['legs', 0x3a2818], fine: 'linen', o: { tile: 24, bump: .8, grit: .55, gloss: .2, lift: .0024 }, draw: b => { const { c, h, W, D, SW, SD, r } = b; creases(b, .88, { wave: .18 }); c.fillStyle = css(0xbfae8c); c.fillRect(-9, -9, 18, 18); mottle(c, SW, SD, { f: 2.4, amount: .16, seed: 5, dark: 0x6f5632 })
    // The runner: wine red velvet worked in gold.
    const z = -.03, w = .25; c.fillStyle = css(0x5c1018); c.fillRect(-SW / 2, z - w, SW, 2 * w); mottle(c, SW, 2 * w, { f: 0, amount: 0 }); h.fillStyle = relief(.8, .82); h.fillRect(-SW / 2, z - w, SW, 2 * w)
    const both = (f, g = relief(1, .42, .8)) => { f(c, css(0xb98f3e)); f(h, g) }
    for (const e of [-1, 1]) { both((k, s) => { k.fillStyle = s; k.fillRect(-SW / 2, z + e * (w - .008) - .003, SW, .006); k.fillRect(-SW / 2, z + e * (w - .062) - .0012, SW, .0024) }); for (let i = -Math.ceil(SW / .07); i < SW / .07; i++) { const x = i * .07; both((k, s) => { star(k, x, z + e * (w - .036), .016, .006, 4); k.fillStyle = s; k.fill() }); both((k, s) => { k.strokeStyle = s; k.lineWidth = .0014; k.beginPath(); k.arc(x + .035, z + e * (w - .036), .013, 0, 7); k.stroke() }) } }
    for (let i = -Math.ceil(SW / .15); i < SW / .15; i++) for (let j = -1; j <= 1; j++) { const x = (i + (j & 1) * .5) * .15, y = z + j * .115; both((k, s) => { k.strokeStyle = s; k.lineWidth = .0016; k.beginPath(); k.moveTo(x - .075, y); k.quadraticCurveTo(x - .03, y - .05, x, y - .062); k.quadraticCurveTo(x + .03, y - .05, x + .075, y); k.quadraticCurveTo(x + .03, y + .05, x, y + .062); k.quadraticCurveTo(x - .03, y + .05, x - .075, y); k.stroke(); petals(k, x, y, 6, .003, .021, .0052, s); k.fillStyle = s; k.fillRect(x - .0008, y - .045, .0016, .09) }); disc(c, x, y, .0042, css(0x7a1820)) } } },
  damask: { cloth: { drop: .32, deep: .026, folds: 21 }, base: ['legs', 0x3a2818], fine: 'linen', o: { tile: 40, bump: .32, grit: .24, gloss: .2, lift: .0022 }, draw: b => { const { c, h, W, D, SW, SD } = b; creases(b, .78, { wave: .16 }); c.fillStyle = css(0xc4beb2); c.fillRect(-9, -9, 18, 18)
    const s = .15, pale = css(0xddd8cc, .85), g = relief(.62, .46)
    for (let i = -Math.ceil(SW / s); i <= SW / s; i++) for (let j = -Math.ceil(SD / s / 1.2); j <= SD / s / 1.2; j++) { const x = (i + (j & 1) * .5) * s, z = j * s * .62; for (const [k, f] of [[c, pale], [h, g]]) { k.strokeStyle = f; k.lineWidth = .0034; k.beginPath(); k.moveTo(x, z - .09); k.bezierCurveTo(x + .07, z - .05, x + .07, z + .05, x, z + .09); k.bezierCurveTo(x - .07, z + .05, x - .07, z - .05, x, z - .09); k.stroke(); petals(k, x, z, 8, .006, .036, .0068, f); petals(k, x, z, 8, .038, .047, .0038, f, .39); disc(k, x, z, .005, f); for (const e of [-1, 1]) petals(k, x, z + e * .062, 3, .001, .017, .0042, f, e * Math.PI / 2 - 1.05 * 0) } } } },
  oilcloth: { cloth: { drop: .2, deep: .012, folds: 13 }, base: ['legs', 0x3a3028], fine: 'linen', o: { tile: 22, bump: .2, grit: .2, gloss: .3, lift: .003 }, draw: b => { const { c, h, W, D, SW, SD, r } = b, s = .034; creases(b, .4, { wave: .3 }); c.fillStyle = css(0xc9c2b2); c.fillRect(-9, -9, 18, 18); c.fillStyle = css(0x8e3a34, .52); for (let x = -Math.ceil(SW / 2 / s / 2) * s * 2; x < SW / 2; x += 2 * s) c.fillRect(x, -SD / 2, s, SD); for (let z = -Math.ceil(SD / 2 / s / 2) * s * 2; z < SD / 2; z += 2 * s) c.fillRect(-SW / 2, z, SW, s)
    mottle(c, W, D, { f: 3, amount: .34, seed: 9, dark: 0x5a5040, pale: 0xe6e0d0 })
    // Cracks where it was folded for years.
    for (const x of [-W / 4, W / 4, 0]) for (let i = 0; i < 40; i++) { const z = r.range(-SD / 2, SD / 2), l = r.range(.006, .03), q = x + r.range(-.003, .003); for (const [k, f, w] of [[c, css(0x6f6654, .6), .0008], [h, relief(.2, .9), .0014]]) { path(k, [[q, z], [q + r.range(-.004, .004), z + l]]); k.strokeStyle = f; k.lineWidth = w; k.stroke() } } } }
}
function metalEdge({ c, h, W, D, SW, SD }, tint) {
  // The band that wraps the rim, ribbed along its length.
  for (const [k, f, dark] of [[c, css(tint), css(shade(tint, .72))], [h, relief(.6, .36, .55), relief(.35, .4, .55)]]) { const e = .0015, q = SW; k.fillStyle = f; k.fillRect(-q, -SD, 2 * q, SD - D / 2 + e); k.fillRect(-q, D / 2 - e, 2 * q, SD); k.fillRect(-q, -SD, q - W / 2 + e, 2 * SD); k.fillRect(W / 2 - e, -SD, q, 2 * SD); k.strokeStyle = dark; k.lineWidth = .0014; for (const d of [.011, .016, .021]) k.strokeRect(-W / 2 - d, -D / 2 - d, W + 2 * d, D + 2 * d) }
}

export function buildTop(t, { W, D, cz }, aniso) {
  const T = tops[t.room.top], r = stream(t.year * 7 + 40013), S = new Shell(), margin = T.cloth ? T.cloth.drop + .02 : T.form.t + .02, SW = W + 2 * margin, SD = D + 2 * margin
  const X = 2048, px = X / SW, H = Math.round(SD * px), c = canvas(X, H), h = canvas(X / 2, H >> 1)
  c.setTransform(px, 0, 0, px, X / 2, H / 2); h.setTransform(px / 2, 0, 0, px / 2, X / 4, H / 4); c.lineJoin = h.lineJoin = 'round'
  h.fillStyle = relief(.5, .62); h.fillRect(-9, -9, 18, 18)
  T.draw({ c, h, W, D, SW, SD, r }, t)
  if (T.cloth) drape(S, W, D, cz, { seed: t.year % 97 + 3, ...T.cloth }); else slab(S, W, D, cz, { seed: t.year % 89 + 3, ...T.form })
  base(S, T.cloth ? W - .06 : W, T.cloth ? D - .06 : D, cz, T.base[0], T.base[1], T.cloth ? -.02 : -.0014 - T.form.t + .004)
  const map = new CanvasTexture(c.canvas), aux = new CanvasTexture(h.canvas), d = detail(T.fine), fine = new DataTexture(d.data, d.size, d.size, RGBAFormat, UnsignedByteType)
  map.colorSpace = SRGBColorSpace; aux.colorSpace = NoColorSpace; fine.wrapS = fine.wrapT = RepeatWrapping
  for (const x of [map, aux, fine]) { x.anisotropy = aniso; x.generateMipmaps = true; x.minFilter = LinearMipmapLinearFilter; x.magFilter = LinearFilter; x.needsUpdate = true }
  return { geometry: S.geometry(), map, aux, fine, span: [SW, SD], o: T.o, soft: !!T.cloth, dispose() { this.geometry.dispose(); map.dispose(); aux.dispose(); fine.dispose() } }
}
