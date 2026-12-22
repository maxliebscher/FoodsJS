// node demo/wordmark.inline.mjs   Copies the wordmark into index.html, where it must stand before any script has loaded.
import { readFileSync, writeFileSync } from 'node:fs'
import { wordmark } from './wordmark.js'
const page = new URL('../index.html', import.meta.url), html = readFileSync(page, 'utf8')
writeFileSync(page, html.replace(/<!--wordmark-->.*<!--\/wordmark-->/s, () => `<!--wordmark-->${wordmark()}<!--/wordmark-->`))
