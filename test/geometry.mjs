import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesher } from '../src/mesher.js'
import { dishes } from '../src/dishes.js'
import { kinds } from '../src/plan.js'

// Meshing the whole catalogue takes a while, so it runs in shards, one process each.
const sound = list => { for (let i = 0; i < list.length; i++) if (!Number.isFinite(list[i])) return false; return true }
export function checkGeometry(part, parts) {
  test(`dishes build clean geometry of real size, ${part + 1} of ${parts}`, () => {
    for (const kind of kinds.filter((_, i) => i % parts === part)) {
      const m = new Mesher({ seed: 7, detail: 'near' })
      dishes[kind].build(m, { left: 1 })
      const { position: p, normal, index, tint, food } = m.body, count = p.length / 3
      assert.ok(p.length + m.glass.position.length, kind + ' is empty')
      for (const list of [p, normal, tint, food, m.body.local, m.glass.position]) assert.ok(sound(list), kind + ' has a broken number')
      for (let i = 0; i < index.length; i++) if (index[i] >= count) assert.fail(kind + ' points at a missing vertex')
      let r = 0, lo = 1, hi = 0
      for (const p of [m.body.position, m.glass.position]) for (let i = 0; i < p.length; i += 3) { r = Math.max(r, Math.hypot(p[i], p[i + 2])); lo = Math.min(lo, p[i + 1]); hi = Math.max(hi, p[i + 1]) }
      assert.ok(lo > -.004 && lo < .006, `${kind} does not stand on the table: ${lo}`)
      assert.ok(hi < (dishes[kind].tall ?? (dishes[kind].hangs ? dishes[kind].hangs + .01 : .3)) && r < .4, `${kind} is oversized: ${r} ${hi}`)
      assert.ok(index.length / 3 < 160000, `${kind} is too heavy: ${index.length / 3}`)
    }
  })
}
