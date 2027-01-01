const words = {
  de: { on: 'auf', served: 'Serviert', cook: 'Zubereiten', wait: 'Stehen lassen', left: 'Übrig', climate: 'Wo', method: 'Wie', temp: 'Hitze', kitchen: 'Küche 20 °C', breadbox: 'Brotkasten', summer: 'Hochsommer', cellar: 'Keller 10 °C', fridge: 'Kühlschrank', frost: 'Frost', boil: 'Kochen', steam: 'Dämpfen', bake: 'Backen', roast: 'Braten', fry: 'Frittieren', grill: 'Grillen', smoke: 'Räuchern', play: 'Abspielen', pause: 'Anhalten', vapour: 'Dampf', again: 'Neu anrichten', all: 'Ganze Tafel', find: 'Gericht suchen', day: 'Tag', days: 'Tage', min: 'min', core: 'Kern', table: 'Die ganze Tafel', bc: 'v. Chr.', count: 'Speisen', link: 'Link kopieren', copied: 'Link kopiert', since: 'seit', hint: 'Speise anklicken. Ziehen dreht die Tafel.', region: 'Region', world: 'Welt', europe: 'Europa', orient: 'Orient', africa: 'Afrika', asia: 'Asien', americas: 'Amerika', oceania: 'Ozeanien', edge: 'See, Eis, All' },
  en: { on: 'on', served: 'Served', cook: 'Prepare', wait: 'Let it stand', left: 'Left', climate: 'Where', method: 'How', temp: 'Heat', kitchen: 'Kitchen 20 °C', breadbox: 'Bread bin', summer: 'High summer', cellar: 'Cellar 10 °C', fridge: 'Fridge', frost: 'Freezer', boil: 'Boil', steam: 'Steam', bake: 'Bake', roast: 'Roast', fry: 'Deep-fry', grill: 'Grill', smoke: 'Smoke', play: 'Play', pause: 'Pause', vapour: 'Steam', again: 'New serving', all: 'Whole table', find: 'Find a dish', day: 'day', days: 'days', min: 'min', core: 'Core', table: 'The whole table', bc: 'BC', count: 'dishes', link: 'Copy link', copied: 'Link copied', since: 'since', hint: 'Click a dish. Drag to turn the table.', region: 'Region', world: 'World', europe: 'Europe', orient: 'Near East', africa: 'Africa', asia: 'Asia', americas: 'Americas', oceania: 'Oceania', edge: 'Sea, ice, orbit' }
}
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k.startsWith('on') ? n.addEventListener(k.slice(2), v) : k in n && k !== 'list' ? n[k] = v : n.setAttribute(k, v); n.append(...kids); return n }
/** The dock: a line of years, the chosen dish and what happens to it. */
export function panel({ state, tables, regions, climates, actions, backend, describe, kinds, playing, steam, report }) {
  const w = k => words[state.lang][k], year = y => y < 0 ? `${-y} ${w('bc')}` : String(y)
  const title = el('h1'), sub = el('p'), find = el('input', { type: 'search', list: 'dishes', onchange: () => { const k = kinds.find(k => [describe(k).de, describe(k).en].includes(find.value)); if (k) { actions.dish(k); find.value = ''; find.blur() } } }), options = el('datalist', { id: 'dishes' })
  const modes = Object.fromEntries(['served', 'cook', 'wait'].map(k => [k, el('button', { onclick: () => actions.set({ mode: k }) })]))
  const slider = el('input', { type: 'range', min: 0, step: .1, id: 'progress', oninput: () => actions.set(state.mode === 'cook' ? { minutes: +slider.value } : { days: +slider.value }) }), out = el('output', { htmlFor: 'progress' })
  const play = el('button', { className: 'play', onclick: actions.play })
  const select = (keys, key) => el('select', { onchange: e => actions.set({ [key]: e.target.value }) }, ...keys.map(k => el('option', { value: k })))
  const where = select(Object.keys(climates), 'climate'), how = select(['bake', 'roast', 'fry', 'grill', 'boil', 'steam', 'smoke'], 'method')
  const heat = el('input', { type: 'range', min: 80, max: 320, step: 10, oninput: () => actions.set({ temp: +heat.value }) }), heatOut = el('output'), left = el('input', { type: 'range', min: 0, max: 1, step: .05, onchange: () => actions.set({ left: +left.value }) })
  const label = (key, ...kids) => el('label', { className: 'field' }, el('span', { 'data-w': key }), ...kids), whereF = label('climate', where), howF = label('method', how), heatF = label('temp', heat, heatOut), leftF = label('left', left)
  const back = el('button', { onclick: actions.overview }), vapour = el('button', { onclick: actions.steam }), again = el('button', { onclick: () => actions.set({ seed: (state.seed + 1) % 10000 }) })
  const link = el('button', { onclick: async () => { try { await navigator.clipboard.writeText(location.href); link.textContent = w('copied'); setTimeout(sync, 1400) } catch { link.textContent = location.search } } }), lang = el('button', { onclick: actions.lang })
  const years = tables.map(t => el('button', { onclick: () => actions.table(t.id) }, el('b'), el('span')))
  const brand = el('a', { className: 'brand', href: 'https://github.com/maxliebscher/FoodsJS' }, 'Foods', el('em', { textContent: 'JS' }))
  brand.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21c-4.4 1.4-4.4-2.2-6.2-2.7M15.2 22v-3.5c0-1 .1-1.6-.5-2.3 3.3-.4 6.6-1.7 6.6-7.3 0-1.6-.5-2.8-1.4-3.8.2-.6.5-2.1-.2-3.8 0 0-1.2-.4-4 1.5a15 15 0 0 0-7.4 0C5.5.9 4.3 1.3 4.3 1.3c-.7 1.7-.4 3.2-.2 3.8-.9 1-1.4 2.2-1.4 3.8 0 5.6 3.3 6.9 6.6 7.3-.6.7-.5 1.3-.5 2.3V22"/></svg>')
  const where2 = el('select', { className: 'region', onchange: () => actions.region(where2.value) }, ...['all', ...regions].map(k => el('option', { value: k })))
  const run = el('div', { className: 'run' }, play, slider, out)
  document.getElementById('dock').append(
    el('section', { className: 'story' }, el('div', { className: 'name' }, title, sub), el('div', { className: 'work' }, el('div', { className: 'modes' }, ...Object.values(modes)), run, el('div', { className: 'fields' }, howF, heatF, whereF, leftF)), el('div', { className: 'tools' }, find, options, back, again, vapour, link, lang)),
    el('nav', { className: 'years' }, brand, where2, el('div', { className: 'line' }, ...years)))
  // The wheel moves the years sideways, faded edges show that more are waiting.
  const line = years[0].parentElement, edges = () => { line.style.setProperty('--l', line.scrollLeft > 4 ? '36px' : '0px'); line.style.setProperty('--r', line.scrollLeft + line.clientWidth < line.scrollWidth - 4 ? '36px' : '0px') }
  line.addEventListener('scroll', edges, { passive: true }); addEventListener('resize', edges)
  line.addEventListener('wheel', e => { if (!e.deltaX) { line.scrollLeft += e.deltaY; e.preventDefault() } }, { passive: false })
  let spoken, at, area
  const cuts = new Set(['saltham', 'raisedpie', 'cheesewheel', 'faminebread', 'warbread', 'cornbread', 'pumpkinpie', 'kulebyaka', 'gugelhupf', 'frankfurterkranz', 'stollen', 'onionpie', 'pizza', 'blackforest'])
  function sync() {
    const t = tables.find(t => t.id === state.table), d = state.dish && describe(state.dish), L = state.lang
    if (spoken !== L) {
      spoken = L; document.documentElement.lang = L
      for (const n of document.querySelectorAll('[data-w]')) n.textContent = w(n.dataset.w)
      for (const s of [where, how]) for (const o of s.options) o.textContent = w(o.value)
      for (const [k, b] of Object.entries(modes)) b.textContent = w(k)
      for (const o of where2.options) o.textContent = w(o.value === 'all' ? 'world' : o.value)
      where2.setAttribute('aria-label', w('region'))
      brand.title = `FoodsJS ${w('on')} GitHub`; brand.setAttribute('aria-label', brand.title)
      find.placeholder = w('find'); find.setAttribute('aria-label', w('find')); options.replaceChildren(...kinds.map(k => el('option', { value: describe(k)[L] })))
      back.textContent = w('all'); again.textContent = w('again'); lang.textContent = L === 'de' ? 'EN' : 'DE'; vapour.textContent = w('vapour')
      years.forEach((b, i) => { b.children[0].textContent = year(tables[i].year); b.children[1].textContent = tables[i][L] })
    }
    link.textContent = w('link')
    title.textContent = d ? d[L] : t[L]
    sub.textContent = d ? `${t[L]}, ${year(t.year)}` : `${year(t.year)} · ${new Set(t.items.map(i => i[0])).size} ${w('count')} · ${w('hint')}`
    document.title = `FoodsJS · ${title.textContent}`
    for (const [k, b] of Object.entries(modes)) b.setAttribute('aria-pressed', k === state.mode)
    years.forEach((b, i) => b.setAttribute('aria-current', tables[i].id === state.table))
    where2.value = state.region; years.forEach((b, i) => { b.hidden = state.region !== 'all' && tables[i].region !== state.region })
    if (at !== state.table || area !== state.region) { at = state.table; area = state.region; years[tables.indexOf(t)].scrollIntoView({ block: 'nearest', inline: 'center' }) }
    edges()
    back.disabled = !state.dish; vapour.setAttribute('aria-pressed', steam())
    const clears = state.dish ? describe(state.dish).clears : false
    left.min = clears ? 0 : .1
    const cook = state.mode === 'cook', served = state.mode === 'served'
    run.hidden = served; howF.hidden = heatF.hidden = !cook; whereF.hidden = state.mode !== 'wait'; leftF.hidden = !served || !(cuts.has(state.dish) || clears)
    slider.max = cook ? 150 : 45; slider.value = cook ? state.minutes : state.days; slider.setAttribute('aria-label', w(state.mode))
    const n = Math.floor(state.days)
    out.textContent = cook ? `${Math.round(state.minutes)} ${w('min')}${report() ? ` · ${w('core')} ${Math.round(report().core)} °C` : ''}` : L === 'de' ? `${n} ${n === 1 ? 'Tag' : 'Tage'}` : `${n} ${n === 1 ? 'day' : 'days'}`
    play.setAttribute('aria-label', w(playing() ? 'pause' : 'play')); play.title = w(playing() ? 'pause' : 'play'); play.classList.toggle('on', playing())
    where.value = state.climate; how.value = state.method; heat.value = state.temp; heatOut.textContent = state.temp + ' °C'; left.value = state.left
  }
  document.body.dataset.backend = backend
  return { sync }
}
