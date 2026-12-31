import { Color, DoubleSide, MeshDepthMaterial, MeshDistanceMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Vector3 } from 'three'
import { createStore, checkColor, checkDirection, checkStrength } from './store.js'

// The surface of pantry.js once more, written in GLSL for THREE.WebGLRenderer.
// Both files read the same textures and follow the same steps in the same
// order. Change one and the other has to follow.

const vertexHead = /* glsl */`#include <common>
attribute vec3 food;
attribute vec3 local;
uniform sampler2D foodSlots;
uniform sampler2D foodSkins;
uniform highp sampler3D foodCloud;
#ifndef FOODS_SHADOW
  attribute vec4 tint;
  varying vec3 vFood;
  varying vec3 vGrain;
  varying vec4 vPaint;
#endif`
// Runs before the instance matrix is applied, so every copy changes shape in its own place.
const vertexBody = /* glsl */`#include <begin_vertex>
{
  int id = int( food.x + .5 );
  vec4 s0 = texelFetch( foodSlots, ivec2( 0, id ), 0 ), s1 = texelFetch( foodSlots, ivec2( 1, id ), 0 ), s2 = texelFetch( foodSlots, ivec2( 2, id ), 0 );
  // The part shrinks as one body, so bones and eyes stay where they belong.
  float wilt = s0.w * texelFetch( foodSkins, ivec2( 6, int( food.y + .5 ) ), 0 ).y, pull = s0.w * texelFetch( foodSlots, ivec2( 3, id ), 0 ).x;
  float rise = mix( s2.x, 1., clamp( s0.x, 0., 1. ) );
  float wrinkle = ( ( textureLod( foodCloud, local * 22., 0. ).a - .6 ) * .24 + ( textureLod( foodCloud, local * 60., 0. ).a - .5 ) * .1 ) * wilt * s1.w;
  transformed = s1.xyz + ( transformed - s1.xyz ) * vec3( 1. - .2 * pull, ( 1. - .42 * pull ) * rise, 1. - .2 * pull ) + normal * wrinkle;
}
#ifndef FOODS_SHADOW
  vFood = food;
  vGrain = local;
  vPaint = tint;
#endif`

const fragmentHead = /* glsl */`#include <common>
uniform sampler2D foodSlots;
uniform sampler2D foodSkins;
uniform highp sampler3D foodCloud;
uniform highp sampler3D foodCells;
uniform vec3 foodSun;
uniform vec3 foodGlow;
varying vec3 vFood;
varying vec3 vGrain;
varying vec4 vPaint;
// Works for descending and coincident edges, which smoothstep leaves undefined.
float ramp( float a, float b, float x ) { float t = clamp( ( x - a ) / ( b - a + 1e-5 ), 0., 1. ); return t * t * ( 3. - 2. * t ); }
vec3 foodLinear( vec3 c ) { return c * ( c * ( c * .305306011 + .682171111 ) + .012522878 ); }`

const bodySurface = /* glsl */`#include <normal_fragment_maps>
{
  int id = int( vFood.x + .5 ), kind = int( vFood.y + .5 );
  float heat = vFood.z;
  vec3 q = vGrain;
  vec4 s0 = texelFetch( foodSlots, ivec2( 0, id ), 0 ), s2 = texelFetch( foodSlots, ivec2( 2, id ), 0 );
  vec4 alt = texelFetch( foodSkins, ivec2( 0, kind ), 0 ), speck = texelFetch( foodSkins, ivec2( 1, kind ), 0 ), raw = texelFetch( foodSkins, ivec2( 2, kind ), 0 ), rot = texelFetch( foodSkins, ivec2( 3, kind ), 0 );
  vec4 phys = texelFetch( foodSkins, ivec2( 4, kind ), 0 ), more = texelFetch( foodSkins, ivec2( 5, kind ), 0 ), time = texelFetch( foodSkins, ivec2( 6, kind ), 0 );
  float cook = s0.x, brown = s0.y, mould = s0.z * time.x, wilt = s0.w * time.y, wet = s2.y, dust = s2.z, decay = s2.w * time.x;

  float footing = length( fwidth( q ) );
  vec4 c1 = texture( foodCloud, q * phys.w ), c2 = texture( foodCloud, q * ( phys.w * 3.7 ) + .31 ), broad = texture( foodCloud, q * 9. + .17 );
  // Crumb looks up its pores on turned, stretched and bent axes, so the tiling volume never lines up into rows.
  float airy = more.w, isAiry = airy > .001 ? 1. : 0.;
  vec3 sag = broad.rgb - .5;
  const vec3 A = vec3( .36, .48, -.8 ), B = vec3( -.8, .6, 0. ), C = vec3( .48, .64, .6 );
  vec3 qs = q * vec3( 1., 1., .74 );
  vec4 w = texture( foodCells, mix( q * more.x, vec3( dot( qs, A ), dot( qs, B ), dot( qs, C ) ) * more.x + sag * .42, isAiry ) );
  vec4 holes = texture( foodCells, vec3( dot( qs, B ), dot( qs, C ), dot( qs, A ) ) * ( more.x * .31 ) + sag * .3 + .37 );
  float colony = texture( foodCells, q * 12. ).a;
  float near1 = ramp( .34, .08, footing * phys.w ), near2 = ramp( .34, .08, footing * phys.w * 3.7 ), nearW = ramp( .3, .07, footing * more.x );
  float drift = c1.a * .68 + c2.a * .32;

  // Many small pores of uneven size. A few large ones open up away from the crust.
  float tight = ramp( .1, .4, heat ), ragged = ( c2.a - .5 ) * .2 + ( c1.a - .5 ) * .16;
  float small = speck.w * mix( 1., ( c1.a * 1.5 + .2 ) * ( 1. - .22 * tight ), isAiry );
  float large = clamp( ( broad.a * .9 + c1.a * .1 - .4 ) * 2.2, 0., .56 ) * ( 1. - tight ) * airy, cave = holes.a + ragged * .45;
  float nearH = ramp( .3, .07, footing * more.x * .31 );
  float hole = ramp( large, large * .72, cave ) * ramp( .03, .1, large ) * nearH;
  float dot0 = ramp( small, small * .55, w.a + ragged * .6 * isAiry ) * ( speck.w > .001 ? 1. : 0. );
  // Beyond the pixel limit the specks become their average instead of noise.
  float dotFar = speck.w * speck.w * .6;

  float reachesIn = mix( heat * .9 + .45, min( heat * 1.8, heat * .9 + .45 ), isAiry );
  float toast = clamp( brown * reachesIn * ( drift * 1.1 + .45 ), 0., 2.4 ) * time.z, burnt = ramp( .95, 1.7, toast );
  float damp = ramp( 1.02 - decay * .95, 1.22 - decay * .75, drift + .22 ) * clamp( decay * 3., 0., 1. );
  float patchy = broad.a, reach = mould * 1.32 - patchy * .98, edge = ( c2.a - .5 ) * .2;
  float fuzz = ramp( reach, reach - .13, colony + edge ) * ramp( 0., .1, reach ) * clamp( mould * 8., 0., 1. );
  float spores = ramp( reach - .16, reach - .46, colony + edge );

  // Slopes are taken in texture space and projected through screen derivatives,
  // which keeps them valid for stretched grain and for wilted geometry.
  vec3 slope = ( c1.rgb - .5 ) * phys.z * near1 + ( c2.rgb - .5 ) * phys.z * .8 * near2
    + mix( w.rgb - .5, A * ( w.r - .5 ) + B * ( w.g - .5 ) + C * ( w.b - .5 ), isAiry ) * more.z * dot0 * nearW * 1.6
    + ( B * ( holes.r - .5 ) + C * ( holes.g - .5 ) + A * ( holes.b - .5 ) ) * hole * 2.4
    + ( c2.rgb - .5 ) * ( fuzz * 2.2 + burnt * 1.4 + wilt * .8 ) * near2;
  vec3 at = - vViewPosition, sx = dFdx( at ), sy = dFdy( at ), r1 = cross( sy, normal ), r2 = cross( normal, sx );
  float det = dot( sx, r1 );
  vec3 g = ( r1 * dot( slope, dFdx( q ) ) + r2 * dot( slope, dFdy( q ) ) ) * sign( det ) * 1.25;
  normal = normalize( normal * abs( det ) - g );
  vec3 facing = normalize( normal * mat3( viewMatrix ) );

  // Smooth surfaces such as porcelain stay even, rough ones vary.
  float lively = clamp( phys.z * 3., 0., 1. );
  vec3 col = foodLinear( vPaint.rgb );
  // White means lighter, any other second colour is mixed in.
  float pale = ramp( .96, .99, min( min( alt.r, alt.g ), alt.b ) );
  col = mix( col, mix( foodLinear( alt.rgb ) * .6 + col * .4, col * 1.5 + .015, pale ), alt.w * ramp( .36, .7, drift ) );
  col *= ( c2.a - .5 ) * .34 * near2 * lively + 1.;
  // Baked dough is cream, not white: flour and light passing through it warm the crumb.
  col *= mix( vec3( 1. ), vec3( 1.32, 1.15, 1.04 ), airy );
  col = mix( col, foodLinear( speck.rgb ) * .62 + col * .38, mix( dotFar, dot0, nearW ) * mix( .85, .66, airy ) );
  // Light gets lost in a deep pore and catches on its lip.
  col = mix( col, foodLinear( speck.rgb ) * .5 + col * .42, hole * ( ramp( large, large * .2, cave ) * .5 + .3 ) );
  col *= ramp( large * 1.5, large, cave ) * ( 1. - hole ) * ramp( .03, .1, large ) * nearH * .14 + 1.;
  // Cooking: raw colour, then what is painted, then sugar and protein brown, then carbon.
  col = mix( col, foodLinear( raw.rgb ) * ( drift * .4 + .8 ), clamp( 1. - cook, 0., 1. ) * raw.w );
  col *= mix( vec3( 1. ), vec3( .5, .3, .17 ), clamp( toast, 0., 1. ) );
  col = mix( col, vec3( .012, .009, .008 ), burnt * .96 );
  // Decay: browning, collapse, then colonies that spread from cell centres.
  col = mix( col, foodLinear( rot.rgb ) * ( drift * .7 + .5 ), damp * .86 );
  col *= 1. - wilt * .26;
  vec3 green = mix( vec3( .13, .19, .12 ), vec3( .23, .27, .26 ), ramp( .42, .6, patchy ) ) * ( c2.a * 1.1 + .35 );
  col = mix( col, mix( vec3( .72, .73, .66 ), green, spores ), fuzz * .94 );
  // Flour, sugar and grated things settle on whatever faces up.
  float sift = ramp( 1. - dust, 1.16 - dust, c2.a * .6 + c1.a * .4 + .06 ) * ramp( .05, .7, facing.y ) * clamp( dust * 20., 0., 1. );
  col = mix( col, vec3( .88, .86, .82 ), sift * .93 );
  // Occlusion belongs mostly to ambient light, but cavities in food are never lit.
  col *= mix( 1., vPaint.a, .42 );

  float rough = mix( phys.x, .12, wet * .75 ) + ( c2.a - .5 ) * .16 * lively;
  rough = mix( rough, .92, max( max( fuzz, burnt * .8 ), sift ) );
  rough = mix( rough, .24, damp * .6 * ( 1. - fuzz ) );
  diffuseColor = vec4( col, 1. );
  roughnessFactor = clamp( rough, .05, 1. );
  metalnessFactor = phys.y;
  // Wrapped light minus the light the standard model already accounts for.
  float lit = dot( facing, foodSun );
  totalEmissiveRadiance = col * foodGlow * more.y * ( 1. - burnt ) * ( 1. - fuzz ) * ( clamp( ( lit + .7 ) / 1.7, 0., 1. ) - clamp( lit, 0., 1. ) ) * .5 * vPaint.a;
}`
const bodyShade = /* glsl */`{
  float ambientOcclusion = vPaint.a;
  reflectedLight.indirectDiffuse *= ambientOcclusion;
  reflectedLight.indirectSpecular *= computeSpecularOcclusion( saturate( dot( geometryNormal, geometryViewDir ) ), ambientOcclusion, material.roughness );
}`
const glassSurface = /* glsl */`#include <normal_fragment_maps>
// Clear glass shows its edges and highlights, not a milky body. Heat marks coloured glass and pale wine.
diffuseColor.rgb = foodLinear( vPaint.rgb ) * mix( .22, 1., clamp( ( vFood.z - .15 ) * 3., 0., 1. ) );
diffuseColor.a = mix( .1, .78, pow( max( 0., 1. - abs( dot( normal, normalize( vViewPosition ) ) ) ), 2.6 ) ) + vFood.z * .42;`

const swap = (source, chunk, text) => {
  if (!source.includes(chunk)) throw new Error(`FoodsJS does not know this version of Three.js: ${chunk} is missing`)
  return source.replace(chunk, () => text)
}
function patch(material, uniforms, { surface, shade }) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = swap(swap(shader.vertexShader, '#include <common>', vertexHead), '#include <begin_vertex>', vertexBody)
    if (!surface) { shader.vertexShader = '#define FOODS_SHADOW\n' + shader.vertexShader; return }
    shader.fragmentShader = swap(swap(shader.fragmentShader, '#include <common>', fragmentHead), '#include <normal_fragment_maps>', surface)
    if (shade) shader.fragmentShader = swap(shader.fragmentShader, '#include <aomap_fragment>', shade)
  }
  // All pantries of a page share their programs.
  material.customProgramCacheKey = () => material.name
  return material
}

/**
 * The pantry for THREE.WebGLRenderer. Same members as the one for WebGPURenderer,
 * plus the materials that let shadows rise, shrink and wrinkle with the food.
 */
export function createPantry({ capacity = 1024, renderer } = {}) {
  if (renderer && !renderer.isWebGLRenderer) throw new TypeError('foodsjs/webgl draws with THREE.WebGLRenderer. Import createPantry from foodsjs for WebGPURenderer')
  const store = createStore(capacity), sun = { value: new Vector3(.4, .8, .4).normalize() }, glow = { value: new Color(1, 1, 1) }
  const uniforms = { foodSlots: { value: store.slots }, foodSkins: { value: store.skinRows }, foodCloud: { value: store.cloud }, foodCells: { value: store.cells }, foodSun: sun, foodGlow: glow }
  const named = (material, name) => { material.name = name; return material }
  const body = patch(named(new MeshStandardMaterial({ side: DoubleSide }), 'foods.body'), uniforms, { surface: bodySurface, shade: bodyShade })
  const glass = patch(named(new MeshPhysicalMaterial({ side: DoubleSide, transparent: true, depthWrite: false, roughness: .04, metalness: 0 }), 'foods.glass'), uniforms, { surface: glassSurface })
  const depth = patch(named(new MeshDepthMaterial(), 'foods.depth'), uniforms, {}), distance = patch(named(new MeshDistanceMaterial(), 'foods.distance'), uniforms, {})
  return Object.assign(store.pantry([body, glass, depth, distance]), {
    // Instance matrices are vertex data here, so one draw takes any number of copies.
    body, glass, depth, distance, batchLimit: Infinity,
    /** Direction towards the key light and its colour. Used only for light passing through food. */
    setSun(direction, color = 0xffffff, strength = 1) {
      checkDirection(direction); checkColor(color); checkStrength(strength)
      const { x, y, z } = direction, scale = Math.max(Math.abs(x), Math.abs(y), Math.abs(z))
      if (scale && !Number.isFinite(x * x + y * y + z * z)) sun.value.set(x / scale, y / scale, z / scale).normalize()
      else sun.value.copy(direction).normalize()
      glow.value.set(color).multiplyScalar(strength)
    }
  })
}
