import type { Group, Matrix4, Object3D } from 'three'
import type { FoodPlan, FoodState } from './plan.js'
import type { AgeOptions, CookOptions, CookResult } from './kitchen.js'
import type { AnyPantry } from './pantry.js'
export { createPantry } from './pantry.js'
export type { AnyPantry, Pantry, PantryOptions, WebGLPantry } from './pantry.js'
export { createSteam } from './steam.js'
export type { Steam, SteamSource } from './steam.js'
export { planFood, checkPlan, describeFood, fitsYear, kinds, regions, arrivals } from './plan.js'
export type { FoodPlan, FoodState, FoodInfo, PlanOptions, Region, Ingredient } from './plan.js'
export { age, cook, serve, pace, methods, stuffs, freshState } from './kitchen.js'
export type { AgeOptions, AgeResult, CookOptions, CookResult, Method, Stuff } from './kitchen.js'
export { tables } from './tables.js'
export type { Table, TableItem } from './tables.js'
export { skins, skinNames } from './skins.js'

export type LOD = 'near' | 'mid' | 'far'
/** The three levels, heaviest first. */
export const levelNames: readonly LOD[]

export interface BuildOptions {
  /** Shared by every dish of a scene. */
  pantry: AnyPantry
  /** Level of detail, default 'near'. 'mid' has a third of the triangles, 'far' less than a tenth. */
  lod?: LOD
  /** Older name of `lod`. */
  detail?: LOD
  shadows?: boolean
}
export interface FoodCopy { id: string; matrix: Matrix4 | readonly number[] }
export interface FoodBatch {
  readonly group: Group
  readonly ids: readonly string[]
  readonly lod: LOD
  /** The copy a raycast hit, from `hit.object` and `hit.instanceId`. */
  idAt(mesh: Object3D, index: number): string | undefined
  setMatrix(id: string, matrix: Matrix4 | readonly number[]): void
  /** The dish keeps its geometry, so dispose batches before the dish. */
  dispose(): void
}
export interface Dish {
  readonly plan: FoodPlan
  /** Metres, resting on y = 0. */
  readonly group: Group
  /** The box the dish fills in its own frame, in metres. Its origin stands on the table top. */
  readonly footprint: Readonly<{ minX: number; maxX: number; minZ: number; maxZ: number; height: number }>
  readonly parts: readonly string[]
  readonly slots: number
  /** Of the level `group` shows. */
  readonly triangles: number
  readonly lod: LOD
  /** Shows another level in `group`. Batches keep theirs. */
  setLod(lod: LOD): Dish
  setState(state: Partial<FoodState>, part?: string): Dish
  getState(part?: string): FoodState & { rise: number }
  /** Absolute time since serving. */
  age(options: AgeOptions & { days: number }, part?: string): Dish
  /** Absolute, from raw. Returns the least finished part. */
  cook(options: CookOptions, part?: string): CookResult & { part: string }
  /**
   * Many copies of this dish in one draw call per 256, or a single one with WebGLRenderer.
   * They share its state, whatever their level. Without `lod` they take the level of the dish.
   */
  instantiate(rows: readonly FoodCopy[], options?: { lod?: LOD }): FoodBatch
  dispose(): void
}
export function buildFood(plan: FoodPlan | string, options: BuildOptions): Dish
