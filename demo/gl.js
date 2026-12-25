// The lab's own materials for THREE.WebGLRenderer. Twin of gpu.js: same numbers, written in GLSL.
import { DataTexture, HalfFloatType, MeshStandardMaterial, RGBAFormat, ShaderChunk, ShaderMaterial, UnsignedByteType, Vector2, Vector3, WebGLRenderer } from 'three'
import { createPantry as pantryOf } from '../src/webgl.js'

export { PMREMGenerator } from 'three'
export { createSteam } from '../src/webgl.js'

export async function createRenderer(canvas) {
  // Glass is blended in linear light before tone mapping, as WebGPURenderer does it.
  const renderer = new WebGLRenderer({ canvas, antialias: true, outputBufferType: HalfFloatType })
  renderer.info.autoReset = false
  return { renderer, backend: 'WebGLRenderer' }
}

const light = { goboMask: { value: null }, goboRight: { value: new Vector3(1, 0, 0) }, goboUp: { value: new Vector3(0, 1, 0) }, goboSpan: { value: 1 } }
/** Lets the key light through a mask. WebGLRenderer lights have no node for it, so the lit materials below read the mask. */
export function gobo(sun, mask, span) {
  light.goboMask.value = mask; light.goboSpan.value = span
  sun.intensity = 1
  return { glow: sun.color, right: light.goboRight.value, up: light.goboUp.value }
}
// The key casts the only shadow, which puts it first among the directional lights.
const masked = ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `$&
		#if UNROLLED_LOOP_INDEX == 0
			directLight.color *= texture2D( goboMask, vec2( dot( goboAt, goboRight ), dot( goboAt, goboUp ) ) / goboSpan + .5 ).x;
		#endif`)
function underGobo(material) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    Object.assign(shader.uniforms, light)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D goboMask;\nuniform vec3 goboRight;\nuniform vec3 goboUp;\nuniform float goboSpan;')
      .replace('#include <lights_fragment_begin>', () => 'vec3 goboAt = ( inverse( viewMatrix ) * vec4( - vViewPosition, 1. ) ).xyz;\n' + masked)
  }
  material.customProgramCacheKey = () => key + '.gobo'
  return material
}
export function createPantry(options) {
  const pantry = pantryOf(options)
  underGobo(pantry.body); underGobo(pantry.glass)
  return pantry
}

/** One lit material for every table top. Tables only swap its textures and numbers. */
export function topMaterial() {
  const blank = new DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, RGBAFormat, UnsignedByteType); blank.needsUpdate = true
  const own = Object.fromEntries(Object.entries({ paint: blank, aux: blank, fine: blank, seat: blank, span: new Vector2(1, 1), tile: 20, bump: .5, grit: .6, gloss: .2, lift: .001, texel: .001, place: new Vector2(1, 0) }).map(([k, value]) => [k, { value }]))
  const material = new MeshStandardMaterial({ side: 2 }); material.name = 'demo.top'
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, own)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 metres;\nattribute vec4 tone;\nvarying vec2 vMetres;\nvarying vec4 vTone;\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMetres = metres; vTone = tone; vPlace = ( modelMatrix * vec4( position, 1. ) ).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D paint, aux, fine, seat;
uniform vec2 span, place;
uniform float tile, bump, grit, gloss, lift, texel;
varying vec2 vMetres;
varying vec4 vTone;
varying vec3 vPlace;`)
      .replace('#include <normal_fragment_maps>', `
	vec2 at = vec2( vMetres.x / span.x + .5, .5 - vMetres.y / span.y ), e = texel / span;
	vec4 grain = texture2D( fine, vMetres * tile ), sheet = texture2D( aux, at ), dark = texture2D( seat, vec2( vPlace.x, vPlace.z - place.y ) / place.x + .5 );
	float bare = vTone.w;
	vec2 rise = vec2( texture2D( aux, at + vec2( e.x, 0. ) ).x - texture2D( aux, at - vec2( e.x, 0. ) ).x, texture2D( aux, at - vec2( 0., e.y ) ).x - texture2D( aux, at + vec2( 0., e.y ) ).x );
	vec2 slope = rise * lift / ( texel * 2. ) * ( 1. - bare ) + ( grain.xy - .5 ) * bump;
	vec3 sx = - dFdx( vViewPosition ), sy = - dFdy( vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx );
	float det = dot( sx, r1 );
	normal = normalize( normal * abs( det ) - ( r1 * dot( slope, dFdx( vMetres ) ) + r2 * dot( slope, dFdy( vMetres ) ) ) * sign( det ) );
	// Dishes darken what they stand on: tight at the foot, wide around them.
	float under = ( 1. - dark.x * .62 ) * ( 1. - dark.y * .38 );
	diffuseColor.rgb = mix( texture2D( paint, at ).rgb, vTone.rgb, bare ) * ( ( grain.z - .5 ) * grit + 1. ) * mix( vTone.x, 1., bare ) * under;
	roughnessFactor = clamp( mix( sheet.y, .7, bare ) + ( grain.w - .5 ) * gloss, .04, 1. );
	metalnessFactor = sheet.z * ( 1. - bare );`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= under;
	reflectedLight.indirectSpecular *= computeSpecularOcclusion( saturate( dot( geometryNormal, geometryViewDir ) ), under, material.roughness );`)
  }
  material.customProgramCacheKey = () => 'demo.top'
  return {
    material: underGobo(material),
    set(top, shadeMap, size, cz) { own.paint.value = top.map; own.aux.value = top.aux; own.fine.value = top.fine; own.seat.value = shadeMap; own.span.value.set(...top.span); own.place.value.set(size, cz); own.texel.value = top.span[0] / top.aux.image.width; for (const k of ['tile', 'bump', 'grit', 'gloss', 'lift']) own[k].value = top.o[k] },
    clear() { own.paint.value = own.aux.value = own.fine.value = own.seat.value = blank }
  }
}

/** The painted surround is unlit: its light is in the paint. Vertex colours carry floor and flames. */
export function backdropMaterial() {
  const blank = new DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true
  const uniforms = { map: { value: blank }, level: { value: 1 } }
  const material = new ShaderMaterial({
    name: 'demo.backdrop', uniforms,
    vertexShader: 'attribute vec3 sheet;\nattribute vec3 glow;\nvarying vec3 vSheet;\nvarying vec3 vGlow;\nvoid main() { vSheet = sheet; vGlow = glow; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    // A trace of grain keeps long gradients from banding.
    fragmentShader: `uniform sampler2D map;
uniform float level;
varying vec3 vSheet;
varying vec3 vGlow;
void main() {
	float g = fract( fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) * 52.9829189 ) - .5;
	gl_FragColor = vec4( mix( texture2D( map, vSheet.xy ).rgb * level, vGlow, vSheet.z ) * ( g * .05 + 1. ) + g * .0016, 1. );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`
  })
  return { material, set(tex, k) { uniforms.map.value = tex; uniforms.level.value = k }, clear() { uniforms.map.value = blank } }
}
