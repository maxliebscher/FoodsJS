import { BufferAttribute, BufferGeometry, DataTexture, DataUtils, HalfFloatType, LinearFilter, Mesh, MeshBasicNodeMaterial, MirroredRepeatWrapping, RGBAFormat, UnsignedByteType } from 'three/webgpu'
import { attribute, dot, fract, mix as tmix, screenCoordinate, texture, uniform, varying, vec2, vec3 } from 'three/tsl'
import { Mesher } from '../src/mesher.js'
import { TAU, clamp, mix, noise, smooth, stream } from '../src/math.js'
import { Backdrop, lin } from './brush.js'
import { sets } from './scenery.js'
import { buildTop, topMaterial } from './tops.js'
import { props } from './props.js'

const F = -.76
/** Size of the top, its centre and how far the camera stands off. */
export const measure = t => t.size ? { W: t.size[0], D: t.size[1], cz: 0, far: Math.max(t.size[0] * 1.48, t.size[1] * 2) } : t.wide ? { W: 1.62, D: 1.3, cz: .08, far: 2.2 } : { W: 1.28, D: 1.02, cz: .02, far: t.lean ? 1.3 : 1.72 }
export const setOf = t => ({ ...sets[t.room.wall], ...{ light: { ...sets[t.room.wall].light, ...t.room.light } } })

/** The painted surround is unlit: its light is in the paint. Vertex colours carry floor and flames. */
function backdropMaterial() {
  const blank = new DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true
  const level = uniform(1), at = varying(attribute('sheet', 'vec3')), own = varying(attribute('glow', 'vec3')), map = texture(blank, at.xy)
  const material = new MeshBasicNodeMaterial(); material.name = 'demo.backdrop'
  // A trace of grain keeps long gradients from banding.
  const g = fract(dot(screenCoordinate.xy, vec2(.06711056, .00583715)).fract().mul(52.9829189)).sub(.5)
  material.colorNode = tmix(map.rgb.mul(level), own, at.z).mul(g.mul(.05).add(1)).add(g.mul(.0016))
  return { material, set(tex, k) { map.value = tex; level.value = k }, clear() { map.value = blank } }
}
function paintSet(t, S) {
  const P = new Backdrop(t.year + 9100); P.year = t.year; P.id = t.id; P.drop = S.drop ?? 0
  S.paint(P)
  const n = P.w * P.h, half = new Uint16Array(n * 4), one = DataUtils.toHalfFloat(1)
  for (let i = 0; i < n; i++) { half[i * 4] = DataUtils.toHalfFloat(P.data[i * 3]); half[i * 4 + 1] = DataUtils.toHalfFloat(P.data[i * 3 + 1]); half[i * 4 + 2] = DataUtils.toHalfFloat(P.data[i * 3 + 2]); half[i * 4 + 3] = one }
  const map = new DataTexture(half, P.w, P.h, RGBAFormat, HalfFloatType); map.wrapS = MirroredRepeatWrapping; map.magFilter = map.minFilter = LinearFilter; map.needsUpdate = true
  return { P, map }
}
const FLAT = 1.4, BEND = .6, SIDE = 2 * FLAT + BEND * Math.PI / 2
/** Footprint of the set: flat walls with rounded corners. s runs along the wall from the middle behind the table. */
function plan(s) {
  const turn = Math.round(s / SIDE), e = s - turn * SIDE, d = Math.max(0, Math.abs(e) - FLAT) / BEND, x = Math.sign(e) * (Math.min(Math.abs(e), FLAT) + BEND * Math.sin(d)), z = -(FLAT + BEND * Math.cos(d)), a = turn * Math.PI / 2, c = Math.cos(a), n = Math.sin(a)
  return [x * c - z * n, x * n + z * c]
}
/** Wall all the way round, mirrored behind the guest, running into the floor without an edge. */
function surround(P, S, { W, D, cz }, flames) {
  const p = [], sheet = [], glow = [], index = []
  const grid = (nu, nv, f, down = false) => { const first = p.length / 3; for (let y = 0; y <= nv; y++) for (let x = 0; x <= nu; x++) { const [q, s, c] = f(x / nu, y / nv); p.push(...q); sheet.push(...s); glow.push(...c) } for (let y = 0; y < nv; y++) for (let x = 0; x < nu; x++) { const a = first + y * (nu + 1) + x, b = a + nu + 1; down ? index.push(a, a + 1, b, a + 1, b + 1, b) : index.push(a, b, a + 1, a + 1, b, b + 1) } }
  // The painting is stretched behind the guest so that both ends meet in its middle.
  const HALF = 2 * SIDE, cloth = s => Math.abs(s) < 3 ? s : Math.sign(s) * (3 + (Math.abs(s) - 3) * (P.span - 3) / (HALF - 3)), fold = s => { const c = Math.abs(cloth(s)); return Math.sign(s) * (c > P.span / 2 ? P.span - c : c) }
  // Where wall and floor meet, both take on one soft colour.
  const foot = s => { const c = [0, 0, 0]; for (let i = -6; i <= 6; i++) P.at(clamp(fold(clamp(s + i * .09, -HALF, HALF)), -2.95, 2.95), F + .07).forEach((v, k) => { c[k] += v * (S.level ?? 1) / 13 }); const top = Math.max(...c); return top > .16 ? c.map(v => v * (.16 + (top - .16) * .3) / top) : c }
  const feet = Array.from({ length: 201 }, (_, i) => foot((i / 200 - .5) * 2 * HALF))
  grid(200, 5, (u, v) => { const s = (u - .5) * 2 * HALF, [x, z] = plan(s), n = Math.round(v * 5), y = [3.4, F + P.high, .2, F + .26, F + .1, F][n]; return [[x, y, z], [cloth(s) / P.span + .5, (F + P.high - y) / P.high, [0, 0, 0, 0, .55, 1][n]], feet[Math.round(u * 200)]] })
  const base = lin(S.floor).map(v => v * 2.2), key = S.light.key[0] * Math.PI / 180
  grid(200, 24, (u, v) => {
    const s = (u - .5) * 2 * HALF, k = v ** .8, [X, Z] = plan(s), x = X * k, z = Z * k
    const wall = feet[Math.round(u * 200)], out = Math.hypot(Math.max(0, Math.abs(x) - W / 2 + .1), Math.max(0, Math.abs(z - cz) - D / 2 + .1)), open = .1 + .6 * smooth(0, .75, out), side = .75 + .3 * Math.cos(Math.atan2(x, z) - key), worn = 1 + .3 * noise(x * 3, z * 3, 4) + .16 * noise(x * 9, z * 9, 2), join = smooth(.72, 1, k)
    return [[x, F, z], [0, 0, 1], [0, 1, 2].map(i => mix(base[i] * open * side * worn, wall[i] * (.4 + .6 * k), join))]
  }, true)
  // Flames: a drop of light, hot at the core.
  for (const [x, y, z, s] of flames) grid(14, 16, (u, v) => { const a = u * TAU, h = v, w = Math.sin(Math.PI * Math.min(1, h ** 1.6)) * .0062 * s * (1 - .25 * h), c = lin(0xff9428), d = lin(0xfff0c0), k = clamp(1.05 - 1.5 * (1 - h)) * .7, m = h > .82 ? .5 : 1; return [[x + Math.cos(a) * w + .002 * s * (1 - h) ** 2, y + (1 - h) * .036 * s, z + Math.sin(a) * w], [0, 0, 1], [0, 1, 2].map(i => mix(c[i], d[i], k) * [2.6, 2, 1.1][i] * m)] })
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('sheet', new BufferAttribute(new Float32Array(sheet), 3)); g.setAttribute('glow', new BufferAttribute(new Float32Array(glow), 3)); g.setIndex(index); g.computeBoundingSphere()
  return g
}

let shared
/** Table top, what lies at its edge and the set around it. Three draws, all of them small. */
export function room(pantry, table, dishes, aniso = 8) {
  shared ??= { top: topMaterial(), back: backdropMaterial() }
  const box = measure(table), { W, D, cz } = box, r = stream(table.year + 9000), S = setOf(table), size = Math.max(W, D), foot = footprint(dishes, size, cz)
  const m = new Mesher({ seed: table.year + 5000 }), flames = props(m, table, { W, D, cz, r, foot })
  const shade = seat(foot, size), top = buildTop(table, box, aniso)
  shared.top.set(top, shade, size, cz)
  const { P, map } = paintSet(table, S), back = new Mesh(surround(P, S, box, flames), shared.back.material)
  shared.back.set(map, S.level ?? 1); back.name = 'backdrop'
  const mesh = new Mesh(top.geometry, shared.top.material); mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'room'; mesh.add(back)
  const slot = pantry.allocate(), geometry = m.geometry('body', m.items.map(() => slot)); let extra
  if (geometry) { pantry.pivot(slot, 0, 0, 0, 0); pantry.state(slot, { cook: 1, brown: 0, mould: 0, wilt: 0, rise: 1, wet: 0, dust: 0, rot: 0 }); extra = new Mesh(geometry, pantry.body); extra.castShadow = extra.receiveShadow = true; mesh.add(extra) }
  return { mesh, width: W, depth: D, light: S.light, wall: P.mean(-1.6, 1.6, -.4, .8), flame: flames[0] && [flames[0][0], flames[0][1] + .03, flames[0][2]], dispose() { mesh.removeFromParent(); shared.top.clear(); shared.back.clear(); top.dispose(); map.dispose(); shade.dispose(); back.geometry.dispose(); geometry?.dispose(); pantry.release(slot) } }
}

const N = 256
/** Where the dishes stand, seen from above. Also keeps props out of the food. */
function footprint(dishes, size, cz) {
  const H = new Float32Array(N * N), cell = size / N
  for (const { group } of dishes) {
    group.updateMatrixWorld(true)
    const e = group.matrixWorld.elements
    for (const mesh of group.children) {
      const p = mesh.geometry.attributes.position.array
      for (let i = 0; i < p.length; i += 3) { const x = e[0] * p[i] + e[8] * p[i + 2] + e[12], z = e[2] * p[i] + e[10] * p[i + 2] + e[14], a = Math.round((x / size + .5) * N), b = Math.round(((z - cz) / size + .5) * N); if (a >= 0 && b >= 0 && a < N && b < N) { const o = b * N + a, y = p[i + 1] + e[13]; H[o] = Math.max(H[o], y < .1 ? .45 + Math.min(.55, y * 9) : .02) } }
    }
  }
  const taken = []
  for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) if (H[j * N + i] || H[j * N + i + 1] || H[j * N + N + i] || H[j * N + N + i + 1]) taken.push([(i / N - .5) * size, (j / N - .5) * size + cz])
  return {
    H, clear: (x, z, r) => taken.every(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 > r * r),
    stamp(x, z, r, h = .8) { const a = (x / size + .5) * N, b = ((z - cz) / size + .5) * N, q = r / cell; for (let j = Math.floor(b - q); j <= b + q; j++) for (let i = Math.floor(a - q); i <= a + q; i++) if (i >= 0 && j >= 0 && i < N && j < N && Math.hypot(i - a, j - b) <= q) H[j * N + i] = Math.max(H[j * N + i], h); if (r > .008) for (let k = 0; k < 24; k++) for (const f of [1, .5]) taken.push([x + Math.cos(k / 24 * TAU) * r * f, z + Math.sin(k / 24 * TAU) * r * f]) }
  }
}
/** Contact shade: tight at the foot in red, wide around the dish in green. */
function seat({ H }) {
  const blur = (A, n) => { const T = new Float32Array(N * N); for (const step of [1, N]) { for (let j = 0; j < N; j++) { let s = 0; const o = step === 1 ? j * N : j; for (let i = -n; i < N; i++) { if (i + n < N) s += A[o + (i + n) * step]; if (i - n - 1 >= 0) s -= A[o + (i - n - 1) * step]; if (i >= 0) T[o + i * step] = s / (2 * n + 1) } } A.set(T) } }
  const a = H.slice(), b = H.slice(); blur(a, 2); blur(a, 3); blur(b, 8); blur(b, 11)
  const data = new Uint8Array(N * N * 4)
  for (let i = 0; i < N * N; i++) { data[i * 4] = 255 * clamp(a[i]); data[i * 4 + 1] = 255 * clamp(b[i] * 1.1); data[i * 4 + 3] = 255 }
  const map = new DataTexture(data, N, N, RGBAFormat, UnsignedByteType)
  map.magFilter = map.minFilter = LinearFilter; map.needsUpdate = true
  return map
}
