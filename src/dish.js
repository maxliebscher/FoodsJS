import { Group, InstancedMesh, Matrix4, Mesh } from 'three'
import { Mesher, toGeometry } from './mesher.js'
import { levelNames, levels, simplify } from './simplify.js'
import { dishes } from './dishes.js'
import { checkPlan, checkState, planFood } from './plan.js'
import { age as ageOf, cook as cookOf, freshState, stuffs } from './kitchen.js'
import { hash } from './math.js'
import { skins, skinNames } from './skins.js'

const checkLevel = level => { if (!levelNames.includes(level)) throw new RangeError('Expected near, mid or far') }
function draft(recipe, plan) {
  const m = new Mesher({ seed: plan.seed })
  recipe.build(m, { left: plan.left })
  m.occlude(recipe.hangs || recipe.tall ? .5 : 1)
  return m
}
const near = (m, slots) => ({ body: m.geometry('body', slots), glass: m.geometry('glass', slots) })
function lighter(from, level) {
  const cut = g => g && toGeometry(simplify(Object.fromEntries([...Object.entries(g.attributes).map(([k, a]) => [k, a.array]), ['index', g.index.array]]), levels[level]))
  return { body: cut(from.body), glass: cut(from.glass) }
}

/**
 * Builds one dish. `group` holds a single opaque mesh, plus one more when
 * there is glass. Give every dish in a scene the same pantry.
 *
 * `lod` is the level shown by `group` and by batches that ask for no other.
 * All levels of a dish share its slots, so they cook and age together.
 */
export function buildFood(plan, { pantry, detail = 'near', lod = detail, shadows = true } = {}) {
  if (typeof plan === 'string') plan = planFood(plan)
  checkPlan(plan)
  if (!pantry?.allocate) throw new TypeError('buildFood needs a pantry from createPantry()')
  checkLevel(lod)
  // Levels built later must match the slots handed out now, whatever happens to the plan in between.
  const made = { seed: plan.seed, left: plan.left }
  const recipe = dishes[plan.kind], m = draft(recipe, made), items = m.items
  if (pantry.capacity - pantry.used < m.items.length) throw new RangeError(`Pantry is full. ${plan.kind} needs ${m.items.length} slots`)
  const slots = m.items.map(() => pantry.allocate()), group = new Group(), meshes = []
  // Lighter levels are cut from the near mesh on first use. A dish that shows a light one does not keep the heavy one.
  const shapes = {}
  const disposeShape = s => { s?.body?.dispose(); s?.glass?.dispose() }
  const shape = (level, from) => {
    if (shapes[level]) return shapes[level]
    if (level === 'near') return (shapes.near = from ?? near(draft(recipe, made), slots))
    const source = from ?? shapes.near ?? near(draft(recipe, made), slots)
    try { return (shapes[level] = lighter(source, level)) }
    finally { if (source !== shapes.near) disposeShape(source) }
  }
  shape(lod, near(m, slots))
  for (const name of ['body', 'glass']) {
    const geometry = shapes[lod][name]
    if (!geometry) continue
    const mesh = new Mesh(geometry, pantry[name])
    if (pantry.depth) { mesh.customDepthMaterial = pantry.depth; mesh.customDistanceMaterial = pantry.distance }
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
  const lo = [0, 1, 2].map(c => Math.min(...items.map(i => i.lo[c]))), hi = [0, 1, 2].map(c => Math.max(...items.map(i => i.hi[c])))
  const footprint = Object.freeze({ minX: lo[0], maxX: hi[0], minZ: lo[2], maxZ: hi[2], height: hi[1] })
  const names = [...new Set(parts.filter(p => p.stuff !== 'ware').map(p => p.name))]
  let disposed = false
  const live = () => { if (disposed) throw new Error('Dish is disposed') }
  const select = name => { if (name !== undefined && !names.includes(name)) throw new RangeError(`${plan.kind} has no part ${name}`); return parts.filter(p => p.stuff !== 'ware' && (name === undefined || p.name === name)) }
  // Fire has no upper end, the state does: brown saturates at 3.
  const put = (p, s) => { Object.assign(p.state, s); p.state.brown = Math.min(3, p.state.brown); pantry.state(p.slot, p.state) }
  const dish = {
    plan, group, footprint, parts: names, slots: slots.length,
    get lod() { return lod },
    get triangles() { return meshes.reduce((n, x) => n + x.geometry.index.count / 3, 0) },
    /** Shows another level in `group`. Batches keep theirs. */
    setLod(level) { live(); checkLevel(level); const s = shape(level); lod = level; for (const x of meshes) x.geometry = s[x.name.split('.').at(-1)]; return dish },
    /** Absolute values, for the whole dish or one named part. */
    setState(state, part) {
      live()
      // What getState() and serve() hand out goes straight back in: rise belongs to the dough, and put() caps the browning.
      if (state && typeof state === 'object' && !Array.isArray(state)) { const { rise, ...rest } = state; state = rest }
      checkState(Number.isFinite(state?.brown) && state.brown > 3 ? { ...state, brown: 3 } : state)
      for (const p of select(part)) put(p, state)
      return dish
    },
    /** A dish of ware alone has nothing that changes and reads as fresh. */
    getState(part) { return { ...(select(part)[0]?.state ?? { ...freshState, rise: stuffs.ware.rise }) } },
    /** Let it stand. Absolute days since serving, so time can run backwards. */
    age(options, part) {
      live(); const o = options ?? {}, days = o.days
      if (typeof days !== 'number' || !Number.isFinite(days) || days < 0) throw new RangeError('days must be a finite number from 0')
      for (const p of select(part)) put(p, ageOf(p.stuff, { ...o, days: days * p.luck }))
      return dish
    },
    /** Cook from raw. Returns the least finished part. */
    cook(options, part) {
      live()
      const done = select(part).map(p => { const h = cookOf(p.stuff, options); put(p, { cook: h.cook, brown: h.brown }); return { part: p.name, ...h } })
      // Ware alone is never raw. The kitchen still checks the options and warms it.
      if (!done.length) return { part: '', ...cookOf('ware', options), cook: 1 }
      return done.reduce((a, b) => b.cook < a.cook ? b : a)
    },
    /**
     * Copies of this dish, one matrix each, in one draw call per 256, or a single one with WebGLRenderer.
     * They share its state: cooking or ageing the dish changes every copy, whatever its level.
     */
    instantiate(rows, { lod: level = lod } = {}) {
      live(); checkLevel(level)
      if (!Array.isArray(rows) || !rows.length) throw new RangeError('instantiate needs at least one row')
      const ids = rows.map(r => r.id)
      if (ids.some(id => typeof id !== 'string') || new Set(ids).size < ids.length) throw new RangeError('Every row needs its own id')
      const batch = new Group(), at = new Map(), all = [], matrix = new Matrix4(), size = pantry.batchLimit ?? 256, cut = shape(level)
      batch.name = group.name + '.batch'
      for (let from = 0; from < rows.length; from += size) {
        const part = rows.slice(from, from + size)
        const copies = meshes.map(mesh => {
          const copy = new InstancedMesh(cut[mesh.name.split('.').at(-1)], mesh.material, part.length)
          copy.name = mesh.name; copy.customDepthMaterial = mesh.customDepthMaterial; copy.customDistanceMaterial = mesh.customDistanceMaterial; copy.castShadow = mesh.castShadow; copy.receiveShadow = mesh.receiveShadow
          copy.userData.from = from
          batch.add(copy); all.push(copy)
          return copy
        })
        part.forEach((row, i) => { at.set(row.id, [copies, i]); for (const c of copies) c.setMatrixAt(i, matrix.fromArray(row.matrix.elements ?? row.matrix)) })
        for (const c of copies) c.computeBoundingSphere()
      }
      let gone = false
      return {
        group: batch, ids, lod: level,
        idAt: (mesh, index) => all.includes(mesh) && Number.isInteger(index) && index >= 0 && index < mesh.count ? ids[mesh.userData.from + index] : undefined,
        setMatrix(id, value) {
          if (gone) throw new Error('Batch is disposed')
          const place = at.get(id)
          if (!place) throw new RangeError(`No copy named ${id}`)
          for (const c of place[0]) { c.setMatrixAt(place[1], matrix.fromArray(value.elements ?? value)); c.instanceMatrix.needsUpdate = true; c.boundingSphere = c.boundingBox = null }
        },
        dispose() { if (gone) return; gone = true; batch.removeFromParent(); for (const c of all) c.dispose() }
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      group.removeFromParent()
      for (const s of Object.values(shapes)) for (const g of Object.values(s)) g?.dispose()
      for (const s of slots) pantry.release(s)
    }
  }
  for (const p of parts) pantry.state(p.slot, p.state)
  if (Object.keys(plan.state).length) dish.setState(plan.state)
  return dish
}
