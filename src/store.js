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
export function createStore(capacity) {
  const W = 4, data = new Float32Array(capacity * W * 4), slots = floats(data, W, capacity)
  slots.name = 'foods.state'
  const skinRows = skinTable(), cloud = cloudVolume(), cells = cellVolume()
  const free = Array.from({ length: capacity }, (_, i) => capacity - 1 - i)
  let disposed = false
  const write = (slot, texel, values) => { data.set(values, (slot * W + texel) * 4); slots.needsUpdate = true }
  return {
    slots, skinRows, cloud, cells,
    /** The members every pantry has. */
    pantry: owned => ({
      capacity,
      get used() { return capacity - free.length },
      allocate() {
        if (disposed) throw new Error('Pantry is disposed')
        if (!free.length) throw new RangeError(`Pantry is full. Create it with a capacity above ${capacity}`)
        return free.pop()
      },
      release(slot) { free.push(slot) },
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

/** Three sheets of vapour over every source, as x, y, z and size. */
export function steamSeats(sources) {
  const count = sources.length * 3, seat = new Float32Array(count * 4)
  sources.forEach(({ position: [x, y, z], size = .1 }, i) => { for (let k = 0; k < 3; k++) { const a = k * 2.1 + i; seat.set([x + Math.cos(a) * size * .3, y, z + Math.sin(a) * size * .3, size * (.8 + .25 * k)], (i * 3 + k) * 4) } })
  return { count, seat }
}
