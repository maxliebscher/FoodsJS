// Films promo/FoodsJS-Launch.mp4 from the running lab. Needs ffmpeg on the path.
// node tools/trailer.mjs            the whole film, 1920x1080 at 60 frames
// node tools/trailer.mjs rome,pack  films two shots again and joins the film from what is there
// node tools/trailer.mjs sheet      four pictures of every shot on contact sheets, or: sheet rome,winter
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises'
import { inspect } from './chromium.mjs'
import { fps, seconds, shots } from './story.mjs'
const sheet = process.argv[2] === 'sheet', only = (process.argv[2] === 'sheet' ? process.argv[3] : process.argv[2])?.split(','), url = process.env.LAB_URL || 'http://127.0.0.1:4310/', lanes = Number(process.env.LANES) || 2, work = 'test-results/' + (sheet ? 'film-sheet' : 'film')
const [width, height] = sheet ? [960, 540] : [1920, 1080], list = shots.filter(s => !only || only.includes(s.name))
if (sheet || !only) await rm(work, { recursive: true, force: true }); await mkdir(work, { recursive: true })
const queue = [...list].sort((a, b) => b.frames - a.frames), faults = []
const ff = args => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg failed') }
await Promise.all(Array.from({ length: lanes }, async () => {
  const { browser, page, errors } = await inspect({ width, height })
  try {
    await page.goto(url + '?clean&dpr=1&table=edo'); await page.waitForSelector('body[data-ready=true]', { timeout: 40000, state: 'attached' })
    await page.evaluate(async () => { window.film = await import('/tools/film.js') })
    for (let s; s = queue.shift();) {
      if (!await page.evaluate(n => !!window.film.scenes[n], s.name)) { console.log('no scene yet:', s.name); continue }
      const t = Date.now(), pick = sheet ? [.12, .4, .7, .97].map(k => Math.round(k * (s.frames - 1))) : null
      for (let f = 0; f < s.frames; f++) {
        if (pick && !pick.includes(f)) continue
        await page.evaluate(([n, f, m]) => window.film.draw(n, f, m), [s.name, f, s.frames])
        const file = sheet ? `${s.name}-${pick.indexOf(f)}` : String(s.from + f).padStart(5, '0')
        await page.screenshot({ path: `${work}/${file}.jpg`, type: 'jpeg', quality: sheet ? 88 : 98 })
      }
      console.log(s.name, s.frames, ((Date.now() - t) / 1000).toFixed(1) + ' s')
    }
    faults.push(...errors)
  } finally { browser.close().catch(() => {}) }   // closing can take half a minute, the files are already written
}))
if (faults.length) { console.error(faults[0].slice(0, 900)); process.exitCode = 1 }
if (sheet) {
  const done = list.filter(s => existsSync(`${work}/${s.name}-3.jpg`))
  for (let p = 0; p < done.length; p += 4) {
    const files = done.slice(p, p + 4).flatMap(s => [0, 1, 2, 3].map(i => `${work}/${s.name}-${i}.jpg`))
    await writeFile(work + '/list.txt', files.map(f => `file '${f.split('/').pop()}'\nduration 1`).join('\n'))
    ff(['-threads', '1', '-f', 'concat', '-i', work + '/list.txt', '-vf', 'scale=480:270,tile=4x4', '-frames:v', '1', '-fps_mode', 'passthrough', '-q:v', '3', `test-results/film-${p / 4}.jpg`])
  }
} else {
  const wav = 'test-results/score.wav'
  if (spawnSync(process.execPath, ['tools/score.mjs', wav], { stdio: 'inherit' }).status) throw new Error('No sound')
  await mkdir('promo', { recursive: true })
  ff(['-framerate', String(fps), '-i', work + '/%05d.jpg', '-i', wav, '-t', String(seconds), '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '14M', '-bufsize', '30M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-metadata', 'title=FoodsJS', work + '/film.mp4'])
  await copyFile(work + '/film.mp4', 'promo/FoodsJS-Launch.mp4')
}
process.exit()
