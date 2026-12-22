import { BackSide, BoxGeometry, Color, DataTexture, DirectionalLight, HemisphereLight, LinearFilter, Mesh, MeshBasicNodeMaterial, PlaneGeometry, PointLight, RenderPipeline, RGBAFormat, Scene, UnsignedByteType, Vector2, Vector3 } from 'three/webgpu'
import { dot, float, fract, mix as tmix, pass, positionWorld, screenCoordinate, screenUV, smoothstep, texture, uniform, vec2, vec3, vec4 } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js'
import { stream } from '../src/math.js'
import { blob, canvas, path } from './brush.js'

const N = 256, SPAN = 2.6, rad = Math.PI / 180
const toward = ([az, el]) => new Vector3(Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), Math.cos(az * rad) * Math.cos(el * rad))
/** What stands between the sun and the table, seen from the sun, in metres. White is open sky. */
const gobos = {
  none: c => { c.fillStyle = '#fff'; c.fillRect(-2, -2, 4, 4) },
  pool: () => {},
  window: c => { bars(c, [-.62, -.02, .6], [-.52, -.16, .2, .56], .05) },
  sash: c => { bars(c, [-.86, -.47, -.08], [-.6, -.2, .2, .62], .045); bars(c, [.12, .51, .9], [-.6, -.2, .2, .62], .045) },
  shoji: c => { bars(c, [-1.1, -.88, -.66, -.44, -.2, .02, .24, .46, .7, .92, 1.14], [-.9, -.6, -.3, 0, .3, .6, .9], .034) },
  fret: c => { bars(c, [-1, -.8, -.6, -.4, -.2, 0, .2, .4, .6, .8, 1], [-.8, -.6, -.4, -.2, 0, .2, .4, .6, .8], .04); c.lineWidth = .03; c.strokeStyle = '#000'; for (let i = -5; i < 5; i++) for (let j = -4; j < 4; j += 2) c.strokeRect(i * .2 + .06, j * .2 + .06, .08, .08) },
  blinds: c => { c.fillStyle = '#fff'; for (let y = -1.2; y < 1.2; y += .098) c.fillRect(-1.2, y, 2.4, .066) },
  slats: (c, r) => { c.fillStyle = '#fff'; for (let x = -1.2; x < 1.2;) { const w = r.range(.13, .3); c.save(); c.rotate(.12); c.fillRect(x, -1.4, w, 2.8); c.restore(); x += w + r.range(.03, .07) } },
  columns: c => { c.fillStyle = '#fff'; c.fillRect(-1.3, -1.3, 2.6, 2.6); c.fillStyle = '#000'; for (const x of [-.72, .66]) c.fillRect(x - .09, -1.3, .18, 2.6) },
  jali: c => { c.fillStyle = '#fff'; const s = .15; for (let j = -10; j < 10; j++) for (let i = -9; i < 9; i++) { c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo((i + (j & 1) * .5) * s + Math.cos(k * 1.047 + .52) * s * .47, j * s * .866 + Math.sin(k * 1.047 + .52) * s * .47); c.fill() } },
  leaves: (c, r) => { c.fillStyle = '#fff'; c.fillRect(-2, -2, 4, 4); c.fillStyle = c.strokeStyle = '#000'; for (let i = 0; i < 9; i++) { let a = r.range(-.5, .5) + (r() < .5 ? 0 : 3.14), x = (a > 1.5 ? 1 : -1) * r.range(.75, 1.35), y = r.range(-1, 1); const P = [[x, y]]; for (let k = 0; k < 10; k++) { a += r.range(-.2, .2); x += Math.cos(a) * .07; y += Math.sin(a) * .07; P.push([x, y]); for (const e of [-1, 1]) { const t = a + e * r.range(.6, 1.1), l = r.range(.045, .085); c.beginPath(); c.ellipse(x + Math.cos(t) * l, y + Math.sin(t) * l, l, l * .34, t, 0, 7); c.fill() } } path(c, P); c.lineWidth = .012; c.stroke() } },
  palm: (c, r) => { c.fillStyle = '#fff'; c.fillRect(-2, -2, 4, 4); c.strokeStyle = '#000'; for (const [x, y, a0] of [[-1.3, .7, -.5], [1.3, .3, 3.3], [-1.25, -.75, .3], [.9, 1.2, -2.1]]) for (let k = 0; k < 16; k++) { const t = k / 16 * 1.15, X = x + Math.cos(a0) * t, Y = y + Math.sin(a0) * t; c.lineWidth = .022; for (const e of [-1, 1]) { path(c, [[X, Y], [X + Math.cos(a0 + e * .75) * .3, Y + Math.sin(a0 + e * .75) * .3]]); c.stroke() } } }
}
function bars(c, X, Y, w) { c.fillStyle = '#fff'; for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) c.fillRect(X[i] + w / 2, Y[j] + w / 2, X[i + 1] - X[i] - w, Y[j + 1] - Y[j] - w) }
/** How dark the shaded parts stay and how far the edges blur, in texels. */
const gauze = { none: [1, 1], pool: [1, 1], window: [.2, 2], sash: [.24, 2], shoji: [.38, 1], fret: [.4, 1], blinds: [.36, 1], slats: [.3, 1], columns: [.3, 3], jali: [.42, 1], leaves: [.36, 2], palm: [.36, 1] }

/** Four lights for every table, always the same four: key with a mask, rim, one lamp and the sky. */
export function lightRig(scene) {
  const data = new Uint8Array(N * N * 4), mask = new DataTexture(data, N, N, RGBAFormat, UnsignedByteType); mask.magFilter = mask.minFilter = LinearFilter; mask.needsUpdate = true
  const sun = new DirectionalLight(0xffffff, 3), rim = new DirectionalLight(0xffffff, 1), lamp = new PointLight(0xffffff, 0, 0, 2), bounce = new HemisphereLight(0xffffff, 0x94765a, .6)
  const glow = uniform(new Color()), right = uniform(new Vector3(1, 0, 0)), up = uniform(new Vector3(0, 1, 0))
  sun.colorNode = glow.mul(texture(mask, vec2(dot(positionWorld, right), dot(positionWorld, up)).div(SPAN).add(.5)).x)
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .0012; sun.shadow.autoUpdate = false
  Object.assign(sun.shadow.camera, { near: .5, far: 5 })
  scene.add(sun, sun.target, rim, rim.target, lamp, bounce)
  return {
    sun, redraw() { sun.shadow.needsUpdate = true },
    set(t, L, extent, pantry, flame) {
      const { key, fill, power } = t.room, from = toward(L.key), k = L.gobo ?? 'pool', [low, soft] = gauze[k], r = stream(t.year * 3 + 71), c = canvas(N, N)
      c.fillStyle = k === 'pool' ? '#fff' : '#000'; c.fillRect(0, 0, N, N); c.setTransform(N / SPAN, 0, 0, N / SPAN, N / 2, N / 2); gobos[k](c, r)
      const raw = c.getImageData(0, 0, N, N).data, A = Float32Array.from({ length: N * N }, (_, i) => raw[i * 4] / 255)
      for (let round = 0; round < 2; round++) blur(A, soft)
      for (let j = 0, i = 0; j < N; j++) for (let x = 0; x < N; x++, i++) { const u = (x / N - .5) * SPAN, v = (j / N - .5) * SPAN, d = Math.hypot(u / (extent * 1.12), v / (extent * .8)), edge = k === 'none' ? 1 : 1 / (1 + (d * .92) ** 5); data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = 255 * (low + (1 - low) * A[i]) * (.2 + .8 * edge); data[i * 4 + 3] = 255 }
      mask.needsUpdate = true
      sun.position.copy(from).multiplyScalar(2.2); right.value.set(from.z, 0, -from.x).normalize(); up.value.crossVectors(from, right.value)
      glow.value.set(key).multiplyScalar(power * (L.power ?? 1.12)); sun.shadow.radius = L.soft ?? 3
      rim.position.copy(toward(L.rim)).multiplyScalar(2); rim.color.set(L.rim[2]); rim.intensity = L.rim[3]
      const p = flame ?? L.point; lamp.position.set(...(p ?? [0, 1, 0])); lamp.color.set(flame ? 0xff9238 : L.point?.[3] ?? 0xff9238); lamp.intensity = (L.lamp ?? Math.max(flame ? .4 : 0, L.point?.[4] ?? 0)) * .55
      bounce.color.set(fill); bounce.groundColor.set(fill).lerp(new Color(L.ground ?? 0x8a6a4c), .75); bounce.intensity = L.fill
      pantry.setSun(from, key, 1.25 * power / 3.8)
      Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent }); sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.needsUpdate = true
    }
  }
}
function blur(A, R) { const T = new Float32Array(N); for (const [s, o] of [[1, N], [N, 1]]) for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { let q = 0; for (let k = -R; k <= R; k++) q += A[j * o + Math.min(N - 1, Math.max(0, i + k)) * s]; T[i] = q / (2 * R + 1) } for (let i = 0; i < N; i++) A[j * o + i * s] = T[i] } }

/** What glaze, glass and metal reflect: the window that lights the table, the set behind it, the dark side of the room. */
export function surroundings(t, L, wall) {
  const s = new Scene(), { key, fill } = t.room, avg = new Color(...wall), dim = new Color(fill).lerp(new Color(0xfff0e0), .5).multiplyScalar(.3), walls = new Mesh(new BoxGeometry(8, 5, 8), new MeshBasicNodeMaterial({ side: BackSide, color: dim.lerp(avg, .35) })), owned = [walls]
  const card = (w, h, at, color, power) => { const c = new Mesh(new PlaneGeometry(w, h), new MeshBasicNodeMaterial({ color: (color.isColor ? color.clone() : new Color(color)).multiplyScalar(power) })); c.position.copy(at); c.lookAt(0, 0, 0); s.add(c); owned.push(c) }
  s.add(walls)
  const [az, el] = L.key
  for (const e of [-1, 1]) for (const y of [-13, 14]) card(1.2, 1.3, toward([az + e * 11, Math.max(12, el + y)]).multiplyScalar(3.6), key, 8.5)
  card(3.4, 2.2, toward([L.rim[0], L.rim[1] + 8]).multiplyScalar(3.7), L.rim[2], 1.1)
  card(7.6, 2.4, new Vector3(0, .9, -3.9), avg, 1.6)
  card(4.6, 2.2, new Vector3(1.2, .9, 3.6), fill, 1.15)
  card(5, 5, new Vector3(0, 2.4, 0), 0xfff4e6, .7)
  card(6, 6, new Vector3(0, -2.4, 0), L.ground ?? 0x7a5a3e, .55)
  return { scene: s, dispose() { for (const m of owned) { m.geometry.dispose(); m.material.dispose() } } }
}

/** ?film only: a wide lens that keeps the dish sharp, a trace of bloom, darker corners and grain. */
export function filmLook(renderer, scene, camera) {
  const shot = pass(scene, camera, { samples: 4 }), focus = uniform(1), depth = uniform(1), wide = uniform(1.6), beat = uniform(0)
  const lens = dof(shot.getTextureNode(), shot.getViewZNode(), focus, depth, wide), lit = lens.add(bloom(lens.min(vec4(2.4)), .16, .55, 1.05))
  const c = screenUV.sub(.5).mul(vec2(1, .9)), dark = smoothstep(.36, .86, c.length()).mul(.55).oneMinus(), g = fract(dot(screenCoordinate.xy.add(beat), vec2(.06711056, .00583715)).fract().mul(52.9829189)).sub(.5)
  const pipeline = new RenderPipeline(renderer); pipeline.outputNode = lit.mul(dark).mul(g.mul(.045).add(1))
  return { render(d, r) { focus.value = d; depth.value = r; beat.value = (beat.value + 5.588238) % 97; pipeline.render() }, wide, dispose() { pipeline.dispose() } }
}
