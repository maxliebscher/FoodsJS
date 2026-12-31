import { clamp, mix, smooth } from './math.js'

// A visual model of heat and time. It decides how food looks, not whether it
// is safe to eat. No Three.js, no clock: same input, same answer.
//   lag     days at 20 °C before the first colony shows in the open
//   spread  days from first spot to fully overgrown
//   dry     how fast it stales or shrivels, 1/days
//   rot     bacterial collapse, 1/days
//   thick   metres that heat has to cross
//   core    °C at which it counts as cooked. brown: how readily it browns
//   rise    height of the raw dough relative to the baked piece
const stuff = {
  bread:   { lag: 5, spread: 7, dry: .22, rot: 0, thick: .09, core: 96, brown: 1, rise: .58 },
  flatbread:{ lag: 6, spread: 8, dry: .5, rot: 0, thick: .015, core: 90, brown: 1.2, rise: .8 },
  cake:    { lag: 7, spread: 8, dry: .2, rot: .01, thick: .07, core: 94, brown: 1.1, rise: .62 },
  pie:     { lag: 4, spread: 6, dry: .1, rot: .07, thick: .05, core: 84, brown: 1.1, rise: .85 },
  rusk:    { lag: 400, spread: 200, dry: .01, rot: 0, thick: .02, core: 90, brown: 1, rise: .9 },
  fruit:   { lag: 9, spread: 9, dry: .035, rot: .06, thick: .06, core: 85, brown: .5 },
  berry:   { lag: 2.4, spread: 3.5, dry: .1, rot: .16, thick: .015, core: 80, brown: .3 },
  dried:   { lag: 220, spread: 150, dry: .004, rot: 0, thick: .015, core: 80, brown: .8 },
  leaf:    { lag: 7, spread: 9, dry: .34, rot: .13, thick: .002, core: 75, brown: .8 },
  root:    { lag: 18, spread: 18, dry: .045, rot: .03, thick: .05, core: 92, brown: .8 },
  bulb:    { lag: 70, spread: 45, dry: .01, rot: .006, thick: .05, core: 90, brown: .8 },
  cooked:  { lag: 3.4, spread: 5, dry: .1, rot: .14, thick: .03, core: 90, brown: .7 },
  pickled: { lag: 30, spread: 24, dry: .07, rot: .012, thick: .02, core: 80, brown: .5 },
  meat:    { lag: 4.5, spread: 8, dry: .11, rot: .22, thick: .08, core: 78, brown: 1.1 },
  cured:   { lag: 45, spread: 45, dry: .03, rot: .012, thick: .04, core: 74, brown: 1.2 },
  fish:    { lag: 4, spread: 7, dry: .15, rot: .38, thick: .035, core: 62, brown: .9 },
  egg:     { lag: 8, spread: 10, dry: .1, rot: .09, thick: .04, core: 80, brown: .6 },
  cheese:  { lag: 12, spread: 20, dry: .06, rot: .015, thick: .04, core: 70, brown: 1.1 },
  dairy:   { lag: 3.6, spread: 6, dry: .1, rot: .1, thick: .03, core: 80, brown: .9 },
  porridge:{ lag: 3, spread: 5, dry: .13, rot: .09, thick: .05, core: 92, brown: .5 },
  soup:    { lag: 3.2, spread: 5, dry: .03, rot: .1, thick: .06, core: 95, brown: .15 },
  sweet:   { lag: 120, spread: 90, dry: .008, rot: 0, thick: .02, core: 80, brown: 1 },
  honey:   { lag: 1e6, spread: 1, dry: 0, rot: 0, thick: .02, core: 60, brown: .6 },
  drink:   { lag: 14, spread: 20, dry: 0, rot: 0, thick: .06, core: 95, brown: 0 },
  ware:    { lag: 1e6, spread: 1, dry: 0, rot: 0, thick: .01, core: 1e6, brown: 0 }
}
export const stuffs = Object.freeze(Object.fromEntries(Object.entries(stuff).map(([k, v]) => [k, Object.freeze({ rise: 1, ...v })])))
export const freshState = Object.freeze({ cook: 1, brown: 0, mould: 0, wilt: 0, rot: 0, wet: 0, dust: 0 })
const need = name => { if (!Object.hasOwn(stuffs, name)) throw new RangeError('Unknown foodstuff ' + name); return stuffs[name] }
const finite = (name, value) => { if (typeof value !== 'number' || !Number.isFinite(value)) throw new RangeError(`${name} must be a finite number`) }

/** Pace of decay relative to 20 °C. Stops in frost, collapses above 45 °C. */
export const pace = temp => {
  finite('temp', temp)
  if (temp <= -12 || temp >= 60) return 0
  return Math.pow(2.5, (temp - 20) / 10) * smooth(-12, 3, temp) * (1 - smooth(42, 60, temp))
}

/**
 * Appearance after `days`. Absolute, so scrubbing backwards is free.
 * humidity 0..1, covered = under a lid or bell, where air stands still.
 */
export function age(name, { days = 0, temp = 20, humidity = .55, covered = false } = {}) {
  const f = need(name)
  if (!(days >= 0) || !Number.isFinite(days)) throw new RangeError('days must be a finite number from 0')
  finite('temp', temp)
  if (typeof humidity !== 'number' || Number.isNaN(humidity)) throw new RangeError('humidity must be a number clamped to 0 to 1')
  if (typeof covered !== 'boolean') throw new TypeError('covered must be a boolean')
  // Capped, because Infinity times a rate of zero is not a number.
  const t = Math.min(days * pace(temp), Number.MAX_VALUE), air = covered ? Math.max(.9, clamp(humidity)) : clamp(humidity)
  const wilt = 1 - Math.exp(-t * f.dry * (1.25 - air) * 1.4)
  // Anything that dries out faster than spores settle is left as a husk.
  const moist = smooth(.15, .65, air) * (1 - .55 * wilt * smooth(.75, .4, air))
  const lag = f.lag / mix(.55, 1.45, air)
  const mould = clamp(1 - Math.exp(-((Math.max(0, t - lag) / f.spread) ** 1.4))) * moist
  const rot = (1 - Math.exp(-((t * f.rot) ** 1.5))) * mix(.45, 1, air)
  return { wilt: clamp(wilt), mould, rot }
}

// Surface temperature and how briskly heat enters, per method.
const ways = {
  boil:  { limit: 100, enter: 1.5, dry: 0 },
  steam: { limit: 100, enter: 1.2, dry: 0 },
  bake:  { limit: 260, enter: 1, dry: 1 },
  roast: { limit: 280, enter: .85, dry: 1 },
  fry:   { limit: 210, enter: 1.3, dry: 9 },
  grill: { limit: 290, enter: 1.1, dry: 5 },
  smoke: { limit: 110, enter: .4, dry: .4 }
}
export const methods = Object.freeze(Object.keys(ways))
/** Core temperature, doneness and browning after `minutes` at `temp` °C. */
export function cook(name, { method = 'bake', temp = 200, minutes = 0, start = 20, thickness } = {}) {
  const f = need(name), way = Object.hasOwn(ways, method) && ways[method]
  if (!way) throw new RangeError('Unknown method ' + method)
  if (!(minutes >= 0) || !Number.isFinite(minutes)) throw new RangeError('minutes must be a finite number from 0')
  if (typeof temp !== 'number' || Number.isNaN(temp) || temp === -Infinity) throw new RangeError('temp must be a number greater than -Infinity')
  finite('start', start)
  if (thickness != null && (typeof thickness !== 'number' || !Number.isFinite(thickness) || thickness <= 0)) throw new RangeError('thickness must be a finite number greater than 0')
  const surface = Math.min(temp, way.limit), d = thickness ?? f.thick
  // First term of the slab solution, alpha = 1.4e-7 m²/s. Water pins the core at 100 °C.
  const tau = 4 * (d / 2) ** 2 / (Math.PI ** 2 * 1.4e-7) / way.enter / 60 + .4
  const core = Math.min(100, surface - (surface - start) * Math.exp(-minutes / tau))
  // Food that goes in hotter than its done temperature is done as soon as it has spent any time there.
  const done = start > f.core ? (minutes > 0 ? 1 : 0) : start === f.core ? (core >= f.core ? 1 : 0) : clamp((core - start) / (f.core - start))
  const crust = Math.max(0, minutes - tau * .12) * f.brown * way.dry * Math.exp((surface - 200) / 40) / 70
  const smoke = method === 'smoke' ? minutes / 900 * f.brown : 0
  const toast = crust + smoke
  return { core, cook: way.dry ? done * clamp(.35 + toast) : done, brown: Math.max(0, toast - 1), toast }
}
/** Fold a cooking result and an ageing result into one state for `setState`. */
export function serve(heat, time) {
  const state = { ...freshState, ...(heat && { cook: heat.cook, brown: heat.brown }), ...time }
  const limits = { cook: [0, 1], brown: [0, 3], mould: [0, 1], wilt: [0, 1], rot: [0, 1], wet: [0, 1], dust: [0, 1] }
  for (const [key, range] of Object.entries(limits)) {
    const value = state[key]
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new RangeError(`${key} must be a finite number`)
    if (value < range[0] || (key !== 'brown' && value > range[1])) throw new RangeError(key === 'brown' ? 'brown must be 0 or greater' : `${key} must be ${range[0]} to ${range[1]}`)
  }
  return state
}
