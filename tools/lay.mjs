// Finds a place for every dish and writes src/world/tables.js. node tools/lay.mjs [table ...]
import { writeFile } from 'node:fs/promises'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { Mesher } from '../src/mesher.js'
import { dishes } from '../src/dishes.js'
import { stream } from '../src/math.js'
import { menus } from './menus.mjs'

const only = process.argv.slice(2), out = new URL('../src/world/tables.js', import.meta.url)
const old = only.length ? Object.fromEntries((await import(out)).worldTables.map(t => [t.id, { size: t.size, items: t.items }])) : {}
const S = 2 // centimetres per cell
const prints = {}
function print(kind) {
  if (prints[kind]) return prints[kind]
  const m = new Mesher({ seed: 7, detail: 'far' }); dishes[kind].build(m, { left: 1 })
  let r = 0, h = 0; const pts = new Set()
  for (const b of [m.body, m.glass]) for (let i = 0; i < b.position.length; i += 3) { const [x, y, z] = [b.position[i], b.position[i + 1], b.position[i + 2]]; r = Math.max(r, Math.hypot(x, z)); h = Math.max(h, y); pts.add(Math.round(x * 100) + ',' + Math.round(z * 100)) }
  return prints[kind] = { r, h, pts: [...pts].map(s => s.split(',').map(n => n / 100)), area: pts.size }
}
/** Cells a turned dish covers, with a finger's width around it. */
function cells(kind, a) {
  const set = new Set(), c = Math.cos(a), s = Math.sin(a)
  for (const [x, z] of print(kind).pts) for (const [dx, dz] of [[0, 0], [.013, 0], [-.013, 0], [0, .013], [0, -.013]]) set.add(Math.round((c * x + s * z + dx) * 100 / S) * 200 + Math.round((-s * x + c * z + dz) * 100 / S))
  // Rim first: a clash shows there soonest.
  const w = k => { const i = Math.round(k / 200); return Math.hypot(i, k - i * 200) }
  return [...set].map(k => [k, w(k)]).sort((a, b) => b[1] - a[1]).map(e => e[0])
}
const cups = new Set(['drink'])
function lay(t) {
  const cz = 0, kinds = t.menu.split(' '), A = .78, B = .6
  const order = [...kinds].sort((a, b) => print(b).r - print(a).r), tops = Math.max(...kinds.map(k => print(k).h)); let best
  for (let trial = 0; trial < 24; trial++) {
    const r = stream(t.year * 131 + trial * 977 + 5), used = new Uint8Array(40000), rows = []; let cost = 0
    for (const kind of order) {
      const p = print(kind); let win
      for (let turnTry = 0; turnTry < 3; turnTry++) {
        const a = +((turnTry === 2 ? 1.2 : 0) + r.range(-.32, .32)).toFixed(2), cs = cells(kind, a)
        for (let i = -40; i <= 40; i += 1) for (let j = -36; j <= 36; j += 1) {
          const x = i * S / 100, z = j * S / 100
          if (Math.abs(x) + p.r * .82 > A || Math.abs(z - cz) + p.r * .82 > B) continue
          const second = rows.some(q => q.kind === kind), twin = second && rows.find(q => q.kind === kind)
          // Close to the middle, tall things behind, cups towards the guests and apart from one another.
          let c = Math.hypot(x / 1.35, z) * 1.6 + (p.h / tops) * z * 1.1 + (cups.has(dishes[kind].course) && p.h < .16 ? -(z - cz) * .9 : 0) + (twin ? Math.max(0, .5 - Math.hypot(x - twin.x, z - twin.z)) * 1.4 : 0) + r() * .12 + (turnTry === 2 ? .05 : 0)
          if (win && c >= win.c) continue
          const o = (i + 100) * 200 + j + 100
          let hit = false; for (let n = 0; n < cs.length; n++) if (used[o + cs[n]]) { hit = true; break }
          if (hit) continue
          win = { c, kind, x, z, a, cs, i, j }
        }
      }
      if (!win) { cost = Infinity; break }
      for (const n of win.cs) used[(win.i + 100) * 200 + win.j + 100 + n] = 1
      cost += win.c; rows.push(win)
    }
    // Weigh the whole table: centred, and wider than deep.
    if (cost < Infinity) { const sum = rows.reduce((s, q) => s + print(q.kind).area, 0), mx = rows.reduce((s, q) => s + q.x * print(q.kind).area, 0) / sum; cost += Math.abs(mx) * 6; if (!best || cost < best.cost) best = { cost, rows, mx } }
  }
  if (!best) throw new Error('No room on the table: ' + t.id)
  // Cut the top to the meal: a hand's width of free rim, never deeper than a table should be.
  let x0 = 9, x1 = -9, z0 = 9, z1 = -9
  for (const q of best.rows) for (const n of q.cs) { const i = Math.round(n / 200), x = q.x + i * S / 100, z = q.z + (n - i * 200) * S / 100; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
  const w = x1 - x0 + .2, d = z1 - z0 + .17, W = Math.max(w, d * 1.22, .78), D = Math.max(d, W * .68)
  return { size: [+W.toFixed(2), +D.toFixed(2)], items: best.rows.map(q => [q.kind, +(q.x - (x0 + x1) / 2).toFixed(3), +(q.z - (z0 + z1) / 2).toFixed(3), q.a]) }
}
if (!isMainThread) { for (const id of workerData) parentPort.postMessage([id, lay(menus.find(t => t.id === id))]) } else {
const jobs = menus.map(t => t.id).filter(id => !only.length || only.includes(id) || !old[id]), laid = { ...old }, threads = Math.min(6, jobs.length)
await Promise.all(Array.from({ length: threads }, (_, n) => new Promise((done, fail) => { const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % threads === n), argv: only }); w.on('message', ([id, items]) => { laid[id] = items }); w.on('error', fail); w.on('exit', done) })))
const hex = n => '0x' + n.toString(16).padStart(6, '0'), q = s => `'${s.replace(/'/g, "\\'")}'`
let text = '// Written by tools/lay.mjs from tools/menus.mjs. Change the menus there, not here.\nexport const worldTables = [\n'
for (const t of menus) {
  const { size, items } = laid[t.id], R = t.room
  text += `  { id: ${q(t.id)}, region: ${q(t.region)}, year: ${t.year}, de: ${q(t.de)}, en: ${q(t.en)}, room: { top: ${q(R.top)}, wall: ${q(R.wall)}, key: ${hex(R.key)}, fill: ${hex(R.fill)}, power: ${R.power} }, items: [${items.map(i => `[${q(i[0])}, ${i.slice(1).join(', ')}]`).join(', ')}], size: [${size}] },\n`
}
await writeFile(out, text.replace(/,\n$/, '\n') + ']\n')
console.log(menus.length + ' tables written')
}
