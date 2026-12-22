import type { FoodState } from './plan.js'
export type Method = 'boil' | 'steam' | 'bake' | 'roast' | 'fry' | 'grill' | 'smoke'
export interface Stuff { lag: number; spread: number; dry: number; rot: number; thick: number; core: number; brown: number; rise: number }
export interface AgeOptions { days?: number; /** °C */ temp?: number; /** 0 to 1 */ humidity?: number; covered?: boolean }
export interface AgeResult { wilt: number; mould: number; rot: number }
export interface CookOptions { method?: Method; /** °C */ temp?: number; minutes?: number; /** Starting temperature, °C */ start?: number; /** Metres */ thickness?: number }
export interface CookResult { /** °C */ core: number; cook: number; brown: number; toast: number }
export const stuffs: Readonly<Record<string, Readonly<Stuff>>>
export const methods: readonly Method[]
export const freshState: Readonly<FoodState>
export function pace(temp: number): number
export function age(stuff: string, options?: AgeOptions): AgeResult
export function cook(stuff: string, options?: CookOptions): CookResult
export function serve(heat?: CookResult | null, time?: AgeResult | null): FoodState
