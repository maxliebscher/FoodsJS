import { Matrix4, Vector3, Euler, BufferGeometry, BufferAttribute } from 'three'
import { TAU, clamp, mix, noise, rgb, stream } from './math.js'
import { skinIndex } from './skins.js'

const grids = { near: 1, mid: .62, far: .36 }
/** Collects sheets of vertices for one dish. Lengths are metres, +Y is up. */
export class Mesher {
  constructor({ seed = 1, detail = 'near' } = {}) {
    if (!grids[detail]) throw new RangeError('Unknown detail ' + detail)
    this.k = grids[detail]
    this.r = stream(seed)
    this.body = bank()
    this.glass = bank()
    this.stack = [new Matrix4()]
    this.items = []
    this.item('ware', 'ware', () => {}, true)
  }
  /** Everything emitted inside belongs to one part that ages and cooks together. */
  item(name, stuff, fn, open = false) {
    let index = this.items.findIndex(i => i.name === name)
    if (index < 0) index = this.items.push({ name, stuff, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }) - 1
    const last = this.current
    this.current = index
    fn(this)
    if (!open) this.current = last
    return index
  }
  /** An unnamed copy: the same part name, but its own slot and so its own pace. */
  piece(name, stuff, fn) {
    const last = this.current
    this.current = this.items.push({ name, stuff, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }) - 1
    fn(this)
    this.current = last
  }
  at(p, turn, fn) {
    if (typeof turn === 'function') { fn = turn; turn = {} }
    const { rx = 0, ry = 0, rz = 0, s = 1 } = turn
    const m = new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ'))
    m.scale(Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s)).setPosition(...p)
    this.stack.push(this.stack.at(-1).clone().multiply(m))
    fn(this)
    this.stack.pop()
  }
  /** Rotate the local +Y axis onto a direction. */
  along(p, dir, fn, roll = 0) {
    const y = new Vector3(...dir).normalize(), x = new Vector3(1, 0, 0)
    if (Math.abs(y.x) > .9) x.set(0, 0, 1)
    const z = x.clone().cross(y).normalize(); x.copy(y).cross(z)
    const m = new Matrix4().makeBasis(x, y, z).setPosition(...p)
    if (roll) m.multiply(new Matrix4().makeRotationY(roll))
    this.stack.push(this.stack.at(-1).clone().multiply(m))
    fn(this)
    this.stack.pop()
  }
  /** Takes a point of the dish back into the current frame, for the tint of a cut face. */
  local() {
    const back = this.stack.at(-1).clone().invert(), p = new Vector3()
    return (x, y, z) => p.set(x, y, z).applyMatrix4(back)
  }
  /**
   * Everything drawn inside is cut off flat at `p`, on the side `dir` points to.
   * The cut face takes `skin` and `tint`, a colour or fn(x, y, z) in metres of the dish.
   */
  cut(p, dir, { skin = 'crumb', tint = 0xe9d3a4, heat = .1 }, fn) {
    const M = this.stack.at(-1), n = new Vector3(...dir).transformDirection(M), last = this.knife
    this.knife = { p: new Vector3(...p).applyMatrix4(M), n, skin: skinIndex[skin], tint, heat }
    fn(this)
    this.knife = last
  }
  /**
   * The only primitive. f(u, v) returns a point and may add a fourth value,
   * the exposure to heat. `wrap` welds u. tint is a colour or fn(u, v, p).
   */
  sheet({ nu = 24, nv = 12, f, skin = 'crumb', tint = 0xffffff, heat = .5, wrap = true, grain = 1, glass = false, flip = false }) {
    if (!(skin in skinIndex)) throw new RangeError('Unknown skin ' + skin)
    const fine = nu * nv > 90 ? this.k : Math.max(.6, this.k)
    nu = Math.max(wrap ? 5 : 1, Math.round(nu * fine)); nv = Math.max(1, Math.round(nv * fine))
    const b = glass ? this.glass : this.body, cols = nu + 1, count = cols * (nv + 1), first = b.position.length / 3
    const p = new Float32Array(count * 3), n = new Float32Array(count * 3), M = this.stack.at(-1).elements, r = this.r
    const off = [r() * 9, r() * 9, r() * 9], g = Array.isArray(grain) ? grain : [grain, grain, grain], it = this.items[this.current]
    const flatTint = typeof tint !== 'function' && rgb(tint), knife = this.knife, gone = knife && new Uint8Array(count), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
    let i = 0, kept = !knife
    for (let y = 0; y <= nv; y++) for (let x = 0; x <= nu; x++, i++) {
      const u = wrap && x === nu ? 0 : x / nu, v = y / nv, q = f(u, v), h = q[3] ?? (typeof heat === 'function' ? heat(u, v, q) : heat)
      let X = M[0] * q[0] + M[4] * q[1] + M[8] * q[2] + M[12], Y = M[1] * q[0] + M[5] * q[1] + M[9] * q[2] + M[13], Z = M[2] * q[0] + M[6] * q[1] + M[10] * q[2] + M[14]
      if (knife) {
        const { p: a, n: d } = knife, over = (X - a.x) * d.x + (Y - a.y) * d.y + (Z - a.z) * d.z
        if (over > 0) { X -= d.x * over; Y -= d.y * over; Z -= d.z * over; gone[i] = 1 } else kept = true
      }
      p[i * 3] = X; p[i * 3 + 1] = Y; p[i * 3 + 2] = Z
      const c = flatTint || rgb(tint(u, v, q))
      b.position.push(X, Y, Z)
      b.local.push(q[0] * g[0] + off[0], q[1] * g[1] + off[1], q[2] * g[2] + off[2])
      b.food.push(this.current, skinIndex[skin], h)
      b.tint.push(clamp(c[0]) * 255, clamp(c[1]) * 255, clamp(c[2]) * 255, 255)
      if (X < lo[0]) lo[0] = X; if (Y < lo[1]) lo[1] = Y; if (Z < lo[2]) lo[2] = Z
      if (X > hi[0]) hi[0] = X; if (Y > hi[1]) hi[1] = Y; if (Z > hi[2]) hi[2] = Z
    }
    // Pieces entirely behind the knife are taken away.
    if (!kept) { for (const key of ['position', 'local', 'food']) b[key].length -= count * 3; b.tint.length -= count * 4; return }
    for (let c = 0; c < 3; c++) { it.lo[c] = Math.min(it.lo[c], lo[c]); it.hi[c] = Math.max(it.hi[c], hi[c]) }
    const face2 = knife && new Int32Array(count)
    let caps = 0
    const face = (a, c, d) => {
      a *= 3; c *= 3; d *= 3
      const ux = p[c] - p[a], uy = p[c + 1] - p[a + 1], uz = p[c + 2] - p[a + 2], vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2]
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
      if (nx * nx + ny * ny + nz * nz < 1e-22) return
      // The cut face has vertices of its own, so its edge stays sharp.
      if (knife && gone[a / 3] && gone[c / 3] && gone[d / 3]) { for (const j of [a / 3, c / 3, d / 3]) b.index.push(first + count + (face2[j] ||= ++caps) - 1); return }
      for (const j of [a, c, d]) { n[j] += nx; n[j + 1] += ny; n[j + 2] += nz }
      b.index.push(first + a / 3, first + c / 3, first + d / 3)
    }
    for (let y = 0; y < nv; y++) for (let x = 0; x < nu; x++) {
      const a = y * cols + x
      if (flip) { face(a, a + cols, a + 1); face(a + 1, a + cols, a + cols + 1) } else { face(a, a + 1, a + cols); face(a + 1, a + cols + 1, a + cols) }
    }
    if (wrap) for (let y = 0; y <= nv; y++) {
      const a = y * cols * 3, e = a + nu * 3
      for (let c = 0; c < 3; c++) n[a + c] = n[e + c] = n[a + c] + n[e + c]
    }
    // Collapsed rows are poles. They share one normal.
    for (const y of [0, nv]) {
      const a = y * cols * 3
      if (Math.hypot(p[a] - p[a + 3], p[a + 1] - p[a + 4], p[a + 2] - p[a + 5]) > 1e-7 || cols < 4) continue
      const s = [0, 0, 0]
      for (let x = 0; x < cols; x++) for (let c = 0; c < 3; c++) s[c] += n[a + x * 3 + c]
      for (let x = 0; x < cols; x++) for (let c = 0; c < 3; c++) n[a + x * 3 + c] = s[c]
    }
    for (let j = 0; j < count; j++) {
      const l = Math.hypot(n[j * 3], n[j * 3 + 1], n[j * 3 + 2]) || 1
      b.normal.push(n[j * 3] / l, n[j * 3 + 1] / l, n[j * 3 + 2] / l)
    }
    if (caps) {
      const own = []
      for (let j = 0; j < count; j++) if (face2[j]) own[face2[j] - 1] = j
      for (const j of own) {
        const [X, Y, Z] = p.subarray(j * 3, j * 3 + 3), c = rgb(typeof knife.tint === 'function' ? knife.tint(X, Y, Z) : knife.tint)
        b.position.push(X, Y, Z); b.normal.push(knife.n.x, knife.n.y, knife.n.z); b.local.push(X + off[0], Y + off[1], Z + off[2])
        b.food.push(this.current, knife.skin, knife.heat); b.tint.push(clamp(c[0]) * 255, clamp(c[1]) * 255, clamp(c[2]) * 255, 255)
      }
    }
  }

  // ---- Shapes ---------------------------------------------------------------
  /** Rounded body. pow 2 = ellipsoid, higher = boxier. foot flattens the underside. */
  ball(size, { warp = .05, freq = 1.6, pow = 2, foot = 0, seg = 28, shape, ...o } = {}) {
    const [a, b, c] = Array.isArray(size) ? size : [size, size, size], s = this.r() * 90, e = 2 / pow
    const sp = x => Math.sign(x) * Math.abs(x) ** e
    this.sheet({
      nu: seg, nv: Math.ceil(seg * .6), ...o,
      f: (u, v) => {
        const t = u * TAU, h = v * Math.PI, x = sp(Math.sin(h)) * sp(Math.cos(t)), y = sp(Math.cos(h)), z = sp(Math.sin(h)) * sp(Math.sin(t))
        let k = 1 + warp * noise(x * freq + s, y * freq, z * freq)
        let q = [x * a * k, y * b * k, z * c * k]
        if (shape) q = shape(q, u, v)
        if (foot && q[1] < -b * (1 - foot)) q[1] = -b * (1 - foot) + (q[1] + b * (1 - foot)) * .08
        return q
      }
    })
  }
  /** Turned profile [[radius, y], ...], smoothed unless hard. */
  lathe(profile, { hard = false, seg = 48, wobble = 0, steps = 5, a0 = 0, a1 = TAU, ...o } = {}) {
    const s = this.r() * 90, P = hard ? profile : curve(profile.map(q => [q[0], q[1], 0]), (profile.length - 1) * steps), N = P.length - 1
    this.sheet({
      nu: Math.round(seg * (a1 - a0) / TAU), nv: N, wrap: a1 - a0 > TAU - .001, flip: true, ...o,
      f: (u, v) => {
        const i = Math.min(N - 1, Math.floor(v * N)), k = v * N - i, t = mix(a0, a1, u)
        const w = wobble ? 1 + wobble * noise(Math.cos(t) * 1.3 + s, Math.sin(t) * 1.3, v * 3) : 1
        const R = Math.max(0, mix(P[i][0], P[i + 1][0], k)) * w
        return [Math.cos(t) * R, mix(P[i][1], P[i + 1][1], k), Math.sin(t) * R]
      }
    })
  }
  /** Sweep along points. radius is a number or fn(v). section(u) scales the ring. */
  tube(points, radius, { seg = 12, steps = 6, section, caps = true, twist = 0, squash = 1, closed = false, ...o } = {}) {
    const P = curve(points, (points.length - 1) * steps, closed), N = P.length - 1, frames = []
    let up = new Vector3(0, 1, 0)
    for (let i = 0; i <= N; i++) {
      const a = P[closed ? (i - 1 + N) % N : Math.max(0, i - 1)], b = P[closed ? (i + 1) % N : Math.min(N, i + 1)]
      const t = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      if (Math.abs(up.dot(t)) > .95) up.set(t.z, t.x, t.y)
      const x = new Vector3().crossVectors(up, t).normalize(), y = new Vector3().crossVectors(t, x)
      up = y.clone()
      frames.push([x, y])
    }
    const R = typeof radius === 'function' ? radius : () => radius, cap = caps && !closed ? (seg > 11 ? 4 : 2) : 0, rows = N + 2 * cap
    this.sheet({
      nu: seg, nv: rows, ...o,
      f: (u, v) => {
        // The first and last rows round off into poles.
        let k = 1, w = v, reach = 0
        if (cap) { const e = cap / rows; w = clamp((v - e) / (1 - 2 * e)); const a = v < e ? 1 - v / e : v > 1 - e ? 1 - (1 - v) / e : 0; k = Math.cos(a * Math.PI / 2); reach = Math.sin(a * Math.PI / 2) * (v < e ? -1 : 1) }
        const i = Math.min(N - 1, Math.floor(w * N)), m = w * N - i, t = u * TAU + twist * w, [x, y] = frames[i], [x2, y2] = frames[i + 1]
        const r = R(w) * k * (section ? section(u, w) : 1), c = Math.cos(t) * r, s = Math.sin(t) * r * squash
        const q = [0, 0, 0], ax = ['x', 'y', 'z']
        const push = reach * R(w) * .7, d = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1], P[i + 1][2] - P[i][2]], L = Math.hypot(...d) || 1
        for (let j = 0; j < 3; j++) q[j] = mix(P[i][j], P[i + 1][j], m) + mix(x[ax[j]], x2[ax[j]], m) * c + mix(y[ax[j]], y2[ax[j]], m) * s + d[j] / L * push
        return q
      }
    })
  }
  /**
   * Flat piece with a rounded rim: slices, patties, discs, boards.
   * Origin is the underside. outline(t) gives a radius or [x, z] for t in 0..1.
   */
  puck({ outline, r = .03, h = .01, bevel = .3, dome = 0, top = {}, side = {}, bottom, seg = 36, rough = 0, bend = 0, inner = 5 }) {
    const s = this.r() * 90, b = Math.min(h * .5, h * bevel)
    const O = t => { const q = outline ? outline(t) : r; return Array.isArray(q) ? q : [Math.cos(t * TAU) * q, Math.sin(t * TAU) * q] }
    const ripple = (x, z) => (rough ? rough * noise(x * 90 + s, z * 90, 4) : 0) + (bend ? bend * (x * x + z * z) + bend * .006 * noise(x * 30 + s, z * 30, 1) : 0)
    const lift = (k, x, z) => dome * (1 - k * k) + ripple(x, z)
    const inset = t => { const [x, z] = O(t), l = Math.hypot(x, z) || 1; return [x * (1 - b / l), z * (1 - b / l)] }
    this.sheet({ nu: seg, nv: inner, heat: .8, ...top, f: (u, v) => { const [x, z] = inset(u), X = x * v, Z = z * v; return [X, h + lift(v, X, Z), Z] } })
    this.sheet({
      nu: seg, nv: 6, heat: .6, ...side,
      f: (u, v) => {
        const [x, z] = O(u), l = Math.hypot(x, z) || 1, a = clamp(v * 3) * Math.PI / 2, c = clamp(v * 3 - 2) * Math.PI / 2
        const k = 1 - (b * (1 - Math.sin(a) + 1 - Math.cos(c))) / l
        return [x * k, h - b * (1 - Math.cos(a)) - (h - 2 * b) * clamp(v * 3 - 1) - b * Math.sin(c) + ripple(x * k, z * k), z * k]
      }
    })
    if (bottom !== false) this.sheet({ nu: seg, nv: Math.min(inner, 3), heat: .5, ...side, ...top, ...bottom, f: (u, v) => { const [x, z] = inset(u), X = x * (1 - v), Z = z * (1 - v); return [X, ripple(X, Z), Z] } })
  }
  /** Rectangular block with soft edges, origin at the centre of its underside. */
  block([w, h, d], { round = .12, warp = .01, foot = 0, ...o } = {}) {
    this.at([0, h / 2, 0], () => this.ball([w / 2, h / 2, d / 2], { pow: mix(26, 4, clamp(round * 2)), warp, foot, seg: 32, ...o }))
  }
  /** One leaf from the origin along +X, face up. */
  leaf({ len = .05, wid = .02, curl = .3, ruffle = 0, waves = 5, fold = .15, tip = 1, lobes = 0, nu = 8, nv = 12, ...o } = {}) {
    const s = this.r() * 90
    // A ruffle needs enough rows to read as a curve.
    if (ruffle) { nu = Math.max(nu, 12); nv = Math.max(nv, Math.ceil(waves * 9)) }
    this.sheet({
      nu, nv, wrap: false, skin: 'leaf', ...o,
      f: (u, v) => {
        const e = u * 2 - 1, w = Math.sin(Math.PI * Math.min(1, v ** (.55 + .25 * tip) * .97 + .03)) ** .8 * (1 + lobes * Math.cos(v * TAU * 3.5)), a = curl * v
        const edge = ruffle * e * e * Math.sin(v * waves * TAU + s + e) * (.3 + v)
        return [Math.cos(a) * len * v + edge * .3, Math.sin(a) * len * v + Math.abs(e) * wid * w * fold + edge + ruffle * .2 * noise(v * 4 + s, e * 2, 1), e * wid * w]
      }
    })
  }
  /**
   * Lets pieces fall onto a growing height field, so a heap looks heaped.
   * put(i, { x, y, z, a }) draws one piece whose rest radius is `size`.
   */
  heap(count, { r = .05, size = .01, floor = () => 0, tall = 1, tries = 7, seed }, put) {
    const N = 30, H = new Float32Array(N * N), R = seed ? stream(seed) : this.r, span = r * 1.15, cell = 2 * span / N
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = floor((i + .5) * cell - span, (j + .5) * cell - span)
    for (let i = 0; i < count; i++) {
      const sz = typeof size === 'function' ? size(i) : size
      let best
      for (let k = 0; k < tries; k++) {
        const a = R() * TAU, d = Math.sqrt(R()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d
        let y = -1e9
        each(H, N, span, cell, x, z, sz * .85, (j, dd) => { y = Math.max(y, H[j] + Math.sqrt(Math.max(0, sz * sz - dd)) * .8) })
        const cost = y + tall * d * .25
        if (!best || cost < best.cost) best = { x, y, z, cost }
      }
      each(H, N, span, cell, best.x, best.z, sz, (j, dd) => { H[j] = Math.max(H[j], best.y + Math.sqrt(Math.max(0, sz * sz - dd)) * .75) })
      put(i, { x: best.x, y: best.y, z: best.z, a: R() * TAU })
    }
  }

  // ---- Result ---------------------------------------------------------------
  /** Height-field occlusion: cheap, and it seats every pea in its bowl. Seen from above, so tall and hanging things want less of it. */
  occlude(strength = 1) {
    const { position: p, normal: n, tint, index } = this.body, N = 96, H = new Float32Array(N * N).fill(0)
    let span = .001
    for (let i = 0; i < p.length; i += 3) span = Math.max(span, Math.abs(p[i]), Math.abs(p[i + 2]))
    const s = (N - 1) / (2 * span), ix = v => clamp(Math.round((v + span) * s), 0, N - 1)
    for (let i = 0; i < p.length; i += 3) { const j = ix(p[i + 2]) * N + ix(p[i]); if (p[i + 1] > H[j]) H[j] = p[i + 1] }
    const height = (x, z) => {
      const a = clamp((x + span) * s, 0, N - 1.001), b = clamp((z + span) * s, 0, N - 1.001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = j * N + i
      return mix(mix(H[k], H[k + 1], u), mix(H[k + N], H[k + N + 1], u), v)
    }
    const dirs = Array.from({ length: 8 }, (_, i) => [Math.cos(i / 8 * TAU), Math.sin(i / 8 * TAU)])
    for (let i = 0, k = 3; i < p.length; i += 3, k += 4) {
      let sum = 0
      for (const [dx, dz] of dirs) {
        let top = 0
        for (const d of [1.6, 3.4, 7, 13]) {
          const x = p[i] + dx * d / s, z = p[i + 2] + dz * d / s
          if (Math.abs(x) > span || Math.abs(z) > span) break
          const rise = (height(x, z) - p[i + 1]) * s / d
          if (rise > top) top = rise
        }
        sum += top / Math.sqrt(1 + top * top)
      }
      const under = clamp(.5 + .5 * n[i + 1]), low = clamp(p[i + 1] * s / 5)
      tint[k] = 255 * clamp((1 - .82 * sum / 8) * mix(mix(.3, .8, low), 1, under), .06, 1)
    }
    // Three rounds of averaging along edges hide the raster.
    const count = p.length / 3, sum = new Float32Array(count), near = new Uint16Array(count)
    for (let round = 0; round < 3; round++) {
      sum.fill(0); near.fill(0)
      for (let i = 0; i < index.length; i += 3) for (let e = 0; e < 3; e++) { const a = index[i + e], b = index[i + (e + 1) % 3]; sum[a] += tint[b * 4 + 3]; sum[b] += tint[a * 4 + 3]; near[a]++; near[b]++ }
      for (let i = 0; i < count; i++) if (near[i]) tint[i * 4 + 3] = tint[i * 4 + 3] * .4 + sum[i] / near[i] * .6
    }
    // Light bounces between pale surfaces: rice, cream and porcelain stay white in their own shade.
    for (let k = 0; k < tint.length; k += 4) {
      const a = tint[k + 3] / 255, w = Math.pow((.3 * tint[k] + .59 * tint[k + 1] + .11 * tint[k + 2]) / 255, 2.2)
      tint[k + 3] = 255 * mix(1, clamp(Math.max(a, ((a * (2.0404 * w - .3324) - 4.7951 * w + .6417) * a + 2.7552 * w + .6903) * a)), strength)
    }
  }
  geometry(bankName, slots) {
    const b = this[bankName]
    return b.position.length ? toGeometry({ ...b, food: b.food.map((v, i) => i % 3 ? v : slots[v]) }) : null
  }
}
/** Flat lists to a geometry. Colours are bytes. */
export function toGeometry(b) {
  const g = new BufferGeometry()
  for (const name of ['position', 'normal', 'local', 'food']) g.setAttribute(name, new BufferAttribute(new Float32Array(b[name]), 3))
  g.setAttribute('tint', new BufferAttribute(new Uint8Array(b.tint.map(Math.round)), 4, true))
  g.setIndex(new BufferAttribute(new Uint32Array(b.index), 1))
  g.computeBoundingBox(); g.computeBoundingSphere()
  return g
}
const bank = () => ({ position: [], normal: [], local: [], food: [], tint: [], index: [] })
function each(H, N, span, cell, x, z, r, fn) {
  let hit = false
  const a = Math.max(0, Math.floor((x - r + span) / cell)), b = Math.min(N - 1, Math.floor((x + r + span) / cell))
  const c = Math.max(0, Math.floor((z - r + span) / cell)), d = Math.min(N - 1, Math.floor((z + r + span) / cell))
  for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
    const X = (i + .5) * cell - span - x, Z = (j + .5) * cell - span - z, q = X * X + Z * Z
    if (q <= r * r) { fn(j * N + i, q); hit = true }
  }
  // Pieces finer than a cell still rest on the nearest one.
  if (!hit) fn(clamp(Math.floor((z + span) / cell), 0, N - 1) * N + clamp(Math.floor((x + span) / cell), 0, N - 1), 0)
}
/** Catmull-Rom through the points. */
export function curve(P, n, closed = false) {
  const out = [], L = P.length, get = i => closed ? P[(i + L) % L] : P[clamp(i, 0, L - 1)], S = closed ? L : L - 1
  for (let i = 0; i <= n; i++) {
    const t = i / n * S, k = Math.min(S - 1, Math.floor(t)), f = t - k, [a, b, c, d] = [get(k - 1), get(k), get(k + 1), get(k + 2)]
    out.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f ** 3)))
  }
  return out
}
