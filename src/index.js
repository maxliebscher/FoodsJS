import { Group, InstancedMesh, Matrix4, Mesh } from 'three/webgpu'
import { batchLimit } from './pantry.js'
import { Mesher } from './mesher.js'
import { dishes } from './dishes.js'
import { checkPlan, checkState, planFood } from './plan.js'
import { age as ageOf, cook as cookOf, freshState, stuffs } from './kitchen.js'
import { hash } from './math.js'
import { skins, skinNames } from './skins.js'

export { createPantry } from './pantry.js'
export { createSteam } from './steam.js'
export { planFood, checkPlan, describeFood, fitsYear, kinds, regions, arrivals } from './plan.js'
export { age, cook, serve, pace, methods, stuffs, freshState } from './kitchen.js'
export { tables } from './tables.js'
export { skins, skinNames } from './skins.js'

/**
 * Builds one dish. `group` holds a single opaque mesh, plus one more when
 * there is glass. Give every dish in a scene the same pantry.
 */
export function buildFood(plan, { pantry, detail = 'near', shadows = true } = {}) {
  if (typeof plan === 'string') plan = planFood(plan)
  checkPlan(plan)
  if (!pantry?.allocate) throw new TypeError('buildFood needs a pantry from createPantry()')
  const recipe = dishes[plan.kind], m = new Mesher({ seed: plan.seed, detail })
  recipe.build(m, { left: plan.left })
  m.occlude(recipe.hangs || recipe.tall ? .5 : 1)
  if (pantry.capacity - pantry.used < m.items.length) throw new RangeError(`Pantry is full. ${plan.kind} needs ${m.items.length} slots`)
  const slots = m.items.map(() => pantry.allocate()), group = new Group(), meshes = []
  for (const name of ['body', 'glass']) {
    const geometry = m.geometry(name, slots)
    if (!geometry) continue
    const mesh = new Mesh(geometry, pantry[name])
    mesh.name = `foods.${plan.kind}.${name}`
    mesh.castShadow = shadows && name === 'body'
    mesh.receiveShadow = shadows && name === 'body'
    mesh.matrixAutoUpdate = false
    group.add(mesh); meshes.push(mesh)
  }
  group.name = 'foods.' + plan.kind
  // How far a part shrinks follows its most common surface and its bulk.
  const seen = m.items.map(() => ({})), food = m.body.food
  for (let i = 0; i < food.length; i += 3) { const n = seen[food[i]]; n[food[i + 1]] = (n[food[i + 1]] ?? 0) + 1 }
  const parts = m.items.map((it, i) => {
    const lo = it.lo, hi = it.hi, empty = hi[0] < lo[0], f = stuffs[it.stuff]
    const main = Object.entries(seen[i]).sort((a, b) => b[1] - a[1])[0], span = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2
    const shrink = main ? skins[skinNames[main[0]]].wilt * Math.min(1, Math.max(.4, .05 / span)) : 0
    if (!empty) pantry.pivot(slots[i], (lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2, Math.min(.05, span), shrink)
    // Pieces of the same dish never spoil in step.
    return { name: it.name, stuff: it.stuff, slot: slots[i], luck: .75 + .5 * (hash(plan.seed + it.name + i) / 4294967296), state: { ...freshState, rise: f.rise, dust: recipe.dust?.[it.name] ?? 0 } }
  })
  // What the dish covers on the table, ware included.
  const lo = [0, 1, 2].map(c => Math.min(...m.items.map(i => i.lo[c]))), hi = [0, 1, 2].map(c => Math.max(...m.items.map(i => i.hi[c])))
  const footprint = Object.freeze({ minX: lo[0], maxX: hi[0], minZ: lo[2], maxZ: hi[2], height: hi[1] })
  const names = [...new Set(parts.filter(p => p.stuff !== 'ware').map(p => p.name))]
  let disposed = false
  const live = () => { if (disposed) throw new Error('Dish is disposed') }
  const select = name => { if (name !== undefined && !names.includes(name)) throw new RangeError(`${plan.kind} has no part ${name}`); return parts.filter(p => p.stuff !== 'ware' && (name === undefined || p.name === name)) }
  const put = (p, s) => { Object.assign(p.state, s); pantry.state(p.slot, p.state) }
  const dish = {
    plan, group, footprint, parts: names, slots: slots.length, triangles: meshes.reduce((n, x) => n + x.geometry.index.count / 3, 0),
    /** Absolute values, for the whole dish or one named part. */
    setState(state, part) { live(); checkState(state); for (const p of select(part)) put(p, state); return dish },
    getState(part) { return { ...select(part)[0].state } },
    /** Let it stand. Absolute days since serving, so time can run backwards. */
    age(options, part) { live(); for (const p of select(part)) put(p, ageOf(p.stuff, { ...options, days: options.days * p.luck })); return dish },
    /** Cook from raw. Returns the least finished part. */
    cook(options, part) {
      live()
      const done = select(part).map(p => { const h = cookOf(p.stuff, options); put(p, { cook: h.cook, brown: h.brown }); return { part: p.name, ...h } })
      return done.reduce((a, b) => b.cook < a.cook ? b : a)
    },
    /**
     * Copies of this dish, one matrix each, in one draw call per 256. They share its state:
     * cooking or ageing the dish changes every copy.
     */
    instantiate(rows) {
      live()
      if (!Array.isArray(rows) || !rows.length) throw new RangeError('instantiate needs at least one row')
      const ids = rows.map(r => r.id)
      if (ids.some(id => typeof id !== 'string') || new Set(ids).size < ids.length) throw new RangeError('Every row needs its own id')
      const batch = new Group(), at = new Map(), all = [], matrix = new Matrix4()
      batch.name = group.name + '.batch'
      for (let from = 0; from < rows.length; from += batchLimit) {
        const part = rows.slice(from, from + batchLimit)
        const copies = meshes.map(mesh => {
          const copy = new InstancedMesh(mesh.geometry, mesh.material, part.length)
          copy.name = mesh.name; copy.castShadow = mesh.castShadow; copy.receiveShadow = mesh.receiveShadow
          copy.userData.from = from
          batch.add(copy); all.push(copy)
          return copy
        })
        part.forEach((row, i) => { at.set(row.id, [copies, i]); for (const c of copies) c.setMatrixAt(i, matrix.fromArray(row.matrix.elements ?? row.matrix)) })
        for (const c of copies) c.computeBoundingSphere()
      }
      let gone = false
      return {
        group: batch, ids,
        idAt: (mesh, index) => all.includes(mesh) ? ids[mesh.userData.from + index] : undefined,
        setMatrix(id, value) {
          const place = at.get(id)
          if (!place) throw new RangeError(`No copy named ${id}`)
          for (const c of place[0]) { c.setMatrixAt(place[1], matrix.fromArray(value.elements ?? value)); c.instanceMatrix.needsUpdate = true; c.boundingSphere = null }
        },
        dispose() { if (gone) return; gone = true; batch.removeFromParent(); for (const c of all) c.dispose() }
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      group.removeFromParent()
      for (const x of meshes) x.geometry.dispose()
      for (const s of slots) pantry.release(s)
    }
  }
  for (const p of parts) pantry.state(p.slot, p.state)
  if (Object.keys(plan.state).length) dish.setState(plan.state)
  return dish
}
