// Every dish alone, six to a page, large enough to judge.
// node tools/sheet.mjs [from] [to] [query]   or   node tools/sheet.mjs dal,naan [query]
// @edo shows the whole table. NAME=asia writes test-results/asia-00.jpg and so on. TALL=1 gives four larger pictures a page.
import { inspect } from './chromium.mjs'
const args = process.argv.slice(2), list = args[0] && !/^\d+$/.test(args[0]) ? args.shift().split(',') : null, [from, to] = list ? [0, 999] : [+(args.shift() ?? 0), +(args.shift() ?? 999)], extra = args[0] ?? ''
const url = process.env.LAB_URL || 'http://127.0.0.1:4310/', name = process.env.NAME || 'sheet', big = !!process.env.TALL, W = big ? 980 : 660, H = big ? 740 : 500, each = big ? 4 : 6
const { browser, page, errors } = await inspect({ width: W, height: H })
try {
  await page.goto(url + '?clean'); await page.waitForSelector('body[data-ready=true]', { timeout: 40000 })
  const kinds = list ?? (await page.evaluate(() => window.foodsLab.kinds)).slice(from, to), cols = big ? 2 : 3, out = await browser.newPage({ viewport: { width: W * cols, height: H * 2 } })
  for (let p = 0; p < kinds.length; p += each) {
    let html = `<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${W}px);font:16px sans-serif;color:#fff">`
    for (const k of kinds.slice(p, p + each)) { await page.evaluate(q => window.foodsLab.show(q), k[0] === '@' ? `clean&table=${k.slice(1)}&${extra}` : `solo&clean&dish=${k}&${extra}`); html += `<div style="position:relative;height:${H}px"><img src="data:image/jpeg;base64,${(await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64')}"><b style="position:absolute;left:8px;top:6px;text-shadow:0 0 4px #000">${k}</b></div>` }
    await out.setContent(html); await out.screenshot({ path: `test-results/${name}-${String((from + p) / each | 0).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 88 })
  }
  if (errors.length) { console.error(errors[0].slice(0, 900)); process.exitCode = 1 }
} finally { await browser.close() }
