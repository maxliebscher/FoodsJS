import type { Region } from './plan.js'
/** Kind, x and z in metres, turn in radians. */
export type TableItem = readonly [kind: string, x: number, z: number, turn?: number, ...rest: unknown[]]
export interface Table { readonly id: string; readonly year: number; readonly region: Region; readonly de: string; readonly en: string; readonly items: readonly TableItem[]; readonly [detail: string]: unknown }
export const tables: readonly Table[]
