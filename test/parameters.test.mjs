import test from 'node:test'
import assert from 'node:assert/strict'
import { age, buildFood, checkPlan, cook, createPantry, createSteam, fitsYear, pace, planFood, serve } from '../src/index.js'

test('numeric planning and year inputs fail with named ranges', () => {
  assert.throws(() => planFood('stollen', { left: '0.5' }), /left must be a finite number from 0.1 to 1/)
  assert.throws(() => checkPlan({ ...planFood('stollen'), left: NaN }), /left must be a finite number from 0.1 to 1/)
  assert.throws(() => fitsYear('stollen', Infinity), /year must be a finite number/)
  assert.equal(fitsYear('stollen', 0), false)
  const pantry = createPantry(), dish = buildFood(planFood('stollen'), { pantry })
  assert.throws(() => dish.age({ days: '7' }), /days must be a finite number from 0/)
  dish.dispose(); pantry.dispose()
})

test('ageing and cooking reject values that poison their results', () => {
  assert.throws(() => pace(NaN), /temp must be a finite number/)
  assert.throws(() => age('bread', { days: 1, temp: Infinity }), /temp must be a finite number/)
  assert.throws(() => age('bread', { days: 1, humidity: NaN }), /humidity must be a number clamped to 0 to 1/)
  assert.deepEqual(age('bread', { days: 20, temp: 1e100 }), { wilt: 0, mould: 0, rot: 0 })
  assert.deepEqual(age('bread', { days: 9, humidity: 2, covered: true }), age('bread', { days: 9, humidity: 1, covered: true }))
  assert.deepEqual(age('bread', { days: 9, humidity: Infinity }), age('bread', { days: 9, humidity: 1 }))
  assert.throws(() => cook('bread', { temp: NaN }), /temp must be a number greater than -Infinity/)
  assert.throws(() => cook('bread', { start: Infinity }), /start must be a finite number/)
  assert.throws(() => cook('bread', { thickness: 0 }), /thickness must be a finite number greater than 0/)
  assert.throws(() => cook('bread', { thickness: '0.1' }), /thickness must be a finite number greater than 0/)
  assert.throws(() => cook('bread', { method: 'toString' }), /Unknown method toString/)
  assert.ok(Number.isFinite(cook('bread', { start: 96 }).cook))
  assert.equal(cook('bread', { start: 100 }).cook, 0)
  assert.deepEqual(cook('bread', { temp: Infinity }), cook('bread', { temp: 260 }))
  assert.ok(Number.isFinite(cook('bread', { minutes: 1e100 }).brown))
})

test('pantry, steam and served state reject non-finite numeric values', () => {
  for (const capacity of [0, -1, NaN, Infinity, '7', 1e100, 16385]) assert.throws(() => createPantry({ capacity }), /capacity must be an integer from 1 to 16384/)
  assert.throws(() => createSteam([{ position: [0, 0, 0] }], { strength: NaN }), /strength must fit the finite non-negative Float32 range/)
  assert.throws(() => createSteam([{ position: [0, 0, 0] }], { color: NaN }), /color must be a 24-bit integer from 0 to 16777215/)
  assert.throws(() => createSteam([{ position: [0, 0, 0], size: 1e100 }]), /finite Float32 range/)
  const pantry = createPantry()
  assert.throws(() => pantry.setSun({ x: 0, y: 1, z: 0 }, 0xffffff, Infinity), /strength must fit the finite non-negative Float32 range/)
  assert.throws(() => pantry.setSun({ x: NaN, y: 1, z: 0 }), /x must be a finite number/)
  assert.throws(() => pantry.setSun({ x: 0, y: 1, z: 0 }, Infinity), /color must be a 24-bit integer from 0 to 16777215/)
  pantry.setSun({ x: 1e200, y: 0, z: 0 })
  pantry.dispose()
  const steam = createSteam([{ position: [0, 0, 0] }])
  assert.throws(() => { steam.time = NaN }, /time must fit the finite Float32 range/)
  steam.time = -1
  assert.equal(steam.time, -1)
  steam.dispose()
  assert.throws(() => serve({ cook: NaN, brown: 0 }, null), /cook must be a finite number/)
  const heat = cook('bread', { minutes: 10000 }), served = serve(heat, age('bread', { days: 1 }))
  assert.ok(heat.brown > 3)
  assert.equal(served.brown, heat.brown)
  assert.equal(serve(null, null).cook, 1)
})
