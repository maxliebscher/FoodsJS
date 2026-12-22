// Pictures for the README, taken with the film camera. node tools/media.mjs [name,name]   needs ffmpeg
import { spawnSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { inspect } from './chromium.mjs'
const url = process.env.LAB_URL || 'http://127.0.0.1:4310/', only = process.argv[2]?.split(',')
// name: [table, dish or null, [azimuth, elevation, distance, x, y], state]
const shots = {
  iceage: ['iceage', 'firehaunch', [.1, .3, 3.4, -.1, 0]], egypt: ['egypt', null, [-.35, .4, 2.25, 0, 0]], rome: ['rome', null, [.3, .36, 2.3, 0, 0]], celts: ['celts', null, [.2, .36, 2.3, 0, 0]],
  court: ['court', null, [.12, .42, 2.5, 0, 0]], tenochtitlan: ['tenochtitlan', null, [.25, .38, 2.2, 0, 0]], mughal: ['mughal', 'biryani', [-.05, .42, 4.4, -.1, 0]], edo: ['edo', null, [-.05, .42, 2.3, 0, 0]],
  russia: ['russia', null, [.3, .4, 2.3, 0, 0]], ethiopia: ['ethiopia', null, [-.2, .5, 2.3, 0, 0]], swede: ['swede', null, [.2, .27, 2.3, 0, 0]], diner: ['diner', 'applepie', [.15, .34, 3.9, 0, 0]],
  hangzhou: ['hangzhou', 'baozi', [-.5, .42, 3.3, 0, 0]], marrakesh: ['marrakesh', null, [.2, .38, 2.2, 0, 0]], pfalz: ['pfalz', null, [-.2, .38, 2.2, 0, 0]], nightmarket: ['nightmarket', null, [.3, .4, 2.3, 0, 0]],
  polynesia: ['polynesia', null, [.2, .4, 2.3, 0, 0]], blackforest: ['sweets', 'blackforest', [-.15, .36, 3.4, 0, 0]],
  'bread-0': ['rome', 'panis', [.1, .42, 2.8, 0, 0], { cook: { method: 'bake', temp: 215, minutes: 0 } }], 'bread-1': ['rome', 'panis', [.1, .42, 2.8, 0, 0], { cook: { method: 'bake', temp: 215, minutes: 55 } }], 'bread-2': ['rome', 'panis', [.1, .42, 2.8, 0, 0], { cook: { method: 'bake', temp: 300, minutes: 130 } }],
  'fruit-0': ['court', 'applebowl', [.1, .45, 2.9, 0, 0]], 'fruit-1': ['court', 'applebowl', [.1, .45, 2.9, 0, 0], { age: { days: 4, temp: 31, humidity: .75 } }], 'fruit-2': ['court', 'applebowl', [.1, .45, 2.9, 0, 0], { age: { days: 20, temp: 31, humidity: .75 } }]
}
const list = Object.entries(shots).filter(([n]) => !only || only.includes(n)); await mkdir('docs/media', { recursive: true })
const { browser, page, errors } = await inspect({ width: 1600, height: 900 })
try {
  await page.goto(url + '?clean&dpr=1&table=edo'); await page.waitForSelector('body[data-ready=true]', { timeout: 40000, state: 'attached' })
  await page.evaluate(async () => { window.film = await import('/tools/film.js') })
  for (const [name, shot] of list) {
    await page.evaluate(s => window.film.still(...s), shot)
    const jpg = await page.screenshot({ type: 'jpeg', quality: 97 })
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-vf', 'scale=1200:-2:flags=lanczos', '-quality', '84', `docs/media/${name}.webp`], { input: jpg })
    if (r.status) throw new Error(String(r.stderr))
  }
  if (errors.length) { console.error(errors[0].slice(0, 900)); process.exitCode = 1 } else console.log(list.length + ' pictures')
} finally { browser.close().catch(() => {}) }
process.exit()
