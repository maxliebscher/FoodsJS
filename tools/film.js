// Runs inside the lab, loaded by tools/trailer.mjs. Every picture depends only on its frame number.
import { Box3, Sphere, Vector3 } from 'three/webgpu'
import { seek, wordmark } from '../demo/wordmark.js'
const lab = window.foodsLab, stage = lab.stage, { camera, controls } = stage
const clamp = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }, out = (a, b, x) => 1 - (1 - clamp((x - a) / (b - a))) ** 3
const layer = document.body.appendChild(document.createElement('div')); layer.id = 'film'
const css = document.head.appendChild(document.createElement('style'))
css.textContent = `#film{position:fixed;inset:0;z-index:99;pointer-events:none;color:#fbf3e4;font-family:Georgia,'Times New Roman',serif;font-size:calc(100vh/1080)}
#film>*{position:absolute}#film .big{inset:auto 0 9.5em;font-size:1em;text-align:center}#film .big b{font-size:148em;font-weight:700;letter-spacing:-.025em;line-height:1;text-shadow:0 .02em .35em #000b,0 0 .08em #0006}
#film .big{inset:auto 0 calc(100vh*.085)}#film .age{left:calc(100vh*.074);bottom:calc(100vh*.07);text-shadow:0 0 1.1em #000c}#film .age b{display:block;font-size:140em;font-weight:700;letter-spacing:-.03em;line-height:1;text-shadow:0 0 .35em #000a}
#film .age span{display:block;font-size:66em;margin-top:.22em;opacity:1;text-shadow:0 0 .5em #000}#film .dark{inset:0;background:#050404}#film .shade{inset:0;background:radial-gradient(75vw 62vh at 0 100%,#0b0705c4,#0b070570 45%,#0b070500 100%)}#film .head{inset:0 0 50vh;background:linear-gradient(#0b0705a8,#0b070500)}#film .foot{inset:52vh 0 0;background:linear-gradient(#0b070500,#0b0705a8)}
#film .code{right:calc(100vh*.09);top:50%;transform:translateY(-50%);font:600 45em/1.5 Consolas,'Cascadia Mono',monospace;white-space:pre;color:#f3e9d8;background:#100b08e6;border:1px solid #fff2;border-radius:.7em;padding:1.1em 1.5em}
#film .code i{font-style:normal;color:#e9a45c}#film .code u{text-decoration:none;color:#a9c98b}#film .code s{text-decoration:none;color:#8f8375}
#film .hand{width:calc(100vh*.05);left:0;top:0;filter:drop-shadow(0 2px 4px #0009)}`
/** Arrives fast and never quite stops. */
const glide = x => .72 * out(0, .8, x) + .28 * x
let html = '', steamy = 1
const say = text => { html += text }
const big = (text, k = 1, extra = '') => say(`<div class="${extra.includes('auto') ? 'head' : 'foot'}" style="opacity:${k}"></div><div class="big" style="opacity:${k};${extra}"><b>${text}</b></div>`)
const place = (year, name, x) => { const k = out(0, .16, x); say(`<div class="shade" style="opacity:${k}"></div><div class="age" style="opacity:${k};transform:translateX(${(1 - k) * -24}px)"><b>${year}</b><span>${name}</span></div>`) }
const dark = k => { if (k > 0) say(`<div class="dark" style="opacity:${k}"></div>`) }

let subject
/** Aims at a dish or at the whole table. */
function look(kind) {
  const rows = stage.set.rows, row = kind && rows.find(r => r.kind === kind)
  if (row) row.dish.group.position.y = 0
  if (row) { row.dish.group.updateMatrixWorld(true); const s = new Box3().setFromObject(row.dish.group).getBoundingSphere(new Sphere()); subject = { c: s.center.clone(), r: s.radius, row } } else {
    const b = new Box3(); for (const r of rows) b.expandByObject(r.dish.group); const s = b.getBoundingSphere(new Sphere()); subject = { c: s.center.clone().setY(.03), r: s.radius * .8 }
  }
}
/** az, el in radians, d in radii of the subject, x and y move the picture in radii. */
function pose(az, el, d, x = 0, y = 0) {
  const R = subject.r, side = new Vector3(Math.cos(az), 0, -Math.sin(az)), t = subject.c.clone().addScaledVector(side, x * R); t.y += y * R
  controls.target.copy(t)
  camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d * R).add(t)
  camera.lookAt(t); camera.updateMatrixWorld()
}
const path = (a, b, k) => pose(...a.map((v, i) => mix(v, b[i], k)))
let shown = '', built = ''
const show = async (q, kind) => { if (shown !== q) { await lab.show(q + '&clean&film&dpr=1'); shown = q; built = '' } look(kind) }
const each = f => { for (const r of stage.set.rows) f(r.dish, r.kind); stage.rig.redraw() }
/** Lets a dish drop onto the table and settle within a few frames. */
function land(f) { const g = subject.row.dish.group, h = f < 7 ? .1 * (1 - (f / 7) ** 2) : .012 * Math.max(0, Math.sin((f - 7) / 7 * Math.PI)) * (f < 14); g.position.y = h; stage.rig.redraw(); return f > 6 && f < 18 ? Math.sin(f * 2.4) * .006 * (1 - (f - 6) / 12) : 0 }

const hit = (table, dish, text, a, b) => ({ async at(f, x) { await show(`table=${table}&dish=${dish}`, dish); const s = dish === 'burger' ? 0 : land(f); path(a, b, glide(x)); camera.position.y += s * .5; camera.updateMatrixWorld(); big(text) } })
const age = (table, dish, year, name, a, b, more) => ({ async at(f, x, n) { await show(`table=${table}${dish ? '&dish=' + dish : ''}`, dish); path(a, b, mix(x, ease(0, 1, x), .5)); more?.(f, x, n); place(year, name, f / 60) } })
const years = [['street', 2024], ['diner', 1955], ['russia', 1890], ['mughal', 1640], ['rome', 150]]

export const scenes = {
  burger: hit('street', 'burger', 'No photos.', [.62, .2, 3.6, 0, -.14], [.28, .24, 2.6, 0, -.18]),
  nigiri: hit('edo', 'nigiri', 'No scans.', [.95, .5, 3, 0, -.12], [.72, .46, 2.6, 0, -.16]),
  roastturkey: hit('newengland', 'roastturkey', 'No model files.', [.55, .3, 3.2, 0, -.12], [.34, .32, 2.8, 0, -.16]),
  blackforest: hit('sweets', 'blackforest', 'Just code.', [-.3, .34, 3.1, 0, -.1], [-.1, .36, 2.7, 0, -.14]),
  feast: { async at(f, x) { await show('table=court'); if (!f) each(d => d.age({ days: 0 })); path([-.5, .16, 2.1, .1, -.05], [.12, .5, 3.1, 0, -.1], glide(x)); big('Set a table.', ease(.12, .25, x)) } },
  spoil: { async at(f, x) { await show('table=court'); const day = 38 * ease(.05, .95, x) ** 1.4; steamy = 0; each(d => d.age({ days: day, temp: 24, humidity: .85 })); path([.12, .5, 3.1, 0, -.1], [.3, .36, 1.75, -.1, -.05], ease(0, 1, x)); big(x < .52 ? 'Leave it.' : `Day ${Math.round(day)}.`, ease(0, .1, x)) } },
  rewind: { async at(f, x, n) {
    const back = Math.round(n * .36)
    if (f < back) { await show('table=court'); steamy = 0; const k = f / back; each(d => d.age({ days: 38 * (1 - k) ** 1.6, temp: 24, humidity: .85 })); path([.3, .36, 1.75, -.1, -.05], [.7, .5, 2.6, 0, -.05], k * k) } else {
      const k = (f - back) / (n - back), i = Math.min(4, Math.floor(k * 5)); await show('table=' + years[i][0]); pose(.7 + k * 2.6 - i * .5, .55, 2.5 - (k * 5 % 1) * .35)
    }
    const y = Math.round(mix(2026, -32000, ease(.3, .97, x) ** 2.4)); big(y < 0 ? `${(-y).toLocaleString('en-US')} BC` : `${y}`, 1, 'font-variant-numeric:tabular-nums'); dark(ease(.82, .93, x))
  } },
  iceage: age('iceage', 'firehaunch', '32,000 BC', 'First, fire.', [.75, .16, 2.3, -.05, 0], [.12, .3, 3.3, -.2, -.05], (f, x) => dark(1 - ease(0, .09, x))),
  egypt: age('egypt', null, '1350 BC', 'Thebes', [-.55, .3, 2.6, 0, 0], [-.3, .4, 2.35, 0, 0]),
  athens: age('athens', 'octopus', '400 BC', 'Athens', [-.75, .36, 3.6, -.15, 0], [-.5, .42, 3.1, -.15, 0]),
  rome: age('rome', 'panis', 'AD 150', 'Rome. Bread goes in raw.', [-.2, .42, 3.4, -.35, 0], [.2, .34, 2.7, -.3, 0], (f, x) => { { subject.row.dish.cook({ method: 'bake', temp: 215, minutes: 62 * ease(.1, .86, x) }); stage.rig.redraw() } }),
  hangzhou: age('hangzhou', 'baozi', '1200', 'Hangzhou', [-.75, .42, 3.6, -.2, 0], [-.5, .4, 3.1, -.2, 0]),
  tenochtitlan: age('tenochtitlan', null, '1500', 'Tenochtitlan', [.5, .42, 2.5, 0, 0], [.25, .36, 2.25, 0, 0]),
  mughal: age('mughal', 'biryani', '1640', 'Agra', [-.7, .24, 2.7, .1, 0], [.05, .42, 4.4, -.2, 0]),
  edo: age('edo', null, '1820', 'Edo', [.6, 1.15, 2.5, 0, 0], [-.1, .4, 2.35, 0, 0]),
  saxony: { async at(f, x, n) { const bites = [1, .82, .64, .46, .3], i = Math.min(4, Math.floor(f / 15)); await show(`table=saxony&dish=stollen&left=${bites[i]}`, 'stollen'); subject.r = .19; subject.c.set(stage.set.rows.find(r => r.kind === 'stollen').dish.group.position.x, .04, subject.c.z); path([.5, .36, 3.4, 0, 0], [.2, .42, 2.9, 0, 0], x); place('1900', 'Saxony. Help yourself.', f / 60) } },
  winter: { async at(f, x) { await show('table=swede'); path([.35, .2, 2.7, 0, 0], [.2, .27, 2.2, 0, 0], ease(0, 1, x)); place('1917', 'Some winters were turnips.', f / 60 - .25); dark(Math.max(.9 * (1 - ease(0, .1, x)), .95 * ease(.92, 1, x))) } },
  diner: age('diner', 'applepie', '1955', 'And then there was pie.', [-.6, .5, 2.6, 0, 0], [.15, .34, 3.7, -.2, 0]),
  pfalz: age('pfalz', null, '1985', 'Palatinate', [-.45, .3, 2.5, 0, 0], [-.2, .38, 2.3, 0, 0]),
  orbit: age('orbit', null, '2001', 'Low Earth orbit', [.3, .25, 2.6, 0, 0], [-.1, .4, 2.5, 0, 0], (f, x) => { stage.set.rows.forEach((r, i) => { const g = r.dish.group; g.userData.y ??= g.rotation.y; const k = ease(0, .8, x); g.position.y = k * (.05 + i % 3 * .025); g.rotation.set(Math.sin(i * 2.1) * .13 * k, g.userData.y + x * (i % 2 ? .5 : -.4), Math.cos(i * 1.7) * .13 * k) }); stage.rig.redraw() }),
  nightmarket: age('nightmarket', 'satay', '2005', 'Night market', [.6, .32, 3, 0, 0], [.35, .36, 2.6, 0, 0]),
  street: age('street', 'burger', '2024', 'Back where we started.', [.05, .2, 2.7, 0, 0], [.4, .34, 5, -.4, 0]),
  lab: { async at(f, x) {
    const step = f < 46 ? 0 : f < 88 ? 1 : 2
    if (shown !== 'lab') { await lab.show('table=street&film&dpr=1'); shown = 'lab'; built = 0; document.getElementById('dock').style.zoom = 1.12 }
    const act = [() => { stage.state.mode = 'served'; stage.state.days = 0; stage.actions.region('all'); stage.actions.table('street') }, () => { stage.actions.overview(); stage.actions.region('africa') }, () => { stage.actions.dish('melon'); stage.actions.set({ mode: 'wait', climate: 'summer', days: 0 }) }]
    if (built !== step) { act[step](); built = step }
    if (step === 2) stage.actions.set({ days: 26 * ease(112, 168, f) })
    controls.dispatchEvent({ type: 'start' })
    look(step === 2 ? 'melon' : null)
    step === 2 ? path([-.75, .5, 4, 0, -.34], [-.5, .46, 3.3, 0, -.3], ease(88, 180, f)) : pose(.3 - x * .5, .46, 3, 0, -.16)
    const mid = q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r] }, start = [innerWidth * .62, innerHeight * .5], sel = mid('.region'), v = subject.c.clone().project(camera), seen = [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight], range = document.querySelector('#progress').getBoundingClientRect()
    const thumb = [range.x + 12 + (range.width - 24) * stage.state.days / 45, range.y + range.height / 2]
    const go = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)]
    const dish = [innerWidth * .56, innerHeight * .42], at = f < 46 ? go(start, sel, ease(6, 40, f)) : f < 88 ? go(sel, dish, ease(50, 84, f)) : f < 112 ? go(dish, thumb, ease(91, 110, f)) : thumb
    const press = [44, 86, 111].some(k => Math.abs(f - k) < 4) || f > 111 && f < 168
    say(`<svg class="hand" viewBox="0 0 24 30" style="transform:translate(${at[0] - 4}px,${at[1] - 2}px) scale(${press ? .86 : 1})"><path d="M3 2v21l5.4-5 3.6 8.6 4-1.7-3.6-8.4H20z" fill="#fffaf0" stroke="#17110d" stroke-width="1.6" stroke-linejoin="round"/></svg>`)
    big(step === 0 ? '41 tables.' : step === 1 ? '232 dishes.' : 'Watch it spoil.', 1, 'inset:calc(100vh*.07) 0 auto')
  } },
  code: { async at(f, x) {
    if (stage.state.mode !== 'served') stage.state.mode = 'served'
    await show('solo&table=belle&dish=gugelhupf&left=.7', 'gugelhupf')
    const cook = ease(.24, .5, x), old = ease(.6, .9, x), cake = subject.row.dish; steamy = 0
cake.cook({ method: 'bake', temp: 180, minutes: 50 + 40 * cook }); cake.age({ days: 24 * old }); stage.rig.redraw()
    path([.6, .36, 3.3, .82, -.05], [.2, .44, 2.9, .74, -.05], x)
    const lines = [[0, `<i>const</i> cake = buildFood(\n  planFood(<u>'gugelhupf'</u>),\n  { pantry })`], [.22, `\n\ncake.cook({ temp: 180,\n  minutes: ${Math.round(50 + 40 * cook)} })`], [.58, `\n\ncake.age({ days: ${Math.round(24 * old)} })`]]
    say(`<div class="code">${lines.map(([k, t]) => `<span style="opacity:${ease(k, k + .05, x)}">${t}</span>`).join('')}</div>`)
  } },
  pack: { async at(f, x) {
    await show('table=court'); if (!f) each(d => d.age({ days: 0 })); steamy = 0; pose(.2 + x * .22, 1.08, 2.15 + x * .25, 0, 0); dark(.7)
    const a = ease(18, 60, f), b = ease(50, 92, f), t = clamp((f - 230) / 26), wob = 1 - t, fx = 50 + 95 * wob * Math.cos(t * 9) , fy = 44 - 120 * wob - 30 * wob * Math.sin(t * 13)
    const fly = f < 230 ? '' : `<svg viewBox="-10 -10 20 20" style="position:absolute;left:${.57 + .535 * fx / 100}em;top:${.237 + .535 * fy / 100}em;width:.16em;height:.16em;overflow:visible;transform:translate(-50%,-50%) rotate(${t < 1 ? 160 + t * 220 : 20 + (f > 272 && f < 278 ? 14 : 0)}deg)"><path d="M-2-1C-9 1-9 9-4 9S-1 3 0 0zM2-1C9 1 9 9 4 9S1 3 0 0z" fill="#8d8478" fill-opacity="${t < 1 ? .5 : .75}" stroke="#14100d" stroke-width=".9"/><ellipse cy="1.5" rx="2.6" ry="5" fill="#14100d"/><circle cy="-4.4" r="2.4" fill="#7a2413"/></svg>`
    say(`<div class="mark" style="inset:0;display:grid;place-content:center;justify-items:center;--ground:#0d0806;--well:#0d0806"><div style="position:relative;font-size:300em;line-height:0;transform:scale(${mix(1.06, 1, out(0, 1, f / 40))})">${wordmark()}${fly}</div>
      <b style="font-size:88em;font-weight:700;margin-top:1.12em;opacity:${a};transform:translateY(${(1 - a) * 14}px)"><span style="color:#cdbda3">github.com/</span>maxliebscher/FoodsJS</b><span style="font-size:58em;margin-top:.7em;color:#e2d3ba;opacity:${b}">232 dishes for Three.js. WebGPU and WebGL 2.</span></div>`)
    dark(ease(290, 300, f))
  } }
}
/** One picture without lettering, for tools/media.mjs. */
export async function still(table, dish, at, { cook, age } = {}) {
  layer.innerHTML = ''; stage.state.mode = 'served'
  await show(`table=${table}${dish ? '&dish=' + dish : ''}`, dish)
  const all = dish ? [subject.row.dish] : stage.set.rows.map(r => r.dish)
  for (const d of all) { if (cook) d.cook(cook); d.age(age ?? { days: 0 }) }
  stage.rig.redraw(); pose(...at); controls.dispatchEvent({ type: 'start' })
  if (stage.set.steam) { stage.set.steam.mesh.visible = !age; stage.set.steam.time = 5 }
  await new Promise(requestAnimationFrame); stage.draw(); await new Promise(requestAnimationFrame)
}
/** Draws one picture and its lettering. */
export async function draw(name, f, n) {
  html = ''; steamy = 1; layer.style.zoom = 1
  await scenes[name].at(f, f / Math.max(1, n - 1), n)
  if (stage.set.steam) { stage.set.steam.mesh.visible = !!steamy; stage.set.steam.time = 3 + f / 60 }
  controls.dispatchEvent({ type: 'start' })
  layer.innerHTML = html; const mark = layer.querySelector('.fjs'); if (mark) seek(mark, 2 + f / 60, ease(.02, .26, f / n))
  await new Promise(requestAnimationFrame); stage.draw(); await new Promise(requestAnimationFrame)
}
