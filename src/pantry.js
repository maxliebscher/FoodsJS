import { DataTexture, FloatType, NearestFilter, RGBAFormat, MeshStandardNodeMaterial, MeshPhysicalNodeMaterial, DoubleSide, Color, Vector3 } from 'three/webgpu'
import {
  Fn, attribute, buffer, instanceIndex, varying, positionLocal, positionView, positionGeometry, normalLocal, normalView, normalWorld, texture3D, textureLoad,
  int, ivec2, vec3, mat3, float, uniform, mix, clamp, max, abs, sign, dot, cross, normalize, length, fwidth, dFdx, dFdy, positionViewDirection
} from 'three/tsl'
import { cloudVolume, cellVolume } from './grain.js'
import { skins, skinNames } from './skins.js'
import { rgb } from './math.js'

// Works for descending and coincident edges, which the built-in leaves undefined.
const ramp = (a, b, x) => {
  const from = float(a), t = clamp(float(x).sub(from).div(float(b).sub(from).add(1e-5)), 0, 1)
  return t.mul(t).mul(t.mul(-2).add(3))
}
const linear = c => c.mul(c.mul(c.mul(.305306011).add(.682171111)).add(.012522878))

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

/** Most copies one instanced mesh can hold and still wilt and rise: a uniform buffer of 16 KB, the smallest any device offers. */
export const batchLimit = 256

/**
 * One material for everything edible. Each part of a dish owns a slot in a
 * small float texture, so parts cook and spoil on their own while the whole
 * dish remains a single draw call.
 */
export function createPantry({ capacity = 1024 } = {}) {
  const W = 4, data = new Float32Array(capacity * W * 4), slots = floats(data, W, capacity)
  slots.name = 'foods.state'
  const skinRows = skinTable(), cloud = cloudVolume(), cells = cellVolume()
  const free = Array.from({ length: capacity }, (_, i) => capacity - 1 - i)
  const sun = uniform(new Vector3(.4, .8, .4).normalize()), glow = uniform(new Color(1, 1, 1))
  let disposed = false

  const food = attribute('food', 'vec3'), local = attribute('local', 'vec3')
  const row = varying(food.x), kind = varying(food.y), heat = varying(food.z), q = varying(local)
  const tint = varying(attribute('tint', 'vec4'))

  const material = new MeshStandardNodeMaterial({ side: DoubleSide })
  material.name = 'foods.body'

  material.positionNode = Fn(builder => {
    const id = int(food.x.add(.5)), s0 = textureLoad(slots, ivec2(0, id)), s1 = textureLoad(slots, ivec2(1, id)), s2 = textureLoad(slots, ivec2(2, id))
    const aff = textureLoad(skinRows, ivec2(6, int(food.y.add(.5)))).y
    // The part shrinks as one body, so bones and eyes stay where they belong.
    const wilt = s0.w.mul(aff), pull = s0.w.mul(textureLoad(slots, ivec2(3, id)).x), n = texture3D(cloud, local.mul(22)).level(0), fine = texture3D(cloud, local.mul(60)).level(0)
    const rel = positionGeometry.sub(s1.xyz)
    const rise = mix(s2.x, float(1), clamp(s0.x, 0, 1))
    const flat = rel.mul(vec3(pull.mul(-.2).add(1), pull.mul(-.42).add(1).mul(rise), pull.mul(-.2).add(1)))
    const wrinkle = n.a.sub(.6).mul(.24).add(fine.a.sub(.5).mul(.1)).mul(wilt).mul(s1.w)
    const { isInstancedMesh, instanceMatrix } = builder.object
    if (!isInstancedMesh) return s1.xyz.add(flat).add(normalLocal.mul(wrinkle))
    // Three.js has already moved position and normal into the instance. The change of shape has to follow.
    if (instanceMatrix.count > batchLimit) return positionLocal
    const turn = mat3(buffer(instanceMatrix.array, 'mat4', instanceMatrix.count).element(instanceIndex))
    return positionLocal.add(turn.mul(flat.sub(rel))).add(normalLocal.mul(wrinkle))
  })()

  // Plain expressions, no local variables: the node builder evaluates each
  // shared term once and feeds colour, normal and roughness from it.
  const id = int(row.add(.5)), k = int(kind.add(.5))
  const s0 = textureLoad(slots, ivec2(0, id)), s2 = textureLoad(slots, ivec2(2, id))
  const R = i => textureLoad(skinRows, ivec2(i, k))
  const alt = R(0), speck = R(1), raw = R(2), rot = R(3), phys = R(4), more = R(5), time = R(6)
  const cook = s0.x, brown = s0.y, mould = s0.z.mul(time.x), wilt = s0.w.mul(time.y), wet = s2.y, dust = s2.z, decay = s2.w.mul(time.x)

  const foot = length(fwidth(q))
  const c1 = texture3D(cloud, q.mul(phys.w)), c2 = texture3D(cloud, q.mul(phys.w.mul(3.7)).add(.31)), broad = texture3D(cloud, q.mul(9).add(.17))
  // Crumb looks up its pores on turned, stretched and bent axes, so the tiling volume never lines up into rows.
  const airy = more.w, isAiry = airy.greaterThan(.001).select(float(1), float(0)), sag = broad.rgb.sub(.5)
  const A = vec3(.36, .48, -.8), B = vec3(-.8, .6, 0), C = vec3(.48, .64, .6), qs = q.mul(vec3(1, 1, .74))
  const w = texture3D(cells, mix(q.mul(more.x), vec3(dot(qs, A), dot(qs, B), dot(qs, C)).mul(more.x).add(sag.mul(.42)), isAiry))
  const holes = texture3D(cells, vec3(dot(qs, B), dot(qs, C), dot(qs, A)).mul(more.x.mul(.31)).add(sag.mul(.3)).add(.37))
  const near1 = ramp(.34, .08, foot.mul(phys.w)), near2 = ramp(.34, .08, foot.mul(phys.w).mul(3.7)), nearW = ramp(.3, .07, foot.mul(more.x))
  const drift = c1.a.mul(.68).add(c2.a.mul(.32))

  // Smooth surfaces such as porcelain stay even, rough ones vary.
  const lively = clamp(phys.z.mul(3), 0, 1)
  let col = linear(tint.rgb)
  // White means lighter, any other second colour is mixed in.
  const pale = ramp(.96, .99, alt.r.min(alt.g).min(alt.b))
  col = mix(col, mix(linear(alt.rgb).mul(.6).add(col.mul(.4)), col.mul(1.5).add(.015), pale), alt.w.mul(ramp(.36, .7, drift)))
  col = col.mul(c2.a.sub(.5).mul(.34).mul(near2).mul(lively).add(1))
  // Baked dough is cream, not white: flour and light passing through it warm the crumb.
  col = col.mul(mix(vec3(1), vec3(1.32, 1.15, 1.04), airy))
  // Many small pores of uneven size. A few large ones open up away from the crust.
  const tight = ramp(.1, .4, heat), ragged = c2.a.sub(.5).mul(.2).add(c1.a.sub(.5).mul(.16))
  const small = speck.w.mul(mix(float(1), c1.a.mul(1.5).add(.2).mul(tight.mul(-.22).add(1)), isAiry))
  const large = clamp(broad.a.mul(.9).add(c1.a.mul(.1)).sub(.4).mul(2.2), 0, .56).mul(tight.oneMinus()).mul(airy), cave = holes.a.add(ragged.mul(.45))
  const nearH = ramp(.3, .07, foot.mul(more.x).mul(.31))
  const hole = ramp(large, large.mul(.72), cave).mul(ramp(.03, .1, large)).mul(nearH)
  const dot0 = ramp(small, small.mul(.55), w.a.add(ragged.mul(.6).mul(isAiry))).mul(speck.w.greaterThan(.001).select(float(1), float(0)))
  // Beyond the pixel limit the specks become their average instead of noise.
  const dotFar = speck.w.mul(speck.w).mul(.6)
  col = mix(col, linear(speck.rgb).mul(.62).add(col.mul(.38)), mix(dotFar, dot0, nearW).mul(mix(float(.85), float(.66), airy)))
  // Light gets lost in a deep pore and catches on its lip.
  col = mix(col, linear(speck.rgb).mul(.5).add(col.mul(.42)), hole.mul(ramp(large, large.mul(.2), cave).mul(.5).add(.3)))
  col = col.mul(ramp(large.mul(1.5), large, cave).mul(hole.oneMinus()).mul(ramp(.03, .1, large)).mul(nearH).mul(.14).add(1))

  // Cooking: raw colour, then what is painted, then sugar and protein brown, then carbon.
  const rawness = clamp(float(1).sub(cook), 0, 1).mul(raw.w)
  col = mix(col, linear(raw.rgb).mul(drift.mul(.4).add(.8)), rawness)
  // The inside of a loaf stays pale long after its crust is brown.
  const reachesIn = mix(heat.mul(.9).add(.45), heat.mul(1.8).min(heat.mul(.9).add(.45)), isAiry)
  const toast = clamp(brown.mul(reachesIn).mul(drift.mul(1.1).add(.45)), 0, 2.4).mul(time.z)
  col = col.mul(mix(vec3(1), vec3(.5, .3, .17), clamp(toast, 0, 1)))
  const char = ramp(.95, 1.7, toast)
  col = mix(col, vec3(.012, .009, .008), char.mul(.96))

  // Decay: browning, collapse, then colonies that spread from cell centres.
  const damp = ramp(float(1.02).sub(decay.mul(.95)), float(1.22).sub(decay.mul(.75)), drift.add(.22)).mul(clamp(decay.mul(3), 0, 1))
  col = mix(col, linear(rot.rgb).mul(drift.mul(.7).add(.5)), damp.mul(.86))
  col = col.mul(float(1).sub(wilt.mul(.26)))
  const patchy = broad.a, colony = texture3D(cells, q.mul(12)).a
  const reach = mould.mul(1.32).sub(patchy.mul(.98))
  const edge = c2.a.sub(.5).mul(.2)
  const fuzz = ramp(reach, reach.sub(.13), colony.add(edge)).mul(ramp(0, .1, reach)).mul(clamp(mould.mul(8), 0, 1))
  const spores = ramp(reach.sub(.16), reach.sub(.46), colony.add(edge))
  const green = mix(vec3(.13, .19, .12), vec3(.23, .27, .26), ramp(.42, .6, patchy)).mul(c2.a.mul(1.1).add(.35))
  col = mix(col, mix(vec3(.72, .73, .66), green, spores), fuzz.mul(.94))

  // Flour, sugar and grated things settle on whatever faces up.
  const up = ramp(.05, .7, normalWorld.y), sift = ramp(float(1).sub(dust), float(1.16).sub(dust), c2.a.mul(.6).add(c1.a.mul(.4)).add(.06)).mul(up).mul(clamp(dust.mul(20), 0, 1))
  col = mix(col, vec3(.88, .86, .82), sift.mul(.93))
  // Occlusion belongs mostly to ambient light, but cavities in food are never lit.
  col = col.mul(mix(float(1), tint.a, .42))

  // Slopes are taken in texture space and projected through screen derivatives,
  // which keeps them valid for stretched grain and for wilted geometry.
  const slope = c1.rgb.sub(.5).mul(phys.z).mul(near1).add(c2.rgb.sub(.5).mul(phys.z).mul(.8).mul(near2))
    .add(mix(w.rgb.sub(.5), A.mul(w.r.sub(.5)).add(B.mul(w.g.sub(.5))).add(C.mul(w.b.sub(.5))), isAiry).mul(more.z).mul(dot0).mul(nearW).mul(1.6))
    .add(B.mul(holes.r.sub(.5)).add(C.mul(holes.g.sub(.5))).add(A.mul(holes.b.sub(.5))).mul(hole).mul(2.4))
    .add(c2.rgb.sub(.5).mul(fuzz.mul(2.2).add(char.mul(1.4)).add(wilt.mul(.8)).mul(near2)))
  const depth = float(1.25)
  const sx = dFdx(positionView), sy = dFdy(positionView), N = normalView
  const r1 = cross(sy, N), r2 = cross(N, sx), det = dot(sx, r1)
  const g = r1.mul(dot(slope, dFdx(q))).add(r2.mul(dot(slope, dFdy(q)))).mul(sign(det)).mul(depth)
  const bent = normalize(N.mul(abs(det)).sub(g))

  let rough = mix(phys.x, float(.12), wet.mul(.75)).add(c2.a.sub(.5).mul(.16).mul(lively))
  rough = mix(rough, .92, max(max(fuzz, char.mul(.8)), sift))
  rough = mix(rough, .24, damp.mul(.6).mul(float(1).sub(fuzz)))
  material.colorNode = col
  material.normalNode = bent
  material.roughnessNode = clamp(rough, .05, 1)
  material.metalnessNode = phys.y
  material.aoNode = tint.a
  // Wrapped light minus the light the standard model already accounts for.
  const lit = dot(normalWorld, sun)
  material.emissiveNode = col.mul(glow).mul(more.y).mul(float(1).sub(char)).mul(float(1).sub(fuzz)).mul(clamp(lit.add(.7).div(1.7), 0, 1).sub(clamp(lit, 0, 1)).mul(.5)).mul(tint.a)

  const glass = new MeshPhysicalNodeMaterial({ side: DoubleSide, transparent: true, depthWrite: false, roughness: .04, metalness: 0 })
  glass.name = 'foods.glass'
  // Clear glass shows its edges and highlights, not a milky body. Heat marks coloured glass and pale wine.
  glass.colorNode = linear(tint.rgb).mul(mix(float(.22), float(1), clamp(heat.sub(.15).mul(3), 0, 1)))
  const facing = abs(dot(normalView, positionViewDirection)).oneMinus()
  glass.opacityNode = mix(float(.1), float(.78), facing.pow(2.6)).add(heat.mul(.42))

  function write(slot, texel, values) { data.set(values, (slot * W + texel) * 4); slots.needsUpdate = true }
  return {
    body: material, glass, capacity,
    get used() { return capacity - free.length },
    allocate() {
      if (disposed) throw new Error('Pantry is disposed')
      if (!free.length) throw new RangeError(`Pantry is full. Create it with a capacity above ${capacity}`)
      return free.pop()
    },
    release(slot) { free.push(slot) },
    pivot: (slot, x, y, z, reach, shrink = 0) => { write(slot, 1, [x, y, z, reach]); write(slot, 3, [shrink, 0, 0, 0]) },
    state: (slot, s) => { write(slot, 0, [s.cook, s.brown, s.mould, s.wilt]); write(slot, 2, [s.rise, s.wet, s.dust, s.rot]) },
    /** Direction towards the key light and its colour. Used only for light passing through food. */
    setSun(direction, color = 0xffffff, strength = 1) { sun.value.copy(direction).normalize(); glow.value.set(color).multiplyScalar(strength) },
    dispose() {
      if (disposed) return
      disposed = true
      for (const x of [material, glass, slots, skinRows, cloud, cells]) x.dispose()
    }
  }
}
