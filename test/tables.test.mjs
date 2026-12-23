import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesher } from '../src/mesher.js'
import { dishes } from '../src/dishes.js'
import { tables } from '../src/tables.js'

const mesh = (kind, detail) => { const m = new Mesher({ seed: 7, detail }); dishes[kind].build(m, { left: 1 }); return m }

test('dishes on a table do not stand in one another', () => {
  const clash = []
  const maps = new Map(), print = kind => {
    if (maps.has(kind)) return maps.get(kind)
    const pts = new Set(), m = mesh(kind, 'far')
    for (const b of [m.body, m.glass]) for (let i = 0; i < b.position.length; i += 3) pts.add(Math.round(b.position[i] * 100) + ',' + Math.round(b.position[i + 2] * 100))
    const list = [...pts].map(s => s.split(',').map(n => n / 100)); maps.set(kind, list); return list
  }
  for (const t of tables) {
    const cells = new Map()
    t.items.forEach(([kind, x, z, a = 0, , y = 0], i) => { if (!y) for (const [px, pz] of print(kind)) { const X = Math.round((x + Math.cos(a) * px + Math.sin(a) * pz) * 100), Z = Math.round((z - Math.sin(a) * px + Math.cos(a) * pz) * 100), k = X + ',' + Z; if (cells.has(k) && cells.get(k) !== i) clash.push(`${t.id}: ${kind} / ${t.items[cells.get(k)][0]}`); cells.set(k, i) } })
  }
  const count = {}; for (const c of clash) count[c] = (count[c] ?? 0) + 1
  assert.deepEqual(Object.entries(count).filter(([, n]) => n > 4), [])
})
