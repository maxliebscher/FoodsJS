// node tools/check.mjs [gpu|gl]   Leak, idle and frame-time check against a running server (LAB_URL).
import { inspect } from './chromium.mjs'
const mode = ['gpu', 'gl'].find(m => process.argv.includes(m)), url = process.env.LAB_URL || 'http://127.0.0.1:4310/'
const { browser, page, errors } = await inspect({ width: 1500, height: 950, gpu: true })
try {
  await page.goto(`${url}?table=pfalz&clean${mode ? '&' + mode : ''}`)
  await page.waitForSelector('body[data-ready=true]', { timeout: 60000, state: 'attached' })
  const r = await page.evaluate(async () => {
    const lab = window.foodsLab, probe = document.createElement('canvas').getContext('webgl2'), ext = probe.getExtension('WEBGL_debug_renderer_info')
    const out = { adapter: ext ? probe.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown', backend: lab.backend }, memory = []
    for (let round = 0; round < 2; round++) { for (const t of lab.tables) await lab.show('clean&table=' + t.id); await lab.show('clean&table=pfalz'); const m = lab.metrics(); memory.push([m.slots, m.geometries, m.textures]) }
    out.memory = memory
    const f = lab.metrics().frames; await new Promise(r => setTimeout(r, 1500)); out.idleFrames = lab.metrics().frames - f
    out.frames = {}
    for (const t of ['pfalz', 'court', 'edo', 'mughal']) { await lab.show('clean&table=' + t); const b = performance.now(); await lab.show('clean&table=' + t); const build = Math.round(performance.now() - b); out.frames[t] = { build, ...await lab.measure(150), draws: lab.metrics().draws, triangles: lab.metrics().triangles } }
    return out
  })
  console.log(JSON.stringify(r, null, 1))
  if (errors.length) { console.error(errors.length + ' errors: ' + errors[0].slice(0, 600)); process.exitCode = 1 }
} finally { browser.close().catch(() => {}) }
process.exit()
