import type { FoodState } from './plan.js'
export type Method = 'boil' | 'steam' | 'bake' | 'roast' | 'fry' | 'grill' | 'smoke'
export interface Stuff { lag: number; spread: number; dry: number; rot: number; thick: number; core: number; brown: number; rise: number }
export interface AgeOptions { /** Finite, non-negative days. */ days?: number; /** Finite °C */ temp?: number; /** Clamped to 0 to 1; must not be NaN. */ humidity?: number; covered?: boolean }
export interface AgeResult { wilt: number; mould: number; rot: number }
export interface CookOptions { method?: Method; /** °C, capped at the method limit. */ temp?: number; /** Finite, non-negative minutes. */ minutes?: number; /** Finite starting temperature, °C */ start?: number; /** Finite, positive metres. */ thickness?: number }
export interface CookResult { /** °C */ core: number; cook: number; brown: number; toast: number }
export const stuffs: Readonly<Record<string, Readonly<Stuff>>>
export const methods: readonly Method[]
export const freshState: Readonly<FoodState>
export function pace(temp: number): number
export function age(stuff: string, options?: AgeOptions): AgeResult
export function cook(stuff: string, options?: CookOptions): CookResult
export function serve(heat?: CookResult | null, time?: AgeResult | null): FoodState
