import { Data3DTexture, LinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three/webgpu'
import { noise, stream } from './math.js'

// Two tiling volumes hold value and slope together. The shader reads a bump
// slope directly, so close-ups stay smooth without extra taps.
function volume(size, height, gain) {
  const h = new Float32Array(size ** 3), data = new Uint8Array(size ** 3 * 4), n = size - 1
  let i = 0, lo = Infinity, hi = -Infinity
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = h[i++] = height(x / size, y / size, z / size)
    if (v < lo) lo = v
    if (v > hi) hi = v
  }
  const at = (x, y, z) => h[((z & n) * size + (y & n)) * size + (x & n)], k = 1 / (hi - lo)
  const pack = v => Math.max(0, Math.min(255, Math.round((v * .5 + .5) * 255)))
  i = 0
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const s = k * size * .5 * gain
    data[i++] = pack((at(x + 1, y, z) - at(x - 1, y, z)) * s)
    data[i++] = pack((at(x, y + 1, z) - at(x, y - 1, z)) * s)
    data[i++] = pack((at(x, y, z + 1) - at(x, y, z - 1)) * s)
    data[i++] = Math.round((at(x, y, z) - lo) * k * 255)
  }
  const t = new Data3DTexture(data, size, size, size)
  t.format = RGBAFormat
  t.type = UnsignedByteType
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping
  t.minFilter = t.magFilter = LinearFilter
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}
export function cloudVolume(size = 64) {
  const t = volume(size, (x, y, z) => noise(x * 4, y * 4, z * 4, 4) + .5 * noise(x * 8 + 3, y * 8, z * 8, 8) + .25 * noise(x * 16, y * 16 + 5, z * 16, 16), .16)
  t.name = 'foods.cloud'
  return t
}
export function cellVolume(size = 64, cells = 5) {
  const r = stream(1816), p = new Float32Array(cells ** 3 * 3).map(() => .12 + .76 * r())
  const t = volume(size, (x, y, z) => {
    x *= cells; y *= cells; z *= cells
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z)
    let best = 9
    for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      const i = (((Z + c + cells) % cells * cells + (Y + b + cells) % cells) * cells + (X + a + cells) % cells) * 3
      const d = (X + a + p[i] - x) ** 2 + (Y + b + p[i + 1] - y) ** 2 + (Z + c + p[i + 2] - z) ** 2
      if (d < best) best = d
    }
    return Math.sqrt(best)
  }, .12)
  t.name = 'foods.cells'
  return t
}
