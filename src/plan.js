import { dishes } from './dishes.js'
import { hash } from './math.js'

export const regions = Object.freeze(['europe', 'orient', 'africa', 'asia', 'americas', 'oceania', 'edge'])
/** First plausible year of a travelling ingredient, per region. Guards tables against anachronisms. */
const travel = {
  potato:    { americas: -8000, europe: 1650, asia: 1700, orient: 1800, africa: 1850, oceania: 1800, edge: 1700 },
  tomato:    { americas: -500, europe: 1700, orient: 1800, asia: 1850, africa: 1800, oceania: 1820, edge: 1850 },
  maize:     { americas: -7000, europe: 1550, africa: 1550, asia: 1570, orient: 1600, oceania: 1800, edge: 1700 },
  paprika:   { americas: -5000, europe: 1560, asia: 1560, africa: 1560, orient: 1600, oceania: 1850, edge: 1800 },
  cocoa:     { americas: -3000, europe: 1600, orient: 1700, asia: 1700, africa: 1850, oceania: 1800, edge: 1750 },
  peanut:    { americas: -5000, africa: 1560, asia: 1600, europe: 1800, orient: 1850, oceania: 1850, edge: 1900 },
  cassava:   { americas: -5000, africa: 1560, asia: 1800, europe: 1950, orient: 1950, oceania: 1850, edge: 1950 },
  pineapple: { americas: -1000, europe: 1900, asia: 1600, africa: 1650, orient: 1900, oceania: 1840, edge: 1900 },
  coffee:    { africa: 1400, orient: 1500, asia: 1670, europe: 1670, americas: 1720, oceania: 1790, edge: 1700 },
  tea:       { asia: -100, orient: 1600, europe: 1640, africa: 1750, americas: 1680, oceania: 1790, edge: 1700 },
  swede:     { europe: 1650, americas: 1800, asia: 1880, africa: 1900, orient: 1900, oceania: 1840, edge: 1800 }
}
export const arrivals = Object.freeze(Object.fromEntries(Object.entries(travel).map(([k, v]) => [k, Object.freeze(v)])))
export const kinds = Object.freeze(Object.keys(dishes))
const known = kind => { if (!Object.hasOwn(dishes, kind)) throw new RangeError('Unknown dish ' + kind); return dishes[kind] }

/** What the catalogue knows about a dish. No geometry, no Three.js. */
export function describeFood(kind) {
  const { id, de, en, course, from, size, place, hot = false, hangs = 0, clears = false, needs = [] } = known(kind)
  return { kind: id, de, en, course, from, place, size, hot, hangs, clears, needs: [...needs] }
}
export function fitsYear(kind, year, region = known(kind).place) {
  const d = known(kind)
  if (!regions.includes(region)) throw new RangeError('Unknown region ' + region)
  if (typeof year !== 'number' || !Number.isFinite(year)) throw new RangeError('year must be a finite number')
  return year >= d.from && (d.needs ?? []).every(n => year >= arrivals[n][region])
}
export function planFood(kind, { seed = hash(kind), left = 1, state = {} } = {}) {
  return checkPlan({ revision: 1, kind, seed, left, state: { ...state } })
}
const limits = { cook: [0, 1], brown: [0, 3], mould: [0, 1], wilt: [0, 1], rot: [0, 1], wet: [0, 1], dust: [0, 1] }
export function checkState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) throw new TypeError('state must be an object')
  for (const [key, value] of Object.entries(state)) {
    const l = Object.hasOwn(limits, key) && limits[key]
    if (!l) throw new RangeError('Unknown state ' + key)
    if (typeof value !== 'number' || !(value >= l[0] && value <= l[1])) throw new RangeError(`${key} must be ${l[0]} to ${l[1]}`)
  }
  return state
}
export function checkPlan(plan) {
  if (plan?.revision !== 1) throw new RangeError('Unsupported plan revision')
  known(plan.kind)
  if (!Number.isInteger(plan.seed) || plan.seed < 0 || plan.seed > 0xffffffff) throw new RangeError('seed must be an unsigned 32-bit integer')
  // Dishes that clear go down to an empty plate, everything else keeps a remainder.
  const least = dishes[plan.kind].clears ? 0 : .1
  if (typeof plan.left !== 'number' || !Number.isFinite(plan.left) || !(plan.left >= least && plan.left <= 1)) throw new RangeError(`left must be a finite number from ${least} to 1`)
  checkState(plan.state)
  return plan
}
