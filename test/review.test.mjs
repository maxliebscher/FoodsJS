import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { Box3, Group, Matrix4, PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu'
import { ShaderLib, UniformsUtils } from 'three'
import { modelWorldMatrixInverse } from 'three/tsl'
import { age, buildFood, cook, createPantry, createSteam, describeFood, planFood, serve } from '../src/index.js'
import * as webgl from '../src/webgl.js'
import { Mesher } from '../src/mesher.js'
import { dishes } from '../src/dishes.js'
import { skinIndex } from '../src/skins.js'
import { rgb } from '../src/math.js'

/** The vertex shader WebGPURenderer would send to the device. Only the node builder runs, no GPU. */
function vertexShader(object) {
  globalThis.self ??= globalThis
  const renderer = new WebGPURenderer({ canvas: { width: 1, height: 1, style: {}, addEventListener() {} } }), backend = renderer.backend
  backend.renderer = renderer
  backend.device = { limits: { maxUniformBufferBindingSize: 65536 }, features: new Set() }
  renderer.hasFeature = () => false
  renderer.hasCompatibility = () => true
  const builder = backend.createNodeBuilder(object, renderer)
  builder.scene = new Scene(); builder.camera = new PerspectiveCamera(); builder.material = object.material
  builder.build()
  return builder.vertexShader
}
const nodes = root => { const all = []; root.traverse(n => all.push(n)); return all }
const compile = (material, lib) => { const { uniforms, vertexShader, fragmentShader } = ShaderLib[lib], shader = { uniforms: UniformsUtils.clone(uniforms), vertexShader, fragmentShader }; material.onBeforeCompile(shader); return shader }
const still = [{ id: 'a', matrix: new Matrix4() }]

test('a dish of ware alone can be cooked and asked for its state', () => {
  const pantry = createPantry()
  for (const kind of ['winejug', 'waterjug', 'silverpot', 'samovar', 'spacedrink']) {
    const dish = buildFood(kind, { pantry, lod: 'far' })
    assert.deepEqual(dish.parts, [], kind)
    const done = dish.cook({ minutes: 5 })
    assert.deepEqual([done.part, done.cook, done.brown], ['', 1, 0], kind)
    assert.ok(Number.isFinite(done.core))
    assert.equal(dish.getState().cook, 1)
    assert.throws(() => dish.cook({ method: 'laser' }), /Unknown method/)
    dish.dispose()
  }
  pantry.dispose()
})

test('what getState and serve hand out can be set again', () => {
  const pantry = createPantry(), dish = buildFood('panis', { pantry, lod: 'far' })
  dish.setState(serve(cook('bread', { method: 'bake', temp: 300, minutes: 130 })))
  assert.equal(dish.getState().brown, 3)
  dish.cook({ method: 'bake', temp: 300, minutes: 130 })
  assert.equal(dish.getState().brown, 3)
  const before = dish.getState()
  dish.setState(before)
  assert.deepEqual(dish.getState(), before)
  assert.throws(() => dish.setState({ brown: -1 }), /brown must be 0 to 3/)
  assert.throws(() => dish.setState({ brown: Infinity }), /brown must be 0 to 3/)
  assert.throws(() => dish.setState(null), TypeError)
  dish.dispose(); pantry.dispose()
})

test('food that goes in hot does not come out raw, and endless ageing stays a number', () => {
  assert.equal(cook('fish', { start: 70, temp: 200, minutes: 60 }).cook, 1)
  for (const value of Object.values(age('honey', { days: 1e308, temp: 35 }))) assert.ok(value >= 0 && value <= 1)
})

test('levels built later keep to the plan the dish was built from', () => {
  const pantry = createPantry(), plan = planFood('cabinbiscuits', { left: .5 }), dish = buildFood(plan, { pantry, lod: 'far' })
  plan.left = 1; plan.seed = 1
  dish.setLod('near')
  const food = dish.group.children[0].geometry.attributes.food.array
  for (let i = 0; i < food.length; i++) if (!Number.isFinite(food[i])) assert.fail('a vertex lost its slot')
  dish.dispose(); pantry.dispose()
})

test('a full-size pantry fits the textures every WebGPU device offers', () => {
  const pantry = createPantry({ capacity: 16384 })
  const state = nodes(pantry.body.colorNode).find(n => n.isTextureNode && n.value.name === 'foods.state').value
  assert.ok(state.image.height <= 8192 && state.image.width <= 8192)
  for (let i = 0; i <= 9000; i++) pantry.allocate()
  pantry.state(9000, { cook: .25, brown: 0, mould: 0, wilt: 0, rise: 1, wet: 0, dust: 0, rot: 0 })
  // Slot 9000 is row 808 of the second column.
  assert.equal(state.image.data[((808 * 2 + 1) * 4) * 4], .25)
  const dish = buildFood('stollen', { pantry: createPantry({ capacity: 16384 }), lod: 'far' })
  assert.match(vertexShader(dish.group.children[0]), /8192/)
  dish.dispose(); pantry.dispose()
})

test('the lighter levels do not keep the near draft alive', async () => {
  setFlagsFromString('--expose-gc')
  const gc = runInNewContext('gc'), occlude = Mesher.prototype.occlude, drafts = []
  Mesher.prototype.occlude = function (...args) { drafts.push(new WeakRef(this)); return occlude.apply(this, args) }
  const pantry = createPantry()
  let dish
  try { dish = buildFood('stollen', { pantry, lod: 'far' }) } finally { Mesher.prototype.occlude = occlude }
  await new Promise(r => setTimeout(r, 0))
  gc()
  // A boolean, so a failure never tries to print the draft with its millions of numbers.
  assert.ok(drafts[0].deref() === undefined, 'the dish still holds its near draft')
  dish.dispose(); pantry.dispose()
})

test('moving a copy renews the bounding box', () => {
  const pantry = createPantry(), dish = buildFood('stollen', { pantry, lod: 'far' }), batch = dish.instantiate(still)
  new Box3().setFromObject(batch.group)
  batch.setMatrix('a', new Matrix4().makeTranslation(10, 0, 0))
  assert.ok(new Box3().setFromObject(batch.group).min.x > 9)
  batch.dispose(); dish.dispose(); pantry.dispose()
})

test('both renderers pass the same light through food', () => {
  const pantry = webgl.createPantry(), { fragmentShader } = compile(pantry.body, 'physical')
  const sum = fragmentShader.match(/\( 1\. - fuzz \) \* (.*) \* vPaint\.a;/)[1]
  const glsl = new Function('lit', 'clamp', `return ${sum}`), clamp = (x, a, b) => Math.min(b, Math.max(a, x))
  // Wrapped light minus direct light, halved, as in pantry.js.
  for (const lit of [-1, -.4, 0, .5, 1]) assert.ok(Math.abs(glsl(lit, clamp) - (clamp((lit + .7) / 1.7, 0, 1) - clamp(lit, 0, 1)) * .5) < 1e-9, `lit ${lit}`)
  pantry.dispose()
})

test('wrinkles and glass follow the food on WebGPU as they do on WebGL', () => {
  const pantry = createPantry(), dish = buildFood('milkshake', { pantry, lod: 'far' })
  const batch = dish.instantiate(still), [body, glass] = dish.group.children
  assert.match(vertexShader(glass), /\* -0\.42/)
  // The wrinkle goes through the matrix of the copy with the rest of the change of shape.
  const moved = vertexShader(batch.group.children[0]).split('\n').filter(l => /^\s*positionLocal = .*-0\.42/.test(l))
  assert.equal(moved.length, 1)
  assert.ok(!moved[0].includes('normalLocal') && /\bnormal\b/.test(moved[0]), moved[0])
  assert.ok(body.material.positionNode === glass.material.positionNode, 'glass has its own shape')
  batch.dispose(); dish.dispose(); pantry.dispose()
})

test('steam turns with its parent, reports its strength and takes the fog on both renderers', () => {
  const at = [{ position: [0, 0, 0] }], node = createSteam(at), plain = createSteam(at, { renderer: { isWebGLRenderer: true } })
  assert.ok(nodes(node.mesh.material.positionNode).includes(modelWorldMatrixInverse))
  assert.match(plain.mesh.material.vertexShader, /inverse\( modelMatrix \) \* vec4\( cameraPosition/)
  for (const steam of [node, plain]) {
    new Group().add(steam.mesh)
    assert.equal(steam.strength, .16)
    steam.strength *= .5
    assert.equal(steam.strength, .08)
  }
  assert.ok(node.mesh.material.fog && plain.mesh.material.fog && plain.mesh.material.uniforms.fogColor)
  assert.match(plain.mesh.material.fragmentShader, /#include <fog_fragment>/)
  node.dispose(); plain.dispose()
})

test('no fractional power sees a negative base', () => {
  const pantry = createPantry(), steam = createSteam([{ position: [0, 0, 0] }])
  for (const root of [pantry.glass.opacityNode, steam.mesh.material.opacityNode]) {
    const powers = nodes(root).filter(n => n.method === 'pow')
    assert.ok(powers.length)
    for (const p of powers) assert.equal((p.aNode.node ?? p.aNode).method, 'max')
  }
  const gl = webgl.createPantry(), old = createSteam([{ position: [0, 0, 0] }], { renderer: { isWebGLRenderer: true } })
  for (const source of [compile(gl.glass, 'physical').fragmentShader, old.mesh.material.fragmentShader]) {
    const own = source.match(/pow\( (?:max\( 0\., )?1\. - (?:abs\( dot|vAt)/g)
    assert.ok(own?.every(x => x.includes('max(')), String(own))
  }
  for (const x of [pantry, steam, gl, old]) x.dispose()
})

test('cut faces are painted around their own middle', () => {
  const faces = (kind, left, skin) => {
    const m = new Mesher({ seed: 7 })
    dishes[kind].build(m, { left })
    const part = m.items.findIndex(i => i.name === (kind === 'coldham' ? 'ham' : 'pie')), { position, food, tint } = m.body, found = []
    for (let i = 0; i < food.length; i += 3) if (food[i] === part && food[i + 1] === skinIndex[skin]) found.push({ x: position[i], z: position[i + 2], tint: tint.slice(i / 3 * 4, i / 3 * 4 + 3) })
    return found
  }
  const sides = (list, colour, centre, turn) => {
    const want = rgb(colour).map(c => c * 255)
    const local = list.filter(v => v.tint.every((c, i) => Math.abs(c - want[i]) < 1)).map(v => (v.x - centre[0]) * Math.sin(turn) + (v.z - centre[1]) * Math.cos(turn))
    return [local.filter(z => z > .02).length, local.filter(z => z < -.02).length]
  }
  for (const left of [1, .5]) {
    for (const [name, list, colour, centre, turn] of [['pastry round the pie', faces('vealhampie', left, 'mince'), 0xdcae66, [-.03, -.008], -.3], ['rind round the ham', faces('coldham', left, 'meat'), 0x8a4c20, [-.014, -.006], Math.PI - .32]]) {
      const [a, b] = sides(list, colour, centre, turn)
      assert.ok(a > 5 && b > 5 && a < b * 2 && b < a * 2, `${name} at left ${left}: ${a} against ${b}`)
    }
  }
})

test('flattened goods wilt towards the table, not into it', () => {
  for (const kind of ['cobnuts', 'onionbraid', 'herbbunch', 'wheatears']) {
    const m = new Mesher({ seed: 7 })
    dishes[kind].build(m, { left: 1 })
    for (const it of m.items) assert.ok(it.lo[1] >= 0, `${describeFood(kind).en}, ${it.name}: ${it.lo[1]}`)
  }
})

test('the README names the range of Three.js the package accepts', () => {
  const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
  const last = Number(JSON.parse(read('package.json')).peerDependencies.three.match(/<0\.(\d+)/)[1]) - 1
  assert.match(read('README.md'), new RegExp(`Three\\.js r185 to r${last} is supported`))
})
