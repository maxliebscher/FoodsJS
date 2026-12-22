import { Vector3 } from 'three/webgpu'

/* The two o of "FoodsJS" are a pan and a pot, and what is in them cooks as far as the table is built.
   Then the camera stands straight above the table, so far away that two real plates lie exactly inside the two o.
   The drawn food gives way to the real food, the light opens from there and the camera swings down to its seat. */

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))

export function intro({ params, table, lang }) {
  const $ = id => document.getElementById(id), root = $('intro'), dock = $('dock')
  const absent = document.documentElement.classList.contains('plain'), still = matchMedia('(prefers-reduced-motion: reduce)').matches
  // ?intro=3 stretches the hand-over to three seconds, for a slow take.
  const asked = Number(params.get('intro')), span = asked > 1 ? Math.min(asked, 10) : 1.2
  const seat = { position: new Vector3(), target: new Vector3() }
  let t = -1, hurry = document.documentElement.classList.contains('hurry'), over = false, plan = null, done, breath = performance.now()
  const own = { get running() { return t >= 0 && !over }, step, rest, aim, serve, move, close }
  const skip = e => { hurry = true; e.stopImmediatePropagation(); if (t >= 0) t = 1 }
  const resized = () => { if (t >= 0) close() }
  if (absent) { close(); return own }

  const plates = [...root.querySelectorAll('.o')], ink = root.querySelector('.ink'), night = root.querySelector('.night')
  const y = table.year, place = root.querySelector('.place')
  place.append(Object.assign(document.createElement('b'), { textContent: y < 0 ? `${-y} ${lang === 'de' ? 'v. Chr.' : 'BC'}` : y }), table[lang])
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, skip, true)
  addEventListener('resize', resized)
  root.classList.add('cooking')
  step(.2)

  /** Real progress, 0 to 1. The food cooks on while the next dish blocks the page, it only needs the compositor. */
  function step(p) { if (!over) root.style.setProperty('--p', p.toFixed(3)) }
  /** Lets the browser paint, but only when the last pause is a while ago. */
  async function rest() {
    if (over || performance.now() - breath < 60) return
    await new Promise(r => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 40) })
    breath = performance.now()
  }

  /** The largest circle of a dish: its rim. `round` says how much of the outline lies on it. */
  function rim({ dish }) {
    const N = 48, R = new Float32Array(N), Y = new Float32Array(N), at = dish.group.position
    for (const mesh of dish.group.children) {
      const p = mesh.geometry.attributes.position.array
      for (let i = 0; i < p.length; i += 9) { const r = Math.hypot(p[i], p[i + 2]), b = Math.floor((Math.atan2(p[i + 2], p[i]) / Math.PI / 2 + .5) * N) % N; if (r > R[b]) { R[b] = r; Y[b] = p[i + 1] } }
    }
    const mid = a => [...a].sort((a, b) => a - b)[N >> 1], r = mid(R)
    return { x: at.x, y: at.y + mid(Y), z: at.z, r, round: R.filter(v => Math.abs(v / r - 1) < .04).length / N }
  }
  /** Finds the pair of plates that suits the word best and the place above them. */
  function aim(rows, camera, target, chosen) {
    if (absent || still || over) return
    seat.position.copy(camera.position); seat.target.copy(target)
    const back = seat.position.clone().sub(seat.target), far = back.length(), az = Math.atan2(back.x, back.z), el = Math.asin(back.y / far)
    const all = rows.map(row => ({ ...rim(row), row })), must = all.find(a => a.row === chosen)
    let best
    for (const a of all) for (const b of all) {
      if (a === b) continue
      const dx = b.x - a.x, dz = b.z - a.z, D = Math.hypot(dx, dz), turn = wrap(Math.atan2(-dz, dx) - az), mean = (a.r + b.r) / 2
      const cost = Math.abs(turn) * 1.1 + Math.abs(D / mean - 2.15) * .8 + Math.abs(Math.log(a.r / b.r)) * 1.2 + (2 - a.round - b.round) * 3 + .06 / mean + (must && a !== must && b !== must ? .6 : 0)
      if (!best || cost < best.cost) best = { cost, a, b, D, turn, mean }
    }
    if (!best) return
    for (const o of plates) o.style.transform = ''
    const px = plates.map(o => { const q = o.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2, r: q.width / 2 } })
    const { a, b, D, mean, turn } = best, gap = px[1].x - px[0].x, mx = (px[0].x + px[1].x) / 2, my = (px[0].y + px[1].y) / 2
    const f = innerHeight / 2 / Math.tan(camera.fov * Math.PI / 360), scale = Math.max(gap / D, px[0].r / mean * .78), turned = az + turn
    const right = (mx - innerWidth / 2) / scale, up = (innerHeight / 2 - my) / scale, s = Math.sin(turned), c = Math.cos(turned)
    const from = new Vector3((a.x + b.x) / 2 - c * right + s * up, (a.y + b.y) / 2, (a.z + b.z) / 2 + s * right + c * up)
    const q = ink.getBoundingClientRect(); ink.style.transformOrigin = `${mx - q.x}px ${my - q.y}px`
    plan = { camera, target, px, pair: [a, b], f, scale, from, height: f / scale, turned, turn, far, el, w: innerWidth, h: innerHeight }
    pose(0)
  }
  function pose(k) {
    const { camera, from, height, turned, turn, far, el } = plan
    const e = Math.PI / 2 + (el - Math.PI / 2) * k, a = turned - turn * k, d = height * (far / height) ** k, c = Math.cos(e)
    camera.position.lerpVectors(from, seat.target, k)
    camera.position.x += d * Math.sin(a) * c; camera.position.y += d * Math.sin(e); camera.position.z += d * Math.cos(a) * c
    camera.rotation.set(-e, a, 0, 'YXZ'); camera.updateMatrixWorld()
    return { e, d }
  }
  const v = new Vector3()
  /** One frame of the hand-over. Everything on the page follows the same camera. */
  function move(dt) {
    if (t < 0 || over) return
    if (t >= 1) return close()
    const { camera, pair, px, f, scale, w, h } = plan, { e } = pose(((x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2))(smooth(0, 1, t) * .35 + t * .65))
    const spots = pair.map(p => { v.set(p.x, p.y, p.z).applyMatrix4(camera.matrixWorldInverse); const z = -v.z; return { x: w / 2 + v.x * f / z, y: h / 2 - v.y * f / z, r: p.r * f / z, z } })
    const near = f / ((spots[0].z + spots[1].z) / 2) / scale, open = smooth(.2, .7, t), settle = smooth(0, .16, t), wide = Math.hypot(w, h)
    root.style.setProperty('--food', 1 - smooth(.06, .24, t))
    plates.forEach((o, i) => { const q = spots[i], s = 1 + (q.r / px[i].r - 1) * settle; o.style.transform = `translate(${(q.x - px[i].x) * settle}px,${(q.y - px[i].y) * settle}px) scale(${s},${s * Math.sin(e)})`; o.style.opacity = 1 - smooth(.36, .6, t) })
    ink.style.transform = `scale(${near})`; ink.style.opacity = 1 - smooth(.24, .52, t)
    const hole = q => { const r = q.r * .9 + wide * open ** 2.2; return `radial-gradient(circle at ${q.x}px ${q.y}px, #0000 ${r * (1 - .55 * open)}px, #000 ${r * (1 + .5 * open) + 1}px)` }
    night.style.maskImage = spots.map(hole).join(','); night.style.opacity = 1 - smooth(.55, .78, t)
    if (t > .55) reveal()
    t = Math.min(1, t + dt / span)
  }
  function reveal() { dock.classList.remove('waiting') }
  /** Hands over. Resolves when the table is at rest and the page belongs to the guest. */
  function serve(invalidate) {
    if (over) return
    step(1)
    if (hurry || !plan && !still) return close()
    if (still) { reveal(); root.classList.add('gone'); return new Promise(r => setTimeout(() => r(close()), 260)) }
    if (plan.w !== innerWidth || plan.h !== innerHeight) return close(true)
    root.classList.add('serving'); t = 0; invalidate()
    return new Promise(r => { done = r })
  }
  /** Ends it from any state. The camera sits where the page wanted it. */
  function close(moved) {
    if (over) return
    over = true
    removeEventListener('pointerdown', skip, true); removeEventListener('keydown', skip, true); removeEventListener('resize', resized)
    if (plan && moved !== true) { plan.camera.position.copy(seat.position); plan.camera.lookAt(seat.target) }
    root.remove(); dock.inert = false; reveal()
    done?.()
  }
  return own
}
