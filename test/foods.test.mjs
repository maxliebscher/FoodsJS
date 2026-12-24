import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4 } from 'three/webgpu'
import { Mesher } from '../src/mesher.js'
import { dishes } from '../src/dishes.js'
import { kinds, planFood, checkPlan, fitsYear, describeFood, regions } from '../src/plan.js'
import { tables } from '../src/tables.js'
import { age, cook, stuffs } from '../src/kitchen.js'
import { buildFood, createPantry } from '../src/index.js'

const mesh = (kind, detail = 'near', left = 1, seed = 7) => { const m = new Mesher({ seed, detail }); dishes[kind].build(m, { left }); return m }

test('a plan is reproducible and survives JSON', () => {
  const plan = planFood('stollen', { seed: 1474, left: .5, state: { mould: .2 } })
  assert.deepEqual(checkPlan(JSON.parse(JSON.stringify(plan))), plan)
  assert.deepEqual(mesh('apple' in dishes ? 'apple' : 'applebowl').body.position, mesh('applebowl').body.position)
  assert.notDeepEqual(mesh('applebowl', 'near', 1, 1).body.position, mesh('applebowl', 'near', 1, 2).body.position)
})
test('bad input is refused', () => {
  assert.throws(() => planFood('unicorn'), RangeError)
  assert.throws(() => planFood('pizza', { left: 0 }), RangeError)
  assert.throws(() => planFood('pizza', { state: { mould: 2 } }), RangeError)
  assert.throws(() => planFood('pizza', { state: { magic: 1 } }), RangeError)
  assert.throws(() => planFood('toString'), RangeError)
  assert.throws(() => age('bread', { days: -1 }), RangeError)
  assert.throws(() => cook('bread', { method: 'laser' }), RangeError)
})
test('no table serves food before its time', () => {
  for (const t of tables) for (const [kind] of t.items) assert.ok(fitsYear(kind, t.year, t.region), `${kind} on the table of ${t.year}`)
  assert.equal(fitsYear('jacketpotatoes', 1450), false)
  assert.equal(fitsYear('pizza', 150), false)
  assert.ok(fitsYear('tamales', 1500) && !fitsYear('tamales', 1500, 'europe'))
  assert.throws(() => fitsYear('pizza', 2000, 'atlantis'), RangeError)
  assert.deepEqual(tables.map(t => t.year), tables.map(t => t.year).sort((a, b) => a - b))
  assert.deepEqual(regions.filter(r => !tables.some(t => t.region === r)), [])
})
test('every dish appears on a table', () => {
  const served = new Set(tables.flatMap(t => t.items.map(i => i[0])))
  assert.deepEqual(kinds.filter(k => !served.has(k)), [])
})
test('time spoils food in a believable order', () => {
  const at = (stuff, days, o) => age(stuff, { days, ...o })
  for (const s of Object.keys(stuffs)) assert.deepEqual(at(s, 0), { wilt: 0, mould: 0, rot: 0 })
  assert.ok(at('berry', 5, { humidity: .8 }).mould > at('fruit', 5, { humidity: .8 }).mould)
  assert.ok(at('fish', 3).rot > at('cured', 3).rot)
  assert.equal(at('honey', 3650).mould, 0)
  assert.ok(at('rusk', 60).mould < .01, 'stollen keeps')
  assert.ok(at('bread', 9, { covered: true }).mould > at('bread', 9, { humidity: .3 }).mould, 'dry air makes stale bread, not mould')
  assert.ok(at('meat', 5, { temp: 4 }).rot < at('meat', 5, { temp: 25 }).rot / 3)
  assert.equal(at('meat', 200, { temp: -18 }).rot, 0)
  let last = -1; for (let d = 0; d < 40; d++) { const x = at('bread', d, { covered: true }).mould; assert.ok(x >= last); last = x }
})
test('heat browns in the oven but not in the pot', () => {
  const loaf = m => cook('bread', { method: 'bake', temp: 220, minutes: m })
  assert.ok(loaf(10).cook < .8 && loaf(55).cook > .95, `${loaf(10).cook} ${loaf(55).cook}`)
  assert.ok(loaf(55).brown < .35 && loaf(180).brown > 1.5, `${loaf(55).brown} ${loaf(180).brown}`)
  assert.equal(cook('meat', { method: 'boil', temp: 300, minutes: 600 }).brown, 0)
  assert.equal(cook('egg', { method: 'boil', temp: 100, minutes: 0 }).cook, 0)
})
test('slots are returned and full pantries say so', () => {
  const pantry = createPantry({ capacity: 40 }), a = buildFood('stollen', { pantry })
  assert.ok(pantry.used > 0)
  a.age({ days: 3 }); a.setState({ dust: 0 }, 'stollen')
  assert.throws(() => a.setState({ dust: 0 }, 'nose'), RangeError)
  assert.throws(() => buildFood('cheesehedgehog', { pantry }), /Pantry is full/)
  a.dispose(); a.dispose()
  assert.equal(pantry.used, 0)
  pantry.dispose()
})
test('catalogue entries are complete', () => {
  assert.ok(kinds.length >= 285)
  for (const k of kinds) { const d = describeFood(k); assert.ok(d.de && d.en && d.size > 0 && Number.isFinite(d.from) && regions.includes(d.place), k) }
  for (const l of ['de', 'en']) assert.equal(new Set(kinds.map(k => describeFood(k)[l])).size, kinds.length, 'two dishes share a name')
  assert.equal(new Set(tables.map(t => t.id)).size, tables.length)
})
test('a cut loaf opens, a whole one stays closed', () => {
  for (const k of ['lyebaguette', 'kaiserroll', 'ryemix', 'seedloaf', 'sourdough', 'baguetteloaf', 'shokupan']) {
    const end = left => { const p = mesh(k, 'near', left).body.position; let x = -1; for (let i = 0; i < p.length; i += 3) x = Math.max(x, p[i]); return x }
    assert.ok(end(.5) < end(1) * .35, k)
  }
})
test('stores keep, and what hangs has a loop to hang by', () => {
  assert.ok(age('bulb', { days: 40 }).mould < .05 && age('leaf', { days: 40 }).wilt > .9)
  const hung = kinds.filter(k => describeFood(k).hangs)
  assert.deepEqual(hung, ['onionrope', 'driedherbs'])
  for (const k of hung) { const p = mesh(k).body.position; let hi = 0; for (let i = 1; i < p.length; i += 3) hi = Math.max(hi, p[i]); assert.ok(Math.abs(hi - describeFood(k).hangs) < .004, `${k}: ${hi}`) }
  assert.ok(tables.every(t => t.items.every(([k, , , , , y = 0]) => !!y === !!describeFood(k).hangs)))
  assert.notDeepEqual(mesh('farmloaf', 'near', .5).body.position.length, mesh('farmloaf').body.position.length)
})

const clearing = kinds.filter(kind => describeFood(kind).clears)
test('a dish that clears goes from served to an empty plate', () => {
  assert.ok(clearing.length > 40)
  const pantry = createPantry()
  for (const kind of clearing) {
    const eaten = [1, .5, .05, 0].map(left => {
      const m = new Mesher({ seed: 7, detail: 'near' })
      dishes[kind].build(m, { left })
      let r = 0, lo = 1, hi = 0, food = 0, level = 0
      for (const p of [m.body.position, m.glass.position]) for (let i = 0; i < p.length; i += 3) { if (![p[i], p[i + 1], p[i + 2]].every(Number.isFinite)) assert.fail(`${kind} breaks at ${left}`); r = Math.max(r, Math.hypot(p[i], p[i + 2])); lo = Math.min(lo, p[i + 1]); hi = Math.max(hi, p[i + 1]) }
      assert.ok(lo > -.004 && lo < .006 && hi < (dishes[kind].tall ?? .3), `${kind} leaves the table at ${left}: ${lo} ${hi}`)
      assert.ok(r < dishes[kind].size + .045, `${kind} is wider than it says at ${left}: ${r}`)
      // Volume is hard to come by here, the area of the food is a fair stand-in.
      for (const { position: q, index, food: tag } of [m.body, m.glass]) for (let i = 0; i < index.length; i += 3) {
        if (m.items[tag[index[i] * 3]].stuff === 'ware') continue
        const [a, b, c] = [0, 1, 2].map(k => index[i + k] * 3), u = [0, 1, 2].map(k => q[b + k] - q[a + k]), v = [0, 1, 2].map(k => q[c + k] - q[a + k])
        level = Math.max(level, q[a + 1])
        food += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2
      }
      // Foam clings to the wall, so a drink is judged by how high it stands.
      return describeFood(kind).course === 'drink' ? level : food
    })
    // Oysters leave their shells.
    assert.ok(eaten[1] < eaten[0] && eaten[3] < eaten[1] && eaten[3] < eaten[0] * (kind === 'oysters' || describeFood(kind).course === 'drink' ? 1 : .8), `${kind} does not get less: ${eaten}`)
    // Even an empty plate can stand, be cooked and be cleared away.
    const dish = buildFood(planFood(kind, { left: 0 }), { pantry })
    dish.age({ days: 3, temp: 20 }); dish.cook({ method: 'bake', temp: 180, minutes: 5 }); dish.dispose()
  }
  assert.equal(pantry.used, 0)
})

test('the footprint is measured where the dish stands', () => {
  const pantry = createPantry(), { footprint: f } = buildFood(planFood('lambmint'), { pantry })
  assert.ok(Math.abs(f.maxX + f.minX) < .004 && f.maxX > .12 && f.maxX < .14 && f.height > .03 && f.height < .06)
})

test('a cut body ends at the plane and is closed there', () => {
  const m = new Mesher({ seed: 7, detail: 'near' })
  m.item('ball', 'cheese', () => m.cut([.01, 0, 0], [1, 0, 0], { skin: 'cheese', tint: 0xffffff }, () => m.ball(.03, { skin: 'rind', tint: 0 })))
  const p = m.body.position, x = []
  for (let i = 0; i < p.length; i += 3) x.push(p[i])
  assert.ok(Math.max(...x) < .0101 && Math.min(...x) < -.029)
  assert.ok(x.filter(v => Math.abs(v - .01) < 1e-5).length > 20)
})
test('copies of a dish share its geometry and answer to their ids', () => {
  const pantry = createPantry(), dish = buildFood(planFood('champagne'), { pantry }), used = pantry.used
  const place = i => { const m = new Matrix4().makeTranslation(i, 0, 0); return i % 2 ? m : m.toArray() }
  const batch = dish.instantiate(Array.from({ length: 300 }, (_, i) => ({ id: `seat-${i}`, matrix: place(i) })))
  assert.equal(pantry.used, used)
  assert.equal(batch.group.children.length, 2 * dish.group.children.length)
  assert.ok(batch.group.children.every(c => c.count <= 256 && dish.group.children.some(m => m.geometry === c.geometry)))
  const last = batch.group.children.at(-1), at = new Matrix4()
  assert.equal(batch.idAt(last, 43), 'seat-299')
  assert.equal(batch.idAt(dish.group.children[0], 0), undefined)
  batch.setMatrix('seat-299', new Matrix4().makeTranslation(0, 7, 0)); last.getMatrixAt(43, at)
  assert.equal(at.elements[13], 7)
  assert.throws(() => batch.setMatrix('nobody', at), RangeError)
  assert.throws(() => dish.instantiate([]), RangeError)
  assert.throws(() => dish.instantiate([{ id: 'a', matrix: at }, { id: 'a', matrix: at }]), RangeError)
  batch.dispose(); batch.dispose(); dish.dispose()
  assert.equal(pantry.used, 0)
  assert.throws(() => dish.instantiate([{ id: 'a', matrix: at }]), /disposed/)
})
