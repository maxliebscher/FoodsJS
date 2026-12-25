// Everything in the lab that is written in TSL, for WebGPURenderer on WebGPU or WebGL 2. gl.js is its twin for WebGLRenderer.
import { Color, DataTexture, MeshBasicNodeMaterial, MeshStandardNodeMaterial, RenderPipeline, RGBAFormat, UnsignedByteType, Vector2, Vector3, WebGPURenderer } from 'three/webgpu'
import { abs, attribute, clamp as tclamp, cross, dFdx, dFdy, dot, float, fract, mix as tmix, normalView, normalize, pass, positionView, positionWorld, screenCoordinate, screenUV, sign, smoothstep, texture, uniform, varying, vec2, vec4 } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js'

export { PMREMGenerator } from 'three/webgpu'
export { createPantry, createSteam } from '../src/index.js'

export async function createRenderer(canvas, params) {
  const renderer = new WebGPURenderer({ canvas, antialias: true, forceWebGL: !params.has('gpu') })
  // Without a context init() neither resolves nor rejects, the error only shows up as an unhandled one.
  await Promise.race([renderer.init(), new Promise((_, no) => addEventListener('unhandledrejection', e => no(e.reason), { once: true }))])
  return { renderer, backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2' }
}
/** Lets the key light through a mask. Returns the vectors the rig turns with every table. */
export function gobo(sun, mask, span) {
  const glow = uniform(new Color()), right = uniform(new Vector3(1, 0, 0)), up = uniform(new Vector3(0, 1, 0))
  sun.colorNode = glow.mul(texture(mask, vec2(dot(positionWorld, right), dot(positionWorld, up)).div(span).add(.5)).x)
  return { glow: glow.value, right: right.value, up: up.value }
}
/** One lit material for every table top. Tables only swap its textures and numbers. */
export function topMaterial() {
  const blank = new DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, RGBAFormat, UnsignedByteType); blank.needsUpdate = true
  const u = { span: uniform(new Vector2(1, 1)), tile: uniform(20), bump: uniform(.5), grit: uniform(.6), gloss: uniform(.2), lift: uniform(.001), texel: uniform(.001), seat: uniform(new Vector2(1, 0)) }
  const m = varying(attribute('metres', 'vec2')), tone = varying(attribute('tone', 'vec4')), at = vec2(m.x.div(u.span.x).add(.5), m.y.div(u.span.y).negate().add(.5))
  const map = texture(blank, at), aux = texture(blank, at), fine = texture(blank, m.mul(u.tile)), seat = texture(blank, vec2(positionWorld.x.div(u.seat.x).add(.5), positionWorld.z.sub(u.seat.y).div(u.seat.x).add(.5)))
  const e = vec2(u.texel.div(u.span.x), u.texel.div(u.span.y)), hx = aux.sample(at.add(vec2(e.x, 0))).x.sub(aux.sample(at.sub(vec2(e.x, 0))).x), hy = aux.sample(at.sub(vec2(0, e.y))).x.sub(aux.sample(at.add(vec2(0, e.y))).x)
  const plain = tone.w, body = plain.oneMinus()
  const slope = vec2(hx, hy).mul(u.lift).div(u.texel.mul(2)).mul(body).add(fine.xy.sub(.5).mul(u.bump))
  const sx = dFdx(positionView), sy = dFdy(positionView), r1 = cross(sy, normalView), r2 = cross(normalView, sx), det = dot(sx, r1)
  const g = r1.mul(dot(slope, dFdx(m))).add(r2.mul(dot(slope, dFdy(m)))).mul(sign(det))
  const material = new MeshStandardNodeMaterial({ side: 2 })
  material.name = 'demo.top'
  material.normalNode = normalize(normalView.mul(abs(det)).sub(g))
  // Dishes darken what they stand on: tight at the foot, wide around them.
  const under = seat.x.mul(.62).oneMinus().mul(seat.y.mul(.38).oneMinus())
  material.colorNode = tmix(map.rgb, tone.rgb, plain).mul(fine.z.sub(.5).mul(u.grit).add(1)).mul(tmix(tone.x, 1, plain)).mul(under)
  material.roughnessNode = tclamp(tmix(aux.y, .7, plain).add(fine.w.sub(.5).mul(u.gloss)), .04, 1)
  material.metalnessNode = aux.z.mul(body)
  material.aoNode = under
  return {
    material,
    set(top, shadeMap, size, cz) { map.value = top.map; aux.value = top.aux; fine.value = top.fine; seat.value = shadeMap; u.span.value.set(...top.span); u.seat.value.set(size, cz); u.texel.value = top.span[0] / top.aux.image.width; for (const k of ['tile', 'bump', 'grit', 'gloss', 'lift']) u[k].value = top.o[k] },
    clear() { map.value = aux.value = fine.value = seat.value = blank }
  }
}

/** The painted surround is unlit: its light is in the paint. Vertex colours carry floor and flames. */
export function backdropMaterial() {
  const blank = new DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true
  const level = uniform(1), at = varying(attribute('sheet', 'vec3')), own = varying(attribute('glow', 'vec3')), map = texture(blank, at.xy)
  const material = new MeshBasicNodeMaterial(); material.name = 'demo.backdrop'
  // A trace of grain keeps long gradients from banding.
  const g = fract(dot(screenCoordinate.xy, vec2(.06711056, .00583715)).fract().mul(52.9829189)).sub(.5)
  material.colorNode = tmix(map.rgb.mul(level), own, at.z).mul(g.mul(.05).add(1)).add(g.mul(.0016))
  return { material, set(tex, k) { map.value = tex; level.value = k }, clear() { map.value = blank } }
}
/** ?film only: a wide lens that keeps the dish sharp, a trace of bloom, darker corners and grain. */
export function filmLook(renderer, scene, camera) {
  const shot = pass(scene, camera, { samples: 4 }), focus = uniform(1), depth = uniform(1), wide = uniform(1.6), beat = uniform(0)
  const lens = dof(shot.getTextureNode(), shot.getViewZNode(), focus, depth, wide), lit = lens.add(bloom(lens.min(vec4(2.4)), .16, .55, 1.05))
  const c = screenUV.sub(.5).mul(vec2(1, .9)), dark = smoothstep(.36, .86, c.length()).mul(.55).oneMinus(), g = fract(dot(screenCoordinate.xy.add(beat), vec2(.06711056, .00583715)).fract().mul(52.9829189)).sub(.5)
  const pipeline = new RenderPipeline(renderer); pipeline.outputNode = lit.mul(dark).mul(g.mul(.045).add(1))
  return { render(d, r) { focus.value = d; depth.value = r; beat.value = (beat.value + 5.588238) % 97; pipeline.render() }, wide, dispose() { pipeline.dispose() } }
}
