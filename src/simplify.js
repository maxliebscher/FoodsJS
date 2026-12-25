// Levels of detail. A lighter level is cut from the finished near mesh, so it
// keeps that mesh's silhouette, colours, shade and grain. Vertices only ever
// move onto other vertices of the same surface, then crumbs swell to their old
// size. No colour or normal is invented.

/** Share of the near triangles each level aims for. */
export const levels = Object.freeze({ near: 1, mid: .32, far: .09 })
export const levelNames = Object.freeze(Object.keys(levels))
// Fewest triangles a loose piece can keep and still look round.
const least = 6

/**
 * mesh: { position, normal, local, food, tint, index } as flat lists, tint in bytes.
 * Returns the same with about `share` of the triangles.
 */
export function simplify(mesh, share) {
  const { position: P, normal: N, local: L, food: F, tint: T } = mesh, goal = Math.max(4, Math.floor(mesh.index.length / 3 * share))
  if (share >= 1) return mesh
  const total = P.length / 3

  // Seams and poles repeat a vertex. `same` names the first of them, `spot` the first at that place on any surface.
  const at = (a, b) => P[a * 3] === P[b * 3] && P[a * 3 + 1] === P[b * 3 + 1] && P[a * 3 + 2] === P[b * 3 + 2]
  const same = weld(total, P, (a, b) => at(a, b) && L[a * 3] === L[b * 3] && L[a * 3 + 1] === L[b * 3 + 1] && L[a * 3 + 2] === L[b * 3 + 2] && F[a * 3] === F[b * 3] && F[a * 3 + 1] === F[b * 3 + 1])
  const spot = weld(total, P, at)
  let I = new Uint32Array(mesh.index.length), n = 0
  for (let i = 0; i < I.length; i += 3) {
    const a = same[mesh.index[i]], b = same[mesh.index[i + 1]], c = same[mesh.index[i + 2]]
    if (spot[a] !== spot[b] && spot[b] !== spot[c] && spot[c] !== spot[a]) { I[n++] = a; I[n++] = b; I[n++] = c }
  }
  I = I.subarray(0, n)
  const pos = Float64Array.from(P)
  I = thin(I, pos, T, spot, goal)
  I = collapse(I, pos, { N, T, F, spot }, goal)

  // Keep the vertices still in use.
  const to = new Int32Array(total).fill(-1), out = { position: [], normal: [], local: [], food: [], tint: [], index: [] }
  let count = 0
  for (const v of I) {
    if (to[v] < 0) {
      to[v] = count++
      for (let c = 0; c < 3; c++) { out.position.push(pos[v * 3 + c]); out.normal.push(N[v * 3 + c]); out.local.push(L[v * 3 + c]); out.food.push(F[v * 3 + c]) }
      for (let c = 0; c < 4; c++) out.tint.push(T[v * 4 + c])
    }
    out.index.push(to[v])
  }
  return out
}

// 31 bits of cost and 21 of edge fit a double exactly.
const room = 2 ** 21
const bits = new Float32Array(1), word = new Uint32Array(bits.buffer)
/** First index of every group of equal vertices, by an open hash on the position. */
function weld(total, P, equal) {
  let size = 1; while (size < total * 2) size *= 2
  const table = new Int32Array(size).fill(-1), first = new Uint32Array(total)
  for (let i = 0; i < total; i++) {
    let h = 2166136261
    for (let c = 0; c < 3; c++) { bits[0] = P[i * 3 + c] + 0; h = Math.imul(h ^ word[0], 16777619); h ^= h >>> 15 }
    for (let k = h & (size - 1); ; k = (k + 1) & (size - 1)) {
      const j = table[k]
      if (j < 0) { table[k] = i; first[i] = i; break }
      if (equal(i, j)) { first[i] = j; break }
    }
  }
  return first
}
/** Loose pieces: the root of every vertex. Surfaces that share an edge belong together. */
function pieces(I, spot, total) {
  const up = new Int32Array(total).map((_, i) => i), find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }
  for (let i = 0; i < I.length; i += 3) { const a = find(spot[I[i]]); up[find(spot[I[i + 1]])] = a; up[find(spot[I[i + 2]])] = a }
  return find
}
/**
 * A pilaf has more grains than a light level has room for. Some are taken
 * away, the buried first, and the rest grow until the heap covers as much as before.
 */
function thin(I, pos, T, spot, goal) {
  const total = spot.length, find = pieces(I, spot, total), all = new Map()
  for (let i = 0; i < I.length; i++) {
    const v = I[i], r = find(spot[v])
    let q = all.get(r)
    if (!q) all.set(r, q = { id: all.size, uses: 0, light: 0, paint: [0, 0, 0], lo: [9, 9, 9], hi: [-9, -9, -9] })
    q.uses++; q.light += T[v * 4 + 3]
    for (let c = 0; c < 3; c++) { q.paint[c] += T[v * 4 + c]; const x = pos[v * 3 + c]; if (x < q.lo[c]) q.lo[c] = x; if (x > q.hi[c]) q.hi[c] = x }
  }
  const fit = goal * .6 / least
  if (all.size <= fit) return I
  // Only crumbs are taken: nothing longer than two centimetres disappears.
  const small = [...all.values()].filter(q => (q.size = Math.hypot(q.hi[0] - q.lo[0], q.hi[1] - q.lo[1], q.hi[2] - q.lo[2])) < .02)
  const spare = Math.min(all.size - fit, small.length * .8)
  if (spare < 1) return I
  // Dark ones lie deep in the heap, and one white grain among many is missed less than a red berry. The hash spreads the losses evenly among equals.
  const mean = [0, 1, 2].map(c => small.reduce((n, q) => n + (q.paint[c] /= q.uses * 255), 0) / small.length)
  for (const q of small) { q.odd = Math.hypot(...q.paint.map((v, c) => v - mean[c])); q.rank = q.light / q.uses / 255 * .7 + (Math.imul(q.id + 1, 0x9e3779b1) >>> 0) / 4294967296 * .4 + q.odd * .8 }
  // Whatever lies outermost carries the outline.
  for (let c = 0; c < 3; c++) { let a = small[0], b = a; for (const q of small) { if (q.lo[c] < a.lo[c]) a = q; if (q.hi[c] > b.hi[c]) b = q } a.rank = b.rank = 9 }
  small.sort((a, b) => a.rank - b.rank)
  const cut = Math.floor(spare)
  for (let i = 0; i < cut; i++) small[i].gone = true
  const grow = Math.min(1.45, Math.sqrt(small.length / (small.length - cut)))
  for (let i = cut; i < small.length; i++) small[i].grow = 1 + (grow - 1) * Math.max(0, 1 - small[i].odd * 2)
  const done = new Uint8Array(total), out = new Uint32Array(I.length)
  let n = 0
  for (let i = 0; i < I.length; i++) {
    const v = I[i], q = all.get(find(spot[v]))
    if (q.gone) continue
    out[n++] = v
    if (q.grow && !done[v]) { done[v] = 1; for (let c = 0; c < 3; c++) { const m = (q.lo[c] + q.hi[c]) / 2; pos[v * 3 + c] = m + (pos[v * 3 + c] - m) * (c === 1 ? 1 + (q.grow - 1) * .5 : q.grow) } }
  }
  return out.subarray(0, n)
}

/** Collapses the cheapest edges in rounds until `goal` triangles are left. */
function collapse(I, pos, { N, T, F, spot }, goal) {
  const total = spot.length, Q = new Float64Array(total * 10), own = new Float64Array(total)
  const quad = (v, a, b, c, d, w) => { const o = v * 10; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d }
  const off = (v, u) => { const o = v * 10, x = pos[u * 3], y = pos[u * 3 + 1], z = pos[u * 3 + 2]; return Math.abs(Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]) }
  const n3 = new Float64Array(3), norm = (a, b, c) => {
    a *= 3; b *= 3; c *= 3
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]
    n3[0] = uy * vz - uz * vy; n3[1] = uz * vx - ux * vz; n3[2] = ux * vy - uy * vx
    return Math.hypot(n3[0], n3[1], n3[2])
  }
  let edges = list(I)
  for (let i = 0; i < I.length; i += 3) {
    const l = norm(I[i], I[i + 1], I[i + 2])
    if (l < 1e-14) continue
    const [x, y, z] = n3, p = I[i] * 3, d = -(x * pos[p] + y * pos[p + 1] + z * pos[p + 2]) / l
    for (let c = 0; c < 3; c++) { const v = spot[I[i + c]]; quad(v, x / l, y / l, z / l, d, l / 2); own[v] += l / 2 }
  }
  // Rims of leaves and joints between surfaces hold on to their line.
  const rim = new Uint8Array(total)
  for (let e = 0; e < edges.a.length; e++) if (edges.uses[e] === 1) {
    const i = edges.face[e] * 3, l = norm(I[i], I[i + 1], I[i + 2]), a = edges.a[e], b = edges.b[e]
    rim[a] = rim[b] = 1
    if (l < 1e-14) continue
    const [nx, ny, nz] = n3, ex = pos[b * 3] - pos[a * 3], ey = pos[b * 3 + 1] - pos[a * 3 + 1], ez = pos[b * 3 + 2] - pos[a * 3 + 2]
    const x = ey * nz - ez * ny, y = ez * nx - ex * nz, z = ex * ny - ey * nx, s = Math.hypot(x, y, z)
    if (s < 1e-14) continue
    const w = (ex * ex + ey * ey + ez * ez) * 2, d = -(x * pos[a * 3] + y * pos[a * 3 + 1] + z * pos[a * 3 + 2]) / s
    for (const v of [spot[a], spot[b]]) quad(v, x / s, y / s, z / s, d, w)
  }

  // A dented rim shows on a plate long before it shows on a pea, so large pieces get the finer cut.
  const find = pieces(I, spot, total), lo = new Float32Array(total * 3).fill(9), hi = new Float32Array(total * 3).fill(-9), care = new Float32Array(total)
  for (const v of I) for (let c = 0, r = find(spot[v]) * 3; c < 3; c++) { const x = pos[v * 3 + c]; if (x < lo[r + c]) lo[r + c] = x; if (x > hi[r + c]) hi[r + c] = x }
  for (const v of I) { const r = find(spot[v]) * 3; care[spot[v]] = Math.min(8, Math.max(.4, (Math.hypot(hi[r] - lo[r], hi[r + 1] - lo[r + 1], hi[r + 2] - lo[r + 2]) / .06) ** 1.5)) }

  // Every loose piece keeps a few triangles, or red berries would be the first to fade from a salad.
  const skin = new Float64Array(total), bulk = new Uint32Array(total), root = new Uint32Array(total)
  let loose = 0
  for (let i = 0; i < I.length; i++) { const r = find(spot[I[i]]); root[spot[I[i]]] = r; if (i % 3 === 0) { skin[r] += norm(I[i], I[i + 1], I[i + 2]); if (!bulk[r]++) loose++ } }
  const keep = Math.max(3, Math.min(8, Math.floor(goal * .65 / loose)))

  const to = new Uint32Array(total).map((_, i) => i), held = new Uint8Array(total), start = new Uint32Array(total + 1), mate = new Map()
  let strict = .3, reach = 1.6, left = I.length / 3
  for (let round = 0; round < 60 && left > goal; round++) {
    if (round) edges = list(I)
    const { a: A, b: B } = edges, m = A.length, cost = new Float32Array(m), turn = new Uint8Array(m), order = new Float64Array(m)
    let live = 0
    for (let e = 0; e < m; e++) {
      const a = A[e], b = B[e], p = spot[a], q = spot[b], lone = edges.uses[e] !== 1
      // Mean squared distance in square metres, plus what the paint loses.
      const dx = pos[a * 3] - pos[b * 3], dy = pos[a * 3 + 1] - pos[b * 3 + 1], dz = pos[a * 3 + 2] - pos[b * 3 + 2], long = dx * dx + dy * dy + dz * dz
      const r = (T[a * 4] - T[b * 4]) / 255, g = (T[a * 4 + 1] - T[b * 4 + 1]) / 255, u = (T[a * 4 + 2] - T[b * 4 + 2]) / 255, s = (T[a * 4 + 3] - T[b * 4 + 3]) / 255, h = F[a * 3 + 2] - F[b * 3 + 2]
      const bent = 1 - (N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2])
      const paint = long * (.5 * (r * r + g * g + u * u) + .1 * s * s + .06 * h * h + .4 * bent) + long * 1e-4
      // Each end is judged by its own surroundings, or a broad handle would swallow its small tip.
      const weight = care[p]
      const ab = rim[a] && (lone || !rim[b]) ? Infinity : weight * (off(p, b) / (own[p] + 1e-14) + off(q, b) / (own[q] + 1e-14)) + paint
      const ba = rim[b] && (lone || !rim[a]) ? Infinity : weight * (off(p, a) / (own[p] + 1e-14) + off(q, a) / (own[q] + 1e-14)) + paint
      turn[e] = ba < ab ? 1 : 0; cost[e] = Math.min(ab, ba)
      // Cost and edge in one number: plain numbers sort several times faster than a callback.
      if (cost[e] < Infinity) { bits[0] = cost[e]; order[live++] = word[0] * room + e }
    }
    const queue = Uint32Array.from(order.subarray(0, live).sort(), k => k % room)
    // Triangles around every place.
    start.fill(0)
    for (let i = 0; i < I.length; i++) start[spot[I[i]] + 1]++
    for (let i = 0; i < total; i++) start[i + 1] += start[i]
    const around = new Uint32Array(I.length), at = start.slice()
    for (let i = 0; i < I.length; i++) around[at[spot[I[i]]]++] = (i / 3) | 0

    held.fill(0)
    const wanted = left - goal, limit = live ? cost[queue[Math.min(live - 1, Math.floor(wanted * .55 + 8))]] * reach : 0
    let taken = 0
    for (const e of queue) {
      if (taken >= wanted || cost[e] > limit) break
      const from = turn[e] ? B[e] : A[e], into = turn[e] ? A[e] : B[e], p = spot[from], q = spot[into]
      if (held[p] || held[q]) continue
      // Every surface that meets here has to find its own vertex over there.
      mate.clear()
      let fits = true, gone = 0
      for (let k = start[p]; k < start[p + 1]; k++) {
        const i = around[k] * 3
        let mine = -1, other = -1
        for (let c = 0; c < 3; c++) { if (spot[I[i + c]] === p) mine = I[i + c]; else if (spot[I[i + c]] === q) other = I[i + c] }
        if (other >= 0) { mate.set(mine, other); gone++ }
      }
      if (bulk[root[p]] - gone < keep) continue
      for (let k = start[p]; fits && k < start[p + 1]; k++) {
        const i = around[k] * 3, a = I[i], b = I[i + 1], c = I[i + 2]
        if (spot[a] === q || spot[b] === q || spot[c] === q) continue
        const mine = spot[a] === p ? a : spot[b] === p ? b : c, next = mate.get(mine)
        if (next === undefined) { fits = false; break }
        const l = norm(a, b, c), x = n3[0], y = n3[1], z = n3[2], l2 = norm(a === mine ? next : a, b === mine ? next : b, c === mine ? next : c)
        if (x * n3[0] + y * n3[1] + z * n3[2] < strict * l * l2) fits = false
      }
      if (!fits) continue
      for (const [a, b] of mate) to[a] = b
      for (let k = start[p]; k < start[p + 1]; k++) for (let c = 0, i = around[k] * 3; c < 3; c++) held[spot[I[i + c]]] = 1
      held[p] = held[q] = 1
      for (let j = 0; j < 10; j++) Q[q * 10 + j] += Q[p * 10 + j]
      own[q] += own[p]
      bulk[root[p]] -= gone; taken += gone
    }
    // When most of the cheap edges are refused, look further up the list before folding anything over.
    if (taken < wanted * .1) { if (reach < 1e4) reach *= 3; else if (strict > -.5) strict -= .2; else if (!taken) break }
    if (!taken) continue
    let n = 0
    for (let i = 0; i < I.length; i += 3) {
      const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]
      if (spot[a] !== spot[b] && spot[b] !== spot[c] && spot[c] !== spot[a]) { I[n++] = a; I[n++] = b; I[n++] = c }
    }
    I = I.subarray(0, n); left = n / 3
  }
  // A pea cut down to a few facets covers less of the plate. Small pieces swell until they have their old surface.
  const now = new Float64Array(total), done = new Uint8Array(total)
  for (let i = 0; i < I.length; i += 3) now[root[spot[I[i]]]] += norm(I[i], I[i + 1], I[i + 2])
  for (const v of I) if (!done[v]) {
    const r = root[spot[v]] * 3
    done[v] = 1
    if (Math.hypot(hi[r] - lo[r], hi[r + 1] - lo[r + 1], hi[r + 2] - lo[r + 2]) > .02) continue
    const swell = Math.min(1.5, Math.sqrt(skin[r / 3] / (now[r / 3] + 1e-14)))
    if (swell > 1) for (let c = 0; c < 3; c++) { const m = (lo[r + c] + hi[r + c]) / 2; pos[v * 3 + c] = m + (pos[v * 3 + c] - m) * swell }
  }
  return I
}
/** Every edge once, with the number of triangles that use it and one of them. */
function list(I) {
  const n = I.length; let size = 1; while (size < n * 2) size *= 2
  const table = new Int32Array(size).fill(-1), a = new Uint32Array(n), b = new Uint32Array(n), uses = new Uint8Array(n), face = new Uint32Array(n)
  let m = 0
  for (let i = 0; i < n; i++) {
    const t = i - i % 3, v = I[i], w = I[i % 3 === 2 ? t : i + 1], lo = v < w ? v : w, hi = v < w ? w : v
    let h = Math.imul(lo, 0x9e3779b1) ^ Math.imul(hi, 0x85ebca6b); h ^= h >>> 15
    for (let k = h & (size - 1); ; k = (k + 1) & (size - 1)) {
      const j = table[k]
      if (j < 0) { table[k] = m; a[m] = lo; b[m] = hi; uses[m] = 1; face[m++] = t / 3; break }
      if (a[j] === lo && b[j] === hi) { uses[j]++; break }
    }
  }
  return { a: a.subarray(0, m), b: b.subarray(0, m), uses, face }
}
