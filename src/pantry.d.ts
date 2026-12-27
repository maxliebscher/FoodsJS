import type { ColorRepresentation, Material, MeshDepthMaterial, MeshDistanceMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Vector3, WebGLRenderer } from 'three'
import type { MeshPhysicalNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu'
export interface PantryOptions {
  /** Integer from 1 to 16384, default 1024. */
  capacity?: number
  /** Only read to recognise a THREE.WebGLRenderer, which needs the GLSL materials. */
  renderer?: object
}
export interface AnyPantry {
  readonly body: Material
  readonly glass: Material
  readonly used: number
  readonly capacity: number
  /** Most copies in one draw call of a batch. */
  readonly batchLimit: number
  /** Key light for translucency. Direction must be finite, numeric color is 24-bit, and strength must fit finite non-negative Float32. */
  setSun(direction: Vector3, color?: ColorRepresentation, strength?: number): void
  dispose(): void
}
/** For WebGPURenderer, on WebGPU and on WebGL 2. */
export interface Pantry extends AnyPantry {
  readonly body: MeshStandardNodeMaterial
  readonly glass: MeshPhysicalNodeMaterial
}
/** For THREE.WebGLRenderer. */
export interface WebGLPantry extends AnyPantry {
  readonly body: MeshStandardMaterial
  readonly glass: MeshPhysicalMaterial
  /** Let shadows change shape with the food. `buildFood` assigns them. */
  readonly depth: MeshDepthMaterial
  readonly distance: MeshDistanceMaterial
}
export const batchLimit: number
export function createPantry(options: PantryOptions & { renderer: WebGLRenderer }): WebGLPantry
export function createPantry(options?: PantryOptions): Pantry
