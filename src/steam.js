import { DoubleSide, InstancedBufferAttribute, InstancedMesh, MeshBasicNodeMaterial, PlaneGeometry, Matrix4 } from 'three/webgpu'
import { attribute, cameraPosition, float, modelWorldMatrixInverse, positionGeometry, texture3D, uniform, uv, vec3, vec4, mix, smoothstep, cross, normalize } from 'three/tsl'
import { cloudVolume } from './grain.js'
import { checkColor, checkStrength, steamSeats } from './store.js'
import { createSteam as createWebGLSteam } from './webgl-steam.js'

/** Thin vapour over hot dishes. One draw for all sources. The host sets `time` in seconds. */
export function createSteam(sources, { color = 0xffffff, strength = .16, renderer } = {}) {
  checkStrength(strength)
  checkColor(color)
  if (renderer?.isWebGLRenderer) return createWebGLSteam(sources, { color, strength })
  const { count: n, seat } = steamSeats(sources), geometry = new PlaneGeometry(1, 1, 1, 10), cloud = cloudVolume(32)
  geometry.translate(0, .5, 0)
  geometry.setAttribute('seat', new InstancedBufferAttribute(seat, 4))
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, color })
  const time = uniform(0), power = uniform(strength), s = attribute('seat', 'vec4'), h = positionGeometry.y
  const at = s.xyz, look = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.sub(at), side = normalize(cross(vec3(0, 1, 0), look))
  const sway = texture3D(cloud, vec3(s.x.mul(3), h.mul(.5).sub(time.mul(.09)), s.z.mul(3))).level(0).a.sub(.5).mul(h).mul(s.w).mul(1.1)
  // The view direction is taken into the frame of the mesh, so a turned parent does not turn the sheets edge-on.
  material.positionNode = at.add(side.mul(positionGeometry.x.mul(s.w).mul(h.mul(.5).add(.5)).add(sway))).add(vec3(0, h.mul(s.w).mul(1.7), 0))
  const p = uv(), q = vec3(p.x.mul(.55).add(s.x.mul(7)), p.y.mul(.5).sub(time.mul(.11)), s.z.mul(5).add(time.mul(.02)))
  const n1 = texture3D(cloud, q).a, wisp = smoothstep(.45, .85, mix(n1, texture3D(cloud, q.mul(2.3)).a, .4))
  const e = p.x.sub(.5).mul(2), fade = float(1).sub(e.mul(e)).clamp(0, 1).mul(smoothstep(0, .16, p.y)).mul(float(1).sub(p.y).max(0).pow(1.3))
  material.opacityNode = wisp.mul(fade).mul(power)
  const mesh = new InstancedMesh(geometry, material, n), I = new Matrix4()
  for (let i = 0; i < n; i++) mesh.setMatrixAt(i, I)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  mesh.name = 'foods.steam'
  return { mesh, get time() { return time.value }, set time(t) { if (typeof t !== 'number' || !Number.isFinite(t) || !Number.isFinite(Math.fround(t))) throw new RangeError('time must fit the finite Float32 range'); time.value = t }, get strength() { return power.value }, set strength(v) { checkStrength(v); power.value = v }, dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); cloud.dispose(); mesh.dispose() } }
}
