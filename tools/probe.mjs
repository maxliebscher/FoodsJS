// Size, footing and weight of every dish without a browser. node tools/probe.mjs [kind ...]
import { Mesher } from '../src/mesher.js'
import { dishes } from '../src/dishes.js'
const pick = process.argv.slice(2)
let bad = 0
for (const [kind, d] of Object.entries(dishes)) {
  if (pick.length && !pick.includes(kind)) continue
  try {
    const m = new Mesher({ seed: 7 }); d.build(m, { left: 1 })
    let r = 0, lo = 9, hi = -9
    for (const b of [m.body, m.glass]) for (let i = 0; i < b.position.length; i += 3) { const p = b.position; r = Math.max(r, Math.hypot(p[i], p[i + 2])); lo = Math.min(lo, p[i + 1]); hi = Math.max(hi, p[i + 1]) }
    const tris = (m.body.index.length + m.glass.index.length) / 3, ok = lo > -.004 && lo < .006 && hi < .3 && r < .4 && tris < 160000 && m.body.position.every(Number.isFinite)
    if (!ok || pick.length) { bad += !ok; console.log(ok ? 'ok ' : 'BAD', kind, 'r', r.toFixed(3), 'y', lo.toFixed(4), hi.toFixed(3), 'triangles', tris, 'parts', m.items.length) }
  } catch (e) { bad++; console.log('BAD', kind, e.message, e.stack.split('\n')[1]) }
}
console.log(Object.keys(dishes).length + ' dishes, ' + bad + ' to fix')
