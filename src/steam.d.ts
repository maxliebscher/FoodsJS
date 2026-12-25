import type { ColorRepresentation, InstancedMesh } from 'three'
export interface SteamSource { position: readonly [number, number, number]; size?: number }
export interface Steam { readonly mesh: InstancedMesh; /** Seconds, set by the host. */ time: number; strength: number; dispose(): void }
export function createSteam(sources: readonly SteamSource[], options?: { color?: ColorRepresentation; strength?: number; /** Only needed for THREE.WebGLRenderer. */ renderer?: object }): Steam
