export type Region = 'europe' | 'orient' | 'africa' | 'asia' | 'americas' | 'oceania' | 'edge'
export type Ingredient = 'potato' | 'tomato' | 'maize' | 'paprika' | 'cocoa' | 'peanut' | 'cassava' | 'pineapple' | 'coffee' | 'tea' | 'swede'
/** All values 0 to 1, `brown` 0 to 3. */
export interface FoodState { cook: number; brown: number; mould: number; wilt: number; rot: number; wet: number; dust: number }
export interface FoodPlan { revision: 1; kind: string; /** Unsigned 32-bit integer. */ seed: number; /** 0.1 to 1, or 0 to 1 for dishes that clear. */ left: number; state: Partial<FoodState> }
export interface PlanOptions { /** Unsigned 32-bit integer. */ seed?: number; /** 0.1 to 1, or 0 to 1 for dishes that clear. */ left?: number; state?: Partial<FoodState> }
export interface FoodInfo {
  kind: string; de: string; en: string; course: string
  /** First plausible year, negative for BC. */
  from: number
  place: Region
  /** Rough footprint in metres: the radius around the origin when just served. */
  size: number
  hot: boolean
  /** Height of the loop above the origin in metres, 0 for food that stands or lies. */
  hangs: number
  /** `left` may go down to 0, which leaves the ware with traces of the meal. Otherwise it ends at 0.1. */
  clears: boolean
  needs: Ingredient[]
}
export const kinds: readonly string[]
export const regions: readonly Region[]
export const arrivals: Readonly<Record<Ingredient, Readonly<Record<Region, number>>>>
export function describeFood(kind: string): FoodInfo
/** Year must be finite. `region` defaults to the home of the dish. */
export function fitsYear(kind: string, year: number, region?: Region): boolean
export function planFood(kind: string, options?: PlanOptions): FoodPlan
export function checkPlan<T extends FoodPlan>(plan: T): T
export function checkState<T extends Partial<FoodState>>(state: T): T
