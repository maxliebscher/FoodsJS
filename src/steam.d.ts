import type { ColorRepresentation, InstancedMesh } from 'three'
export interface SteamSource { /** Coordinates and size must fit finite Float32 values. */ position: readonly [number, number, number]; /** Non-negative metres. */ size?: number }
export interface Steam { readonly mesh: InstancedMesh; /** Finite Float32 seconds, set by the host. */ time: number; /** Finite non-negative Float32 value. */ strength: number; dispose(): void }
export function createSteam(sources: readonly SteamSource[], options?: { /** Numeric colors are 24-bit integers. */ color?: ColorRepresentation; /** Finite non-negative Float32 value. */ strength?: number; /** Only needed for THREE.WebGLRenderer. */ renderer?: object }): Steam
