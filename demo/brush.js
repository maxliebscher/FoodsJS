// Painting tools for tops and backdrops. Everything is drawn in metres on canvases made here, no image files.
import { clamp, mix, noise, rgb, shade, stream } from '../src/math.js'

export const css = (c, a = 1) => { const q = rgb(c); return `rgba(${Math.round(clamp(q[0]) * 255)},${Math.round(clamp(q[1]) * 255)},${Math.round(clamp(q[2]) * 255)},${a})` }
export const canvas = (w, h) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e.getContext('2d', { willReadFrequently: true }) }
/** Closed or open line through points, optionally smoothed. */
export function path(c, P, closed = false, soft = false) {
  c.beginPath(); c.moveTo(...P[0])
  if (soft) { for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); c.lineTo(...P.at(-1)) } else for (let i = 1; i < P.length; i++) c.lineTo(...P[i])
  if (closed) c.closePath()
}
export const disc = (c, x, y, r, fill, ry = r, turn = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, r, ry, turn, 0, 7); c.fill() }
export const blob = (c, x, y, r, col, a = 1, ry = r) => { c.save(); c.translate(x, y); c.scale(1, ry / r); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, css(col, a)); g.addColorStop(.5, css(col, a * .55)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore() }

const lut = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 })
export const lin = c => rgb(c).map(v => v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
/** Even disc of light, the way a lens spreads a point. Four premultiplied linear channels. */
function lens(src, w, h, R) {
  const n = Math.ceil(R), out = new Float32Array(src.length), sum = new Float32Array((w + 1) * 4 * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, j = (y * (w + 1) + x) * 4; for (let k = 0; k < 4; k++) sum[j + 4 + k] = sum[j + k] + src[i + k] }
  let area = 0; const half = []
  for (let d = -n; d <= n; d++) { const e = Math.floor(Math.sqrt(Math.max(0, R * R - d * d))); half.push(e); area += 2 * e + 1 }
  const full = Array.from({ length: h }, (_, y) => sum[(y * (w + 1) + w) * 4 + 3] > 0)
  for (let y = 0; y < h; y++) for (let d = -n; d <= n; d++) {
    const e = half[d + n], from = clamp(y + d, 0, h - 1), row = from * (w + 1); if (!full[from]) continue
    for (let x = 0; x < w; x++) {
      const a = (row + (x > e ? x - e : 0)) * 4, b = (row + (x + e + 1 < w ? x + e + 1 : w)) * 4, i = (y * w + x) * 4, f = (2 * e + 1) / (b - a) * 4 / area
      out[i] += (sum[b] - sum[a]) * f; out[i + 1] += (sum[b + 1] - sum[a + 1]) * f; out[i + 2] += (sum[b + 2] - sum[a + 2]) * f; out[i + 3] += (sum[b + 3] - sum[a + 3]) * f
    }
  }
  return out
}
/**
 * A backdrop out of focus, painted back to front in layers. x runs along the
 * wall, y is up, the floor is y0. Light is linear and may exceed white.
 */
export class Backdrop {
  constructor(seed, w = 960, h = 324, span = 6, y0 = -.76) { Object.assign(this, { w, h, span, y0, drop: 0, px: w / span, data: new Float32Array(w * h * 3), r: stream(seed) }); this.high = h / this.px }
  /** blur is the radius of the lens disc in metres. */
  layer(blur, draw, gain = 1) {
    const { w, h, px, span, high, y0, data } = this, s = Math.max(1, blur * px / 4.5), W = Math.ceil(w / s), H = Math.ceil(h / s), c = canvas(W, H), sx = W / span, sy = H / high
    c.setTransform(sx, 0, 0, -sy, W / 2, (y0 + high + this.drop) * sy); c.lineJoin = c.lineCap = 'round'
    draw(c, this.r)
    const raw = c.getImageData(0, 0, W, H).data, src = new Float32Array(W * H * 4)
    for (let i = 0; i < raw.length; i += 4) { const a = raw[i + 3] / 255; if (a) { src[i] = lut[raw[i]] * a * gain; src[i + 1] = lut[raw[i + 1]] * a * gain; src[i + 2] = lut[raw[i + 2]] * a * gain; src[i + 3] = a } }
    const q = blur * px / s > .6 ? lens(src, W, H, blur * px / s) : src
    if (W === w && H === h) { for (let i = 0, o = 0; i < q.length; i += 4, o += 3) { const a = q[i + 3]; if (a <= 0) continue; const k = 1 - a; data[o] = data[o] * k + q[i]; data[o + 1] = data[o + 1] * k + q[i + 1]; data[o + 2] = data[o + 2] * k + q[i + 2] } return this }
    const I = new Int32Array(w), U = new Float32Array(w)
    for (let x = 0; x < w; x++) { const u = clamp((x + .5) * W / w - .5, 0, W - 1); I[x] = Math.min(W - 2, Math.floor(u)); U[x] = u - I[x] }
    for (let y = 0, o = 0; y < h; y++) {
      const v = clamp((y + .5) * H / h - .5, 0, H - 1), j = Math.min(H - 2, Math.floor(v)), fv = v - j, row = j * W * 4, next = W * 4
      for (let x = 0; x < w; x++, o += 3) {
        const a = row + I[x] * 4, b = a + next, al = q[a + 3], bl = q[a + 7], cl = q[b + 3], dl = q[b + 7]; if (al + bl + cl + dl <= 0) continue
        const fu = U[x], A = (1 - fu) * (1 - fv), B = fu * (1 - fv), C = (1 - fu) * fv, D = fu * fv, k = 1 - (al * A + bl * B + cl * C + dl * D)
        data[o] = data[o] * k + q[a] * A + q[a + 4] * B + q[b] * C + q[b + 4] * D
        data[o + 1] = data[o + 1] * k + q[a + 1] * A + q[a + 5] * B + q[b + 1] * C + q[b + 5] * D
        data[o + 2] = data[o + 2] * k + q[a + 2] * A + q[a + 6] * B + q[b + 2] * C + q[b + 6] * D
      }
    }
    return this
  }
  /** Light falling on what is painted so far. fn(x, y) gives a factor or three. */
  shade(fn, nx = 120, ny = 41) {
    const { w, h, span, high, y0, data } = this, g = new Float32Array((nx + 1) * (ny + 1) * 3)
    for (let j = 0, o = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, o += 3) { const v = fn((i / nx - .5) * span, y0 + high * (1 - j / ny) + this.drop); if (typeof v === 'number') g[o] = g[o + 1] = g[o + 2] = v; else { g[o] = v[0]; g[o + 1] = v[1]; g[o + 2] = v[2] } }
    for (let y = 0, o = 0; y < h; y++) { const v = y / (h - 1) * ny, j = Math.min(ny - 1, Math.floor(v)), fv = v - j; for (let x = 0; x < w; x++) { const u = x / (w - 1) * nx, i = Math.min(nx - 1, Math.floor(u)), fu = u - i, a = (j * (nx + 1) + i) * 3, b = a + (nx + 1) * 3; for (let k = 0; k < 3; k++, o++) data[o] *= mix(mix(g[a + k], g[a + 3 + k], fu), mix(g[b + k], g[b + 3 + k], fu), fv) } }
    return this
  }
  /** A point of light seen by the lens: a flat disc with a slightly brighter rim. */
  light(x, y, r, color, power = 1) { if (r < .024) return this.add(x, y, .019, color, power * (.4 + r * 22), d => (1 - d * d) ** 2); return this.add(x, y, r, color, power, d => d < 1 ? (.72 + .4 * d ** 6) * clamp((1 - d) * r * this.px * .8) : 0) }
  /** Sun on water: short flat flashes, dense under the light, wider towards the shore. */
  glints(x, w, y, n, color, power = 1, reach = .4) { const r = this.r; for (let i = 0; i < n; i++) { const d = r() ** 1.3, R = .013 + .02 * d; this.add(x + (r() + r() + r() - 1.5) * w * (.35 + d), y - d * reach, R, color, power * r.range(.06, .42) * (1.1 - .5 * d), e => (1 - e * e) ** 2, .5) } return this }
  /** The sun through haze: no edge, only a core. */
  sun(x, y, r, color, power = 1) { return this.add(x, y, r * 1.5, color, power, d => { const k = clamp((1 - d) * 1.8); return k * k * (3 - 2 * k) }) }
  glow(x, y, r, color, power = 1) { return this.add(x, y, r, color, power, d => (1 - d) ** 2 * (1 + 3 * (1 - d) ** 6) * .5) }
  add(x, y, r, color, power, fall, flat = 1) {
    const { w, h, px, y0, high, data } = this, c = lin(color), X = (x + this.span / 2) * px, Y = (y0 + high + this.drop - y) * px, R = r * px, q = 1 / flat
    for (let j = Math.max(0, Math.floor(Y - R)); j <= Math.min(h - 1, Y + R); j++) for (let i = Math.max(0, Math.floor(X - R)); i <= Math.min(w - 1, X + R); i++) { const d = Math.hypot(i + .5 - X, (j + .5 - Y) * q) / R; if (d < 1) { const f = fall(d) * power, o = (j * w + i) * 3; data[o] += c[0] * f; data[o + 1] += c[1] * f; data[o + 2] += c[2] * f } }
    return this
  }
  at(x, y) { const i = clamp(Math.round((x / this.span + .5) * this.w), 0, this.w - 1), j = clamp(Math.round((this.y0 + this.high - y) * this.px), 0, this.h - 1), o = (j * this.w + i) * 3; return [this.data[o], this.data[o + 1], this.data[o + 2]] }
  /** Average light in a part of the wall, for reflections. */
  mean(x0, x1, a, b) { const s = [0, 0, 0]; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) { const q = this.at(mix(x0, x1, i / 11), mix(a, b, j / 7)); for (let k = 0; k < 3; k++) s[k] += q[k] / 96 } return s }
}

// ---- Fine structure ----------------------------------------------------------
/** A tile of cloth, wood or stone: slope in red and green, brightness in blue, gloss in alpha. */
const kept = {}, smooth = { stone: 1, clay: 1, smooth: 1 }
export const detail = kind => kept[kind] ??= weave(kind)
function weave(kind) {
  const N = kind in smooth ? 256 : 512, H = new Float32Array(N * N), T = new Float32Array(N * N).fill(.5), G = new Float32Array(N * N).fill(.5), r = stream(77)
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), set = f => { for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) f(x / N, y / N, i) }
  if (kind === 'linen' || kind === 'coarse') {
    const n = kind === 'linen' ? 48 : 26, a = many(n, () => r.range(.75, 1.2)), b = many(n, () => r.range(.75, 1.2)), k = many(n * n, () => r.range(.8, 1.15))
    set((u, v, i) => { const x = u * n, y = v * n, X = Math.floor(x), Y = Math.floor(y), fx = x - X - .5, fy = y - Y - .5, up = (X + Y) & 1, w = up ? a[X] : b[Y], across = up ? fx : fy, along = up ? fy : fx, round = Math.sqrt(Math.max(0, 1 - (across / .5 / Math.min(1.05, w)) ** 2)); H[i] = round * (.55 + .45 * Math.cos(along * Math.PI)) * w; T[i] = (.3 + .32 * H[i]) * k[Y * n + X] * (.85 + .15 * w) + .1; G[i] = .6 - .2 * H[i] })
  } else if (kind === 'pile') {
    const n = 40, k = many(n * n, () => [r.range(.8, 1.2), r.range(-.2, .2), r.range(-.2, .2)])
    set((u, v, i) => { const x = u * n, y = v * n * .5, Y = Math.floor(y), s = x + (Y & 1) * .5, X = ((Math.floor(s) % n) + n) % n, q = k[Y * n + X], fx = s - Math.floor(s) - .5, fy = y - Y - .5; H[i] = Math.max(0, 1 - (fx * fx + fy * fy) * 2.6) * q[0]; T[i] = .32 + .3 * H[i] * q[0]; G[i] = .55 })
  } else if (kind === 'rush') {
    const n = 34, a = many(n, () => r.range(.75, 1.2)), m = 6
    set((u, v, i) => { const x = u * n, X = Math.floor(x), fx = x - X - .5, w = .5 + .5 * Math.cos((v * m + (X & 1) * .5) * Math.PI * 2), fibre = noise(X * 3.7, v * 9, 2, 9); H[i] = Math.sqrt(Math.max(0, 1 - fx * fx * 3.6)) * (.78 + .22 * w); T[i] = (.26 + .3 * H[i]) * a[X] * (1 + .16 * fibre); G[i] = .6 - .25 * H[i] })
  } else if (kind === 'wood') {
    const L = many(N, () => r()), rough = y => { let s = 0; for (let k = -2; k < 3; k++) s += L[(y + k + N) % N]; return s / 5 }
    set((u, v, i) => { const y = Math.round(v * N), warp = noise(u * 3, v * 5, 1, 15) * 7, f = rough((Math.round(y + warp) + N) % N), g = noise(u * 5, v * 85, 4, 85), pore = Math.max(0, noise(u * 7, v * 120, 9, 840) - .28) * 2.2; H[i] = .5 + .24 * (f - .5) + .16 * g - pore; T[i] = .5 + .5 * (f - .5) + .16 * g - .7 * pore; G[i] = .5 + .4 * pore })
  } else if (kind === 'steel') {
    const L = many(N, () => r()); set((u, v, i) => { const y = Math.round(v * N) % N; H[i] = .3 * L[y] + .12 * noise(u * 3, v * 60, 1, 60); T[i] = .42 + .16 * L[y]; G[i] = .4 + .3 * L[(y * 7) % N] })
  } else if (kind === 'stone' || kind === 'clay') {
    const pit = kind === 'stone' ? .3 : .16
    set((u, v, i) => { const n1 = noise(u * 5, v * 5, 1, 5), n2 = noise(u * 14, v * 14, 2, 14), n3 = noise(u * 41, v * 41, 3, 41), p = Math.max(0, noise(u * 20, v * 20, 6, 20) - .3) * 2; H[i] = .5 + .5 * n1 + .26 * n2 + .14 * n3 - p * pit * 2; T[i] = .5 + .16 * n1 + .16 * n2 + .14 * n3 - p * pit; G[i] = .5 + .3 * n2 })
  } else set((u, v, i) => { const n1 = noise(u * 6, v * 6, 1, 6), n2 = noise(u * 22, v * 22, 2, 22); H[i] = .5 + .14 * n1; T[i] = .5 + .05 * n1 + .04 * n2; G[i] = .5 + .34 * n1 + .24 * n2 })
  const D = new Uint8Array(N * N * 4), at = (x, y) => H[((y + N) % N) * N + (x + N) % N], b = v => Math.round(clamp(v) * 255)
  for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) { D[o] = b(.5 + (at(x + 1, y) - at(x - 1, y)) * N / 512 * .9); D[o + 1] = b(.5 + (at(x, y + 1) - at(x, y - 1)) * N / 512 * .9); D[o + 2] = b(T[o / 4]); D[o + 3] = b(G[o / 4]) }
  return { data: D, size: N }
}


/** Soft clouds of light and dark over a painted surface. */
export function mottle(c, W, D, { f = 5, amount = .16, seed = 1, dark = 0x2a1c10, pale = 0xfff2dc, stretch = 1 } = {}) {
  const n = 128, k = canvas(n, n), img = k.createImageData(n, n), a = rgb(dark), b = rgb(pale)
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const v = (noise(x / n * f * W * stretch, y / n * f * D, seed) + .5 * noise(x / n * f * W * 2.6 * stretch, y / n * f * D * 2.6, seed + 3) + .25 * noise(x / n * f * W * 6 * stretch, y / n * f * D * 6, seed + 5)) * 1.3, q = v < 0 ? a : b; img.data[i] = q[0] * 255; img.data[i + 1] = q[1] * 255; img.data[i + 2] = q[2] * 255; img.data[i + 3] = 255 * clamp(Math.abs(v) * amount * (v < 0 ? 1.4 : 1)) }
  k.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(k.canvas, -W / 2, -D / 2, W, D)
}
export { shade, mix, clamp }
