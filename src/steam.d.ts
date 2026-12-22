import type { ColorRepresentation, InstancedMesh } from 'three/webgpu'
export interface SteamSource { position: readonly [number, number, number]; size?: number }
export interface Steam { readonly mesh: InstancedMesh; /** Seconds, set by the host. */ time: number; strength: number; dispose(): void }
export function createSteam(sources: readonly SteamSource[], options?: { color?: ColorRepresentation; strength?: number }): Steam
