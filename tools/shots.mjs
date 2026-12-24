// node tools/shots.mjs name:query ...   Needs a running server (LAB_URL).
import { inspect } from './chromium.mjs'
const [width, height] = (process.env.SIZE || '1500x950').split('x').map(Number), url = process.env.LAB_URL || 'http://127.0.0.1:4310/'
const args = process.argv.slice(2), gpu = args.some(a => /[?:&]gpu/.test(a)), { browser, page, errors } = await inspect({ width, height, gpu })
try {
  let open
  for (const arg of args) {
    const cut = arg.indexOf(':'), name = arg.slice(0, cut), query = arg.slice(cut + 1), native = query.match(/(^|&)(gpu|gl)(?=&|$)/)?.[2] ?? ''
    if (open !== native) {
      for (let i = 0; ; i++) { await page.goto(url + '?' + query); try { await page.waitForSelector('body[data-ready=true]', { timeout: 40000 }); break } catch (e) { if (i > 1) throw e } }
      open = native
    } else await page.evaluate(q => window.foodsLab.show(q), query)
    await page.screenshot({ path: `test-results/${name}.png` })
    console.log(name, JSON.stringify(await page.evaluate(() => window.foodsLab.metrics())))
  }
  if (errors.length) { console.error(errors.length + ' errors: ' + errors[0].slice(0, 1500)); process.exitCode = 1 }
} finally { await browser.close() }
