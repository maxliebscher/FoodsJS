import type { ColorRepresentation, MeshPhysicalNodeMaterial, MeshStandardNodeMaterial, Vector3 } from 'three/webgpu'
export interface PantryOptions { /** Parts in the scene, default 1024. */ capacity?: number }
export interface Pantry {
  readonly body: MeshStandardNodeMaterial
  readonly glass: MeshPhysicalNodeMaterial
  readonly used: number
  readonly capacity: number
  /** Key light for translucency. Creates no light. */
  setSun(direction: Vector3, color?: ColorRepresentation, strength?: number): void
  dispose(): void
}
export function createPantry(options?: PantryOptions): Pantry
