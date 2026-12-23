// node tools/mouse.mjs   Works the showcase with mouse and keyboard and compares the address and the picture.
import { inspect } from './chromium.mjs'
const { browser, page, errors } = await inspect({ width: 1500, height: 950, gpu: false }), failed = []
const at = () => new URL(page.url()).searchParams, metrics = () => page.evaluate(() => window.foodsLab.metrics())
const check = (name, ok, note = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, note); if (!ok) failed.push(name) }
const rest = () => page.waitForTimeout(700), button = name => page.getByRole('button', { name, exact: true })
const shot = async () => (await page.screenshot({ clip: { x: 0, y: 0, width: 1500, height: 780 } })).toString('base64')
try {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(process.env.LAB_URL || 'http://127.0.0.1:4310/')
  await page.waitForSelector('body[data-ready=true]', { timeout: 40000 }); await rest()
  check('English first', await page.evaluate(() => document.documentElement.lang) === 'en')
  let a = await shot(); await page.mouse.move(700, 120); await page.mouse.down(); await page.mouse.move(900, 160, { steps: 6 }); await page.mouse.up(); await rest(); check('drag turns the table', await shot() !== a)
  await page.locator('select.region').selectOption('africa'); await rest(); check('region filter', at().get('region') === 'africa', await page.locator('.line button:visible').count() + ' tables')
  const before = at().get('table'); await page.locator('body').click({ position: { x: 20, y: 20 } }); await page.keyboard.press('ArrowRight'); await rest(); check('arrow stays in the region', at().get('table') !== before && at().get('region') === 'africa', at().get('table'))
  await page.locator('select.region').selectOption('all'); await rest()
  await page.locator('input[type=search]').fill('Raised game pie'); await page.locator('input[type=search]').press('Enter'); await page.locator('input[type=search]').blur(); await rest(); check('search walks up to the dish', at().get('dish') === 'raisedpie')
  a = await shot(); await page.locator('label:has([data-w=left]) input').fill('0.4'); await rest(); check('left slider cuts the pie', await shot() !== a && +at().get('left') === .4, at().get('left'))
  await button('Prepare').click(); await rest(); check('prepare', at().get('mode') === 'cook')
  await button('Let it stand').click(); await rest(); a = await shot(); await page.locator('#progress').fill('25'); await rest(); check('standing changes the food', await shot() !== a)
  await button('Served').click(); await button('New serving').click(); await rest(); check('new serving', at().get('seed') === '1')
  await button('Copy link').click(); check('copy link', await page.evaluate(() => navigator.clipboard.readText()) === page.url())
  await button('DE').click(); await rest(); check('German', at().get('lang') === 'de' && await button('Neu anrichten').isVisible()); await button('EN').click(); await rest()
  await button('Whole table').click(); await rest(); check('overview', !at().get('dish'))
  await button('Steam').click(); await rest(); const f = await page.evaluate(async () => { const n = foodsLab.metrics().frames, t = performance.now(); await new Promise(r => setTimeout(r, 1500)); return (foodsLab.metrics().frames - n) / (performance.now() - t) * 1000 }); check('steam runs below 32 fps', f > 2 && f < 32, f.toFixed(1) + ' fps')
  await button('Steam').click(); await rest(); f = (await metrics()).frames; await page.waitForTimeout(1200); check('idle again', (await metrics()).frames === f)
  check('no errors', !errors.length, errors[0]?.slice(0, 300))
} finally { await browser.close() }
if (failed.length) process.exitCode = 1
