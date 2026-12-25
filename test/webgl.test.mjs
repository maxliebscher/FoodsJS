import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Matrix4, ShaderLib, UniformsUtils } from 'three'
import * as webgl from '../src/webgl.js'
import * as webgpu from '../src/index.js'

test('the WebGL entry never reaches the TSL build', () => {
  const seen = new Set(), outside = new Set()
  const walk = url => {
    if (seen.has(url.href)) return
    seen.add(url.href)
    for (const [, name] of readFileSync(url, 'utf8').matchAll(/(?:from|import) ?\(?'([^']+)'/g)) name.startsWith('.') ? walk(new URL(name, url)) : outside.add(name)
  }
  walk(new URL('../src/webgl.js', import.meta.url))
  assert.ok(seen.size > 15)
  assert.deepEqual([...outside], ['three'])
  assert.deepEqual(Object.keys(webgl).sort(), Object.keys(webgpu).sort())
})
test('the renderer picks the material', () => {
  const gl = { isWebGLRenderer: true }, a = webgpu.createPantry({ renderer: gl, capacity: 8 }), b = webgpu.createPantry({ renderer: { isWebGPURenderer: true } }), c = webgl.createPantry({ renderer: gl })
  assert.ok(!a.body.isNodeMaterial && a.depth && a.capacity === 8)
  assert.ok(b.body.isNodeMaterial && !b.depth)
  assert.ok(!c.body.isNodeMaterial)
  assert.throws(() => webgl.createPantry({ renderer: { isWebGPURenderer: true } }), TypeError)
  const steam = [{ position: [0, 0, 0] }], s = webgpu.createSteam(steam, { renderer: gl }), n = webgpu.createSteam(steam)
  assert.ok(s.mesh.material.isShaderMaterial && !s.mesh.material.isNodeMaterial && n.mesh.material.isNodeMaterial)
  assert.deepEqual(s.mesh.geometry.attributes.seat.array, n.mesh.geometry.attributes.seat.array)
  s.time = 3; assert.equal(s.time, 3)
  for (const x of [a, b, c, s, n]) x.dispose()
})
/** What WebGLRenderer hands to onBeforeCompile. */
const compile = (material, lib) => { const { uniforms, vertexShader, fragmentShader } = ShaderLib[lib], shader = { uniforms: UniformsUtils.clone(uniforms), vertexShader, fragmentShader }; material.onBeforeCompile(shader); return shader }
test('every shader of the pantry is patched, shadows included', () => {
  const pantry = webgl.createPantry()
  for (const [name, lib] of [['body', 'physical'], ['glass', 'physical'], ['depth', 'depth'], ['distance', 'distance'in ShaderLib ? 'distance' : 'distanceRGBA']]) {
    const s = compile(pantry[name], lib)
    assert.equal(s.uniforms.foodSlots.value.name, 'foods.state')
    // The change of shape is worked out before the instance matrix, never from it.
    const shape = s.vertexShader.indexOf('transformed = s1.xyz'), placed = s.vertexShader.indexOf('#include <project_vertex>')
    assert.ok(shape > 0 && shape < placed, name)
    assert.equal(s.fragmentShader.includes('foodLinear( vPaint.rgb )'), name === 'body' || name === 'glass')
  }
  const { fragmentShader } = compile(pantry.body, 'physical')
  assert.ok(!fragmentShader.includes('#include <aomap_fragment>') && fragmentShader.includes('computeSpecularOcclusion'))
  assert.equal(new Set([pantry.body, pantry.glass, pantry.depth, pantry.distance].map(m => m.customProgramCacheKey())).size, 4)
  assert.throws(() => pantry.body.onBeforeCompile({ uniforms: {}, vertexShader: 'void main() {}', fragmentShader: '' }), /version of Three/)
  pantry.dispose()
})
test('copies carry their shadow materials and fit in one batch', () => {
  const pantry = webgl.createPantry(), dish = webgl.buildFood('champagne', { pantry })
  const batch = dish.instantiate(Array.from({ length: 300 }, (_, i) => ({ id: `seat-${i}`, matrix: new Matrix4().makeTranslation(i, 0, 0) })), { lod: 'far' })
  assert.equal(batch.group.children.length, dish.group.children.length)
  assert.ok(batch.group.children.every(m => m.count === 300 && m.customDepthMaterial === pantry.depth && m.customDistanceMaterial === pantry.distance))
  assert.equal(batch.idAt(batch.group.children[0], 299), 'seat-299')
  batch.dispose(); dish.dispose()
  assert.equal(pantry.used, 0)
  pantry.dispose()
})
