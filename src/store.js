import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three'
import { cloudVolume, cellVolume } from './grain.js'
import { skins, skinNames } from './skins.js'
import { rgb } from './math.js'

// What both materials read: a row of numbers per surface, the state of every
// part and two noise volumes. Nothing here depends on the renderer.
function skinTable() {
  const W = 7, data = new Float32Array(skinNames.length * W * 4)
  skinNames.forEach((name, row) => {
    const s = skins[name]
    data.set([
      ...rgb(s.alt), s.altAmt, ...rgb(s.speck), s.speckAmt, ...rgb(s.raw), s.rawAmt, ...rgb(s.rot), s.powder,
      s.rough, s.metal, s.bump, s.scale, s.dots, s.trans, s.pit, s.airy, s.mould, s.wilt, s.char, 0
    ], row * W * 4)
  })
  return floats(data, W, skinNames.length)
}
function floats(data, w, h) {
  const t = new DataTexture(data, w, h, RGBAFormat, FloatType)
  t.minFilter = t.magFilter = NearestFilter
  t.needsUpdate = true
  return t
}
/** Textures and slot bookkeeping. `owned` is disposed together with them. */
export function createStore(capacity, rows = Infinity) {
  const maxCapacity = 16_384
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > maxCapacity) throw new RangeError(`capacity must be an integer from 1 to ${maxCapacity}`)
  // Four texels per slot. More slots than `rows` wrap into further columns.
  const W = 4, height = Math.min(capacity, rows), columns = Math.ceil(capacity / height)
  const data = new Float32Array(height * columns * W * 4), slots = floats(data, W * columns, height)
  slots.name = 'foods.state'
  const skinRows = skinTable(), cloud = cloudVolume(), cells = cellVolume()
  const free = Array.from({ length: capacity }, (_, i) => capacity - 1 - i), active = new Set()
  let disposed = false
  const write = (slot, texel, values) => { data.set(values, (((slot % height) * columns + Math.floor(slot / height)) * W + texel) * 4); slots.needsUpdate = true }
  return {
    slots, skinRows, cloud, cells,
    /** The members every pantry has. */
    pantry: owned => ({
      capacity,
      get used() { return active.size },
      allocate() {
        if (disposed) throw new Error('Pantry is disposed')
        if (!free.length) throw new RangeError(`Pantry is full. Create it with a capacity above ${capacity}`)
        const slot = free.pop()
        active.add(slot)
        return slot
      },
      release(slot) { if (active.delete(slot)) free.push(slot) },
      pivot: (slot, x, y, z, reach, shrink = 0) => { write(slot, 1, [x, y, z, reach]); write(slot, 3, [shrink, 0, 0, 0]) },
      state: (slot, s) => { write(slot, 0, [s.cook, s.brown, s.mould, s.wilt]); write(slot, 2, [s.rise, s.wet, s.dust, s.rot]) },
      dispose() {
        if (disposed) return
        disposed = true
        for (const x of [...owned, slots, skinRows, cloud, cells]) x.dispose()
      }
    })
  }
}

export function checkStrength(strength) {
  if (typeof strength !== 'number' || !Number.isFinite(strength) || strength < 0 || !Number.isFinite(Math.fround(strength))) throw new RangeError('strength must fit the finite non-negative Float32 range')
}

export function checkColor(color) {
  if (typeof color === 'number' && (!Number.isInteger(color) || color < 0 || color > 0xffffff)) throw new RangeError('color must be a 24-bit integer from 0 to 16777215')
}

export function checkDirection(direction) {
  for (const axis of ['x', 'y', 'z']) if (typeof direction?.[axis] !== 'number' || !Number.isFinite(direction[axis])) throw new RangeError(`${axis} must be a finite number`)
}

/** Three sheets of vapour over every source, as x, y, z and size. */
export function steamSeats(sources) {
  if (!Array.isArray(sources)) throw new TypeError('sources must be an array')
  for (const source of sources) {
    if (!source || source.position == null || source.position.length !== 3) throw new TypeError('Each steam source needs a three-number position')
    for (const [axis, value] of ['x', 'y', 'z'].map((axis, i) => [axis, source.position[i]])) {
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new RangeError(`${axis} must be a finite number`)
    }
    const size = source.size === undefined ? .1 : source.size
    if (typeof size !== 'number' || !Number.isFinite(size) || size < 0) throw new RangeError('size must be a finite number from 0')
  }
  const count = sources.length * 3, seat = new Float32Array(count * 4)
  sources.forEach(({ position: [x, y, z], size = .1 }, i) => {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + i, values = [x + Math.cos(a) * size * .3, y, z + Math.sin(a) * size * .3, size * (.8 + .25 * k)]
      if (values.some(value => !Number.isFinite(value) || !Number.isFinite(Math.fround(value)))) throw new RangeError('Steam source position and size must fit the finite Float32 range')
      seat.set(values, (i * 3 + k) * 4)
    }
  })
  return { count, seat }
}
