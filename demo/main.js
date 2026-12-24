import { ACESFilmicToneMapping, AgXToneMapping, Box3, Color, Group, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Raycaster, Scene, Sphere, Vector2, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { buildFood } from '../src/dish.js'
import { age } from '../src/kitchen.js'
import { describeFood, kinds, planFood, regions } from '../src/plan.js'
import { levelNames } from '../src/simplify.js'
import { tables } from '../src/tables.js'
import { room, measure } from './room.js'
import { lightRig, surroundings } from './light.js'
import { panel } from './panel.js'
import { intro } from './intro.js'

const home = kind => tables.find(t => t.items.some(i => i[0] === kind))?.id ?? tables[0].id
const params = new URLSearchParams(location.search), $ = id => document.getElementById(id)
const state = {
  table: tables.some(t => t.id === params.get('table')) ? params.get('table') : 'edo',
  dish: kinds.includes(params.get('dish')) ? params.get('dish') : null,
  mode: ['served', 'cook', 'wait'].includes(params.get('mode')) ? params.get('mode') : 'served',
  days: num('days', 0, 0, 90), climate: params.get('climate') ?? 'kitchen',
  minutes: num('minutes', 45, 0, 240), method: params.get('method') ?? 'bake', temp: num('temp', 200, 60, 350),
  left: num('left', 1, 0, 1), seed: num('seed', 0, 0, 9999), lang: params.get('lang') === 'de' ? 'de' : 'en',
  solo: params.has('solo'), region: regions.includes(params.get('region')) ? params.get('region') : 'all'
}
if (state.dish && !tables.find(t => t.id === state.table).items.some(i => i[0] === state.dish)) state.table = home(state.dish)
function num(key, fallback, lo, hi) { const v = Number(params.get(key)); return params.has(key) && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback }
if (params.has('clean')) document.body.classList.add('clean')

const canvas = $('stage'), fail = text => { $('error').hidden = false; $('error').textContent = text; $('intro')?.remove() }
const opening = intro({ params, lang: state.lang, table: tables.find(t => t.id === state.table) })
// ?gl draws with THREE.WebGLRenderer and loads no TSL. Without it WebGPURenderer draws on WebGL 2, with ?gpu on WebGPU.
const plain = params.has('gl')
let kit, renderer, backend
try {
  if (plain) kit = await import('./gl.js')
  else kit = await import('./gpu.js');
  ({ renderer, backend } = await kit.createRenderer(canvas, params))
} catch (e) { fail('WebGL 2 / WebGPU: ' + e.message); throw e }
renderer.toneMapping = { agx: AgXToneMapping, neutral: NeutralToneMapping }[params.get('tone')] ?? ACESFilmicToneMapping
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
const scene = new Scene(), camera = new PerspectiveCamera(27, 1, .03, 12), controls = new OrbitControls(camera, canvas)
controls.enableDamping = false; controls.minDistance = .12; controls.maxDistance = 5; controls.maxPolarAngle = 1.5; controls.enablePan = true; controls.zoomSpeed = .8
const rig = lightRig(scene, kit)
const pantry = kit.createPantry({ capacity: 2048 }), pmrem = new kit.PMREMGenerator(renderer), served = new Group()
scene.add(served)

let set, drawn = {}, frames = 0, queued = 0, lastFrame = 0, playing = false, playFrom = 0, steamOn = params.has('steam') || params.has('film'), clock = 0, drawing = false
const climates = { kitchen: { temp: 20, humidity: .55 }, breadbox: { temp: 20, humidity: .9, covered: true }, summer: { temp: 31, humidity: .75 }, cellar: { temp: 10, humidity: .85 }, fridge: { temp: 5, humidity: .7 }, frost: { temp: -18, humidity: .6 } }
if (!climates[state.climate]) state.climate = 'kitchen'
const shown = () => tables.filter(t => state.region === 'all' || t.region === state.region)
const table = () => tables.find(t => t.id === state.table)
const chosen = () => set?.rows.find(r => r.kind === state.dish)

// Frames are drawn on demand and never faster than 30 per second.
function invalidate() {
  if (queued || document.hidden || !set) return
  queued = requestAnimationFrame(function step(now) {
    if (now - lastFrame < 32) { queued = requestAnimationFrame(step); return }
    queued = 0
    const dt = Math.min(.1, (now - lastFrame) / 1000)
    lastFrame = now
    tick(dt)
    draw()
    frames++; drawn = { draws: renderer.info.render.drawCalls ?? renderer.info.render.calls, triangles: renderer.info.render.triangles }
    if (playing || flight || steamOn || opening.running) invalidate()
  })
}
// ?film is for recording: depth of field, bloom, grain. Everything else draws straight to the screen.
let film
const filming = () => kit.filmLook && params.has('film')
function draw() {
  if (plain) renderer.info.reset()
  if (!filming()) return renderer.render(scene, camera)
  film ??= kit.filmLook(renderer, scene, camera)
  const d = camera.position.distanceTo(controls.target)
  film.render(d, d * (state.dish ? .42 : .7))
}
function tick(dt) {
  opening.move(dt)
  if (steamOn && set?.steam) { clock += dt; set.steam.time = clock }
  if (playing) {
    const cooking = state.mode === 'cook', key = cooking ? 'minutes' : 'days', end = cooking ? 150 : 45
    state[key] = Math.min(end, state[key] + dt * end / 14)
    if (state[key] >= end) { playing = false; address() }
    treat(); ui.sync()
  }
  if (flight) {
    flight.t = Math.min(1, flight.t + dt / .8)
    const k = flight.t * flight.t * (3 - 2 * flight.t)
    camera.position.lerpVectors(flight.p0, flight.p1, k); controls.target.lerpVectors(flight.q0, flight.q1, k)
    controls.update()
    if (flight.t >= 1) flight = null
  }
}
let flight = null
function fly(target, position, instant) {
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { controls.target.copy(target); camera.position.copy(position); controls.update(); flight = null } else flight = { t: 0, p0: camera.position.clone(), p1: position, q0: controls.target.clone(), q1: target }
  invalidate()
}
/** Reserve the part of the window the dock covers. */
function frame(instant) {
  const row = chosen(), aspect = innerWidth / innerHeight, tall = Math.max(1, (state.dish ? 1.45 : 1.1) / aspect), clean = document.body.classList.contains('clean')
  const az = num('az', row ? .32 : .16, -7, 7), el = num('el', row ? .5 : aspect < 1 ? .82 : .4, .05, 1.5), zoom = num('zoom', 1, .2, 4)
  let target, d
  if (row) { const s = new Box3().setFromObject(row.dish.group).getBoundingSphere(new Sphere()); target = s.center.clone(); d = s.radius * 2.95 * tall } else { const { cz, far } = measure(table()); const { rise = 0 } = table(); target = new Vector3(0, .01 + rise, cz); d = (far + rise) * tall }
  if (!clean) target.y -= d * (aspect < 1 ? .09 : row ? .035 : .045)
  fly(target, new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d * zoom).add(target), instant)
}
function treat() {
  if (!set) return
  for (const { dish, kind } of set.rows) {
    const mine = !state.dish || kind === state.dish
    if (state.mode === 'cook' && mine) set.report = dish.cook({ method: state.method, temp: state.temp, minutes: state.minutes })
    else dish.setState({ cook: 1, brown: 0 })
    if (state.mode === 'wait') dish.age({ days: state.days, ...climates[state.climate] })
    else dish.setState({ mould: 0, wilt: 0, rot: 0 })
  }
  rig.redraw()
  invalidate()
}
const lay = () => { for (const _ of laying()); }
/** Builds the table and yields after each dish, so the first start can paint in between. */
function* laying() {
  set?.dispose()
  const t = table(), items = state.solo && state.dish ? [t.items.find(i => i[0] === state.dish && i[5]) ?? [state.dish, 0, 0, .2]] : t.items, lod = levelNames.includes(params.get('lod')) ? params.get('lod') : 'near'
  const seen = {}, rows = []
  // Only some dishes can be eaten up.
  const leave = (kind, left) => Math.max(left, describeFood(kind).clears ? 0 : .1)
  for (const [kind, x, z, turn = 0, left = 1, y = 0] of items) {
    const copy = seen[kind] = (seen[kind] ?? 0) + 1, base = planFood(kind)
    const dish = buildFood({ ...base, seed: (base.seed + state.seed * 7919 + copy) >>> 0, left: state.left < 1 && (kind === state.dish || !state.dish) ? leave(kind, state.left) : state.solo ? 1 : left }, { pantry })
    dish.group.position.set(x, y, z); dish.group.rotation.y = turn
    served.add(dish.group)
    rows.push({ kind, dish })
    yield rows.length / items.length
  }
  const place = room(kit, pantry, t, rows.map(r => r.dish), Math.min(8, (renderer.getMaxAnisotropy?.() ?? renderer.capabilities.getMaxAnisotropy())))
  // The shade under a dish is read off its full shape.
  for (const r of rows) r.dish.setLod(lod)
  scene.add(place.mesh)
  const sky = surroundings(t, place.light, place.wall), env = pmrem.fromScene(sky.scene, .03)
  sky.dispose()
  scene.environment = env.texture; scene.environmentIntensity = place.light.env; scene.background = new Color(0x050404)
  rig.set(t, place.light, Math.max(place.width, place.depth * 1.15) * .655, pantry, place.flame)
  const hot = rows.filter(r => describeFood(r.kind).hot).map(r => { const b = new Box3().setFromObject(r.dish.group); return { position: [r.dish.group.position.x, b.max.y * .7, r.dish.group.position.z], size: describeFood(r.kind).size } })
  const steam = hot.length ? kit.createSteam(hot) : null
  if (steam) { steam.mesh.visible = steamOn; steam.time = clock; scene.add(steam.mesh) }
  set = { rows, steam, report: null, dispose() { for (const r of rows) r.dish.dispose(); place.dispose(); env.dispose(); steam?.dispose() } }
  if (state.dish && !chosen()) state.dish = null
  treat()
}
function address() {
  const q = new URLSearchParams({ table: state.table })
  if (state.region !== 'all') q.set('region', state.region)
  if (state.dish) q.set('dish', state.dish)
  if (state.mode !== 'served') q.set('mode', state.mode)
  if (state.mode === 'wait') { q.set('days', state.days.toFixed(1)); q.set('climate', state.climate) }
  if (state.mode === 'cook') { q.set('method', state.method); q.set('temp', state.temp); q.set('minutes', Math.round(state.minutes)) }
  if (state.left < 1) q.set('left', state.left.toFixed(2))
  if (state.seed) q.set('seed', state.seed)
  for (const k of ['gpu', 'gl', 'clean', 'solo', 'lod', 'film', 'tone']) if (params.has(k)) q.set(k, params.get(k))
  if (state.lang !== 'en') q.set('lang', state.lang)
  history.replaceState(null, '', '?' + q)
}
const actions = {
  region(id) { state.region = id; if (id !== 'all' && table().region !== id) actions.table(shown()[0].id); else { address(); ui.sync() } },
  table(id) { state.table = id; state.dish = null; state.left = 1; lay(); clearView(); frame(true); address(); ui.sync() },
  dish(kind) { if (kind && !table().items.some(i => i[0] === kind)) { state.table = home(kind); state.dish = kind; if (state.region !== 'all') state.region = table().region; lay() } else { const relay = state.left < 1; state.dish = kind; if (relay) { state.left = 1; lay() } } clearView(); treat(); frame(); address(); ui.sync() },
  set(patch) { const built = 'left' in patch || 'seed' in patch; Object.assign(state, patch); if (!('days' in patch) && !('minutes' in patch)) playing = false; if ('days' in patch || 'minutes' in patch) playing = false; built ? lay() : treat(); address(); ui.sync() },
  play() { const key = state.mode === 'cook' ? 'minutes' : 'days', end = state.mode === 'cook' ? 150 : 45; if (state.mode === 'served') state.mode = 'wait'; playing = !playing; if (playing && state[key] >= end) state[key] = 0; if (!playing) address(); ui.sync(); invalidate() },
  steam() { steamOn = !steamOn; if (set.steam) set.steam.mesh.visible = steamOn; ui.sync(); invalidate() },
  lang() { state.lang = state.lang === 'de' ? 'en' : 'de'; address(); ui.sync() },
  overview() { state.dish = null; if (state.left < 1) { state.left = 1; lay() } clearView(); treat(); frame(); address(); ui.sync() }
}
const clearView = () => { for (const k of ['az', 'el', 'zoom']) params.delete(k) }
const ui = panel({ state, tables, regions, climates, actions, backend, describe: describeFood, kinds, playing: () => playing, steam: () => steamOn, report: () => set?.report, rows: () => set?.rows ?? [], age })

function size() { renderer.setPixelRatio(Math.min(num('dpr', devicePixelRatio, .5, 3), num('dpr', 1.5, .5, 3))); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); invalidate() }
addEventListener('resize', () => { size(); frame(true) })
document.addEventListener('visibilitychange', invalidate)
controls.addEventListener('change', invalidate)
controls.addEventListener('start', () => { flight = null })
const ray = new Raycaster(), point = new Vector2()
let down
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] })
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return
  point.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(point, camera)
  const hit = ray.intersectObject(served, true)[0], row = hit && set.rows.find(r => r.dish.group === hit.object.parent)
  if (row) actions.dish(row.kind)
})
addEventListener('keydown', e => {
  if (e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey) return
  const list = shown(), i = list.findIndex(t => t.id === state.table)
  if (e.key === 'ArrowRight') actions.table(list[(i + 1) % list.length].id)
  else if (e.key === 'ArrowLeft') actions.table(list[(i + list.length - 1) % list.length].id)
  else if (e.key === ' ' && !e.target.matches('button')) { e.preventDefault(); actions.play() }
  else if (e.key === 'Escape') actions.overview()
  else if (e.key === 'h' || e.key === 'H') { document.body.classList.toggle('clean'); frame() }
})
size()
for (const part of laying()) { opening.step(.25 + part * .55); await opening.rest() }
frame(true); ui.sync()
opening.aim(set.rows, camera, controls.target, chosen())
await renderer.compileAsync(scene, camera)
invalidate()
const wait = async () => { const f = frames; invalidate(); while (frames < f + 2) { invalidate(); await new Promise(r => setTimeout(r, 20)) } }
await wait()
await opening.serve(invalidate)
document.body.dataset.ready = 'true'
window.foodsLab = {
  /** For tools/film.js, which places the camera frame by frame. */
  stage: { scene, camera, controls, rig, state, actions, draw, treat, get set() { return set } },
  backend, renderer, tables, kinds,
  async show(query) { for (const k of [...params.keys()]) params.delete(k); new URLSearchParams(query).forEach((v, k) => params.set(k, v)); Object.assign(state, { region: regions.includes(params.get('region')) ? params.get('region') : 'all', table: params.get('table') ?? state.table, dish: params.get('dish'), mode: params.get('mode') ?? 'served', days: num('days', 0, 0, 90), climate: params.get('climate') ?? 'kitchen', minutes: num('minutes', 45, 0, 240), method: params.get('method') ?? 'bake', temp: num('temp', 200, 60, 350), left: num('left', 1, 0, 1), solo: params.has('solo'), seed: num('seed', 0, 0, 9999) }); document.body.classList.toggle('clean', params.has('clean')); if (state.dish && !params.has('table')) state.table = home(state.dish); lay(); frame(true); ui.sync(); await wait() },
  metrics: () => ({ backend, frames, ...drawn, slots: pantry.used, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }),
  /** GPU-bound redraws for measuring. Not used by the page itself. */
  async measure(n = 90) { const t = []; let last; for (let i = 0; i < n; i++) { await new Promise(requestAnimationFrame); const a = performance.now(); if (last) t.push(a - last); last = a; draw() } t.sort((a, b) => a - b); return { median: t[t.length >> 1], p95: t[Math.floor(t.length * .95)] } }
}
