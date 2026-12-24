import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { buildFood, createPantry, kinds, levelNames, planFood } from '../src/index.js'
import { Mesher } from '../src/mesher.js'
import { dishes } from '../src/dishes.js'

const id = new Matrix4()
/** Mean colour by area and by how much light gets there, and whether every number is usable. */
function look(dish) {
  const sum = [0, 0, 0], a = new Vector3(), b = new Vector3(), c = new Vector3()
  let area = 0, sound = true
  for (const { geometry: g } of dish.group.children) {
    const { position: p, normal, food, local, tint } = g.attributes
    for (const q of [p, normal, food, local]) if (!q.array.every(Number.isFinite)) sound = false
    for (let i = 0; i < g.index.count; i += 3) {
      const t = [0, 1, 2].map(k => g.index.array[i + k])
      if (t.some(v => v >= p.count)) return { sound: false }
      a.fromBufferAttribute(p, t[0]); b.fromBufferAttribute(p, t[1]).sub(a); c.fromBufferAttribute(p, t[2]).sub(a)
      const size = b.cross(c).length()
      for (const v of t) { const w = size * tint.getW(v) ** 3; area += w; sum[0] += tint.getX(v) * w; sum[1] += tint.getY(v) * w; sum[2] += tint.getZ(v) * w }
    }
  }
  const box = dish.group.children.reduce((u, m) => u ? u.union(m.geometry.boundingBox) : m.geometry.boundingBox.clone(), null)
  return { sound, box, colour: sum.map(s => s / area) }
}
// Every seventh dish, plus the ones made of the most loose pieces. The table in docs/api.md covers all of them.
const heaps = ['spacepouches', 'jewelpilaf', 'tabbouleh', 'lamingtons', 'herbbunch', 'wheatgrain', 'rotegruetze']
test('lighter levels keep outline and colour', () => {
  const pantry = createPantry()
  for (const kind of [...kinds.filter((k, i) => i % 7 === 3 && !heaps.includes(k)), ...heaps]) for (const left of kinds.indexOf(kind) % 2 && dishes[kind].clears ? [.5] : [1]) {
    const dish = buildFood(planFood(kind, { left }), { pantry }), full = dish.triangles, near = look(dish)
    // Thinning a heap uncovers what lies under it, which this measure counts although little of it shows.
    const tone = heaps.includes(kind) ? .1 : .06
    for (const [level, share, slack] of [['mid', .321, .001], ['far', .091, .006]]) {
      dish.setLod(level)
      const now = look(dish)
      assert.ok(now.sound, `${kind} breaks at ${level}`)
      assert.ok(dish.triangles <= full * share && dish.triangles > full * share * .6, `${kind} ${level}: ${dish.triangles} of ${full}`)
      for (const side of ['min', 'max']) for (const c of ['x', 'y', 'z']) assert.ok(Math.abs(now.box[side][c] - near.box[side][c]) < slack, `${kind} ${level} loses its outline: ${side}.${c} ${near.box[side][c]} ${now.box[side][c]}`)
      for (let c = 0; c < 3; c++) assert.ok(Math.abs(now.colour[c] - near.colour[c]) < tone, `${kind} ${level} changes colour: ${near.colour} ${now.colour}`)
    }
    dish.dispose()
  }
  assert.equal(pantry.used, 0)
})
test('near is the default and the plain mesh', () => {
  const pantry = createPantry(), dish = buildFood(planFood('lambmint', { seed: 7 }), { pantry }), m = new Mesher({ seed: 7 })
  dishes.lambmint.build(m, { left: 1 })
  assert.equal(dish.lod, 'near')
  assert.deepEqual(levelNames, ['near', 'mid', 'far'])
  assert.deepEqual(dish.group.children[0].geometry.index.array, new Uint32Array(m.body.index))
  assert.deepEqual(dish.group.children[0].geometry.attributes.position.array, new Float32Array(m.body.position))
  assert.throws(() => buildFood('lambmint', { pantry, lod: 'nearest' }), RangeError)
  assert.throws(() => dish.setLod('low'), RangeError)
  assert.throws(() => dish.instantiate([{ id: 'a', matrix: id }], { lod: 'low' }), RangeError)
})
test('all levels of a dish share its slots and are the same whichever comes first', () => {
  const pantry = createPantry(), dish = buildFood('champagne', { pantry }), used = pantry.used, rows = [{ id: 'a', matrix: id }]
  const far = dish.instantiate(rows, { lod: 'far' }), again = dish.instantiate(rows, { lod: 'far' }), plain = dish.instantiate(rows)
  assert.equal(pantry.used, used)
  assert.equal(far.lod, 'far')
  assert.equal(far.group.children.length, dish.group.children.length)
  assert.equal(far.group.children[0].geometry, again.group.children[0].geometry)
  assert.equal(plain.group.children[0].geometry, dish.group.children[0].geometry)
  const other = buildFood('champagne', { pantry, detail: 'far' })
  assert.equal(other.lod, 'far')
  other.group.children.forEach((m, i) => assert.deepEqual(m.geometry.attributes.position.array, far.group.children[i].geometry.attributes.position.array))
  assert.ok(other.instantiate(rows, { lod: 'near' }).group.children[0].geometry.index.count === dish.group.children[0].geometry.index.count)
  assert.deepEqual(other.footprint, dish.footprint)
  let freed = 0
  for (const b of [far, plain]) for (const m of b.group.children) m.geometry.addEventListener('dispose', () => freed++)
  far.dispose(); plain.dispose(); again.dispose()
  assert.equal(freed, 0)
  dish.dispose(); other.dispose()
  assert.equal(freed, 2 * dish.group.children.length)
  assert.equal(pantry.used, 0)
})
