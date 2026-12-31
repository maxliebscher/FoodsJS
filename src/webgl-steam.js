import { Color, DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils } from 'three'
import { cloudVolume } from './grain.js'
import { checkColor, checkStrength, steamSeats } from './store.js'

const vertexShader = /* glsl */`
attribute vec4 seat;
uniform highp sampler3D cloud;
uniform float time;
varying vec2 vAt;
varying vec4 vSeat;
#include <fog_pars_vertex>
void main() {
  float h = position.y;
  // In the frame of the mesh, so a turned parent does not turn the sheets edge-on.
  vec3 look = ( inverse( modelMatrix ) * vec4( cameraPosition, 1. ) ).xyz - seat.xyz, side = normalize( cross( vec3( 0., 1., 0. ), look ) );
  float sway = ( textureLod( cloud, vec3( seat.x * 3., h * .5 - time * .09, seat.z * 3. ), 0. ).a - .5 ) * h * seat.w * 1.1;
  vec3 p = seat.xyz + side * ( position.x * seat.w * ( h * .5 + .5 ) + sway ) + vec3( 0., h * seat.w * 1.7, 0. );
  vAt = uv; vSeat = seat;
  vec4 mvPosition = modelViewMatrix * vec4( p, 1. );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`
const fragmentShader = /* glsl */`
uniform highp sampler3D cloud;
uniform float time;
uniform float strength;
uniform vec3 color;
varying vec2 vAt;
varying vec4 vSeat;
#include <fog_pars_fragment>
void main() {
  vec3 q = vec3( vAt.x * .55 + vSeat.x * 7., vAt.y * .5 - time * .11, vSeat.z * 5. + time * .02 );
  float wisp = smoothstep( .45, .85, mix( texture( cloud, q ).a, texture( cloud, q * 2.3 ).a, .4 ) ), e = ( vAt.x - .5 ) * 2.;
  float fade = clamp( 1. - e * e, 0., 1. ) * smoothstep( 0., .16, vAt.y ) * pow( max( 0., 1. - vAt.y ), 1.3 );
  gl_FragColor = vec4( color, wisp * fade * strength );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`
/** Steam for THREE.WebGLRenderer. Same interface as the one in steam.js. */
export function createSteam(sources, { color = 0xffffff, strength = .16 } = {}) {
  checkStrength(strength)
  checkColor(color)
  const { count, seat } = steamSeats(sources), geometry = new PlaneGeometry(1, 1, 1, 10), cloud = cloudVolume(32)
  geometry.translate(0, .5, 0)
  geometry.setAttribute('seat', new InstancedBufferAttribute(seat, 4))
  const uniforms = { ...UniformsUtils.clone(UniformsLib.fog), cloud: { value: cloud }, time: { value: 0 }, strength: { value: strength }, color: { value: new Color(color) } }
  const material = new ShaderMaterial({ name: 'foods.steam', uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: DoubleSide, fog: true })
  const mesh = new InstancedMesh(geometry, material, count), I = new Matrix4()
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, I)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  mesh.name = 'foods.steam'
  return { mesh, get time() { return uniforms.time.value }, set time(t) { if (typeof t !== 'number' || !Number.isFinite(t) || !Number.isFinite(Math.fround(t))) throw new RangeError('time must fit the finite Float32 range'); uniforms.time.value = t }, get strength() { return uniforms.strength.value }, set strength(v) { checkStrength(v); uniforms.strength.value = v }, dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); cloud.dispose(); mesh.dispose() } }
}
