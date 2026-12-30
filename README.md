<h1 align="center">FoodsJS</h1>
<p align="center">Food from 34,000 years of history for <strong>Three.js</strong> · WebGPU &amp; WebGL&nbsp;2</p>

<p align="center">
  <a href="https://github.com/maxliebscher/FoodsJS/stargazers"><img src="https://img.shields.io/github/stars/maxliebscher/FoodsJS?style=flat-square&amp;labelColor=1e2433&amp;color=d9ae74" alt="GitHub stars"></a>
  <a href="https://github.com/maxliebscher/FoodsJS/releases"><img src="https://img.shields.io/github/package-json/v/maxliebscher/FoodsJS?style=flat-square&amp;labelColor=1e2433&amp;color=434b63&amp;label=version" alt="Version"></a>
  <a href="https://github.com/maxliebscher/FoodsJS/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-434b63?style=flat-square&amp;labelColor=1e2433" alt="License MIT"></a>
  <a href="https://github.com/maxliebscher/FoodsJS/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/maxliebscher/FoodsJS/ci.yml?style=flat-square&amp;labelColor=1e2433&amp;branch=main&amp;label=build" alt="Build status"></a>
  <a href="https://threejs.org"><img src="https://img.shields.io/badge/three.js-r185%E2%80%93r188-434b63?style=flat-square&amp;labelColor=1e2433&amp;logo=threedotjs" alt="three.js r185 to r188"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/"><img src="https://img.shields.io/badge/WebGL%202%20%2B%20WebGPU-434b63?style=flat-square&amp;labelColor=1e2433" alt="WebGL 2 and WebGPU"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/"><img src="https://img.shields.io/badge/live-demo-434b63?style=flat-square&amp;labelColor=1e2433" alt="Live demo"></a>
  <a href="https://github.com/sponsors/maxliebscher"><img src="https://img.shields.io/badge/%E2%99%A5-sponsor-d9ae74?style=flat-square&amp;labelColor=1e2433" alt="Sponsor"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/open-lab.svg" width="328" alt="Open the live lab"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/FoodsJS-Launch.mp4"><picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/launch.jpg">
    <img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/launch.webp" width="100%" alt="Play the trailer with sound. A burger, sushi, a roast turkey and a Black Forest cake land on their tables. A royal feast goes mouldy, then time runs back to the first fire.">
  </picture></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/FoodsJS-Launch.mp4"><strong>Launch trailer · 38 seconds · Sound on</strong></a> ·
  <a href="https://github.com/maxliebscher/FoodsJS/blob/main/promo/FoodsJS-Launch.mp4">MP4</a><br>
  <a href="#the-long-table">Gallery</a> ·
  <a href="#cook-it-leave-it">Cooking and spoiling</a> ·
  <a href="#quick-start">Quick&nbsp;start</a> ·
  <a href="https://github.com/maxliebscher/FoodsJS/blob/main/docs/api.md">API</a> ·
  <a href="https://github.com/maxliebscher/FoodsJS/blob/main/LICENSE">MIT</a>
</p>

**[Let a royal feast stand](https://maxliebscher.github.io/FoodsJS/?table=court&mode=wait&days=20&climate=summer).** The suckling pig turns first. The gingerbread will still be fine when everything around it has grown fur. Drag the slider back and the table is fresh again.

**[Bake a Roman loaf](https://maxliebscher.github.io/FoodsJS/?table=rome&dish=panis&mode=cook&method=bake&temp=215&minutes=5).** Pull the time slider and watch the dough take colour. Keep pulling if you want charcoal.

FoodsJS puts **335 dishes on 54 tables**, from an Ice Age camp to dinner in orbit. Every loaf, fish and grain of rice is generated in code, so there are no models or image files to load. Your application owns the renderer, the camera and the clock.

## The long table

Every picture opens a live scene. Drag to turn the table and click a dish to walk up to it.

### First, fire

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=iceage&dish=firehaunch"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/iceage.webp" width="49%" alt="A haunch roasted over the fire, sliced on a stone slab"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=egypt"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/egypt.webp" width="49%" alt="Watermelon, roast duck, cone bread and beer jars on a reed mat by the Nile"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=celts"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/celts.webp" width="32%" alt="Bean pot, salt ham and honeycomb at a Celtic hearth"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=rome"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/rome.webp" width="32%" alt="Bread, eggs, oysters and sausages on a Roman table"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=hangzhou&dish=baozi"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/hangzhou.webp" width="32%" alt="Steamed buns in a bamboo basket on red lacquer"></a>
</p>

Start at the [camp in 32,000 BC](https://maxliebscher.github.io/FoodsJS/?table=iceage), then compare the [feast on the Nile](https://maxliebscher.github.io/FoodsJS/?table=egypt) with a [symposium in Athens](https://maxliebscher.github.io/FoodsJS/?table=athens). [Babylon](https://maxliebscher.github.io/FoodsJS/?table=babylon) drinks its beer through straws.

### Courts and cities

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=court"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/court.webp" width="49%" alt="Suckling pig, raised pie and pike at a royal feast in 1450"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=mughal&dish=biryani"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/mughal.webp" width="49%" alt="Biryani in a copper pot on a flowered Mughal cloth"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=tenochtitlan"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/tenochtitlan.webp" width="32%" alt="Tamales, guacamole, maize and cacao in Tenochtitlan"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=edo"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/edo.webp" width="32%" alt="Sushi, soba, tempura and dango in Edo"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=russia"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/russia.webp" width="32%" alt="Kulebyaka, borscht and blini beside a samovar"></a>
</p>

Sit down in [Edo](https://maxliebscher.github.io/FoodsJS/?table=edo) and pick up the [nigiri board](https://maxliebscher.github.io/FoodsJS/?table=edo&dish=nigiri). Potatoes stay off medieval tables, and tomatoes reach Naples later than Mexico. The tests compare every dish with the year and region of its table.

### Hunger and plenty

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=swede"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/swede.webp" width="49%" alt="Turnip stew, dark war bread and a turnip cutlet in 1917"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=diner&dish=applepie"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/diner.webp" width="49%" alt="Apple pie, ribs and milkshakes in a 1955 diner"></a>
</p>

The [year without a summer](https://maxliebscher.github.io/FoodsJS/?table=hunger), the [turnip winter](https://maxliebscher.github.io/FoodsJS/?table=swede) and the [rubble years](https://maxliebscher.github.io/FoodsJS/?table=rubble) have their own tables. So does the [party buffet of 1958](https://maxliebscher.github.io/FoodsJS/?table=miracle), with a cheese hedgehog.

### Home cooking, everywhere

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=ethiopia"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/ethiopia.webp" width="32%" alt="Injera with stews, honey wine and a coffee pot in Ethiopia"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=marrakesh"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/marrakesh.webp" width="32%" alt="Tagine, couscous and mint tea in Marrakesh"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=polynesia"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/polynesia.webp" width="32%" alt="Fish in leaves, breadfruit and coconuts in Polynesia"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=pfalz"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/pfalz.webp" width="32%" alt="Saumagen, onion tart and Dampfnudeln in the Palatinate"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=nightmarket"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/nightmarket.webp" width="32%" alt="Satay, banh mi, pho and tropical fruit at a night market"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=sweets&dish=blackforest"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/blackforest.webp" width="32%" alt="A Black Forest cake with one slice lifted out"></a>
</p>

One [ocean liner in 1912](https://maxliebscher.github.io/FoodsJS/?table=linerdinner) feeds everybody on the same day: oysters and squab in [first class](https://maxliebscher.github.io/FoodsJS/?table=linerdessert), a [cold buffet](https://maxliebscher.github.io/FoodsJS/?table=linerbuffet) at noon, curry and plum pudding in [second](https://maxliebscher.github.io/FoodsJS/?table=linersecond), roast beef and [stewed figs](https://maxliebscher.github.io/FoodsJS/?table=linertea) in [third](https://maxliebscher.github.io/FoodsJS/?table=linerthird), pea soup in the [crew mess](https://maxliebscher.github.io/FoodsJS/?table=linercrew) and scones in the [café](https://maxliebscher.github.io/FoodsJS/?table=linercafe). These plates can be [eaten half](https://maxliebscher.github.io/FoodsJS/?table=linerdinner&dish=lambmint&left=.5) or [cleared](https://maxliebscher.github.io/FoodsJS/?table=linerdinner&dish=lambmint&left=0).

More places to sit: [Cuzco](https://maxliebscher.github.io/FoodsJS/?table=cuzco), a [ship of the line](https://maxliebscher.github.io/FoodsJS/?table=ship), [Topkapı](https://maxliebscher.github.io/FoodsJS/?table=topkapi), [Korea](https://maxliebscher.github.io/FoodsJS/?table=korea), [Saxony](https://maxliebscher.github.io/FoodsJS/?table=saxony), the [Arctic](https://maxliebscher.github.io/FoodsJS/?table=arctic), [Rio](https://maxliebscher.github.io/FoodsJS/?table=rio), the [pampas](https://maxliebscher.github.io/FoodsJS/?table=pampas), [Kerala](https://maxliebscher.github.io/FoodsJS/?table=kerala), [Beirut](https://maxliebscher.github.io/FoodsJS/?table=beirut), [West Africa](https://maxliebscher.github.io/FoodsJS/?table=westafrica), [street food today](https://maxliebscher.github.io/FoodsJS/?table=street) and the [space station](https://maxliebscher.github.io/FoodsJS/?table=orbit).

### At the bakery

47 breads, rolls and lye breads, each on its own and without a plate. Pick up a [pretzel](https://maxliebscher.github.io/FoodsJS/?table=bakery&dish=pretzel), cut open a [sourdough loaf](https://maxliebscher.github.io/FoodsJS/?table=loaves&dish=sourdough&left=.6) or burn a [Kaiser roll](https://maxliebscher.github.io/FoodsJS/?table=bakery&dish=kaiserroll&mode=cook&minutes=120).

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=bakery"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/bakery.webp" width="49%" alt="A pretzel, lye baguette, Kaiser roll and other rolls on a light wooden table"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=loaves"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/loaves.webp" width="49%" alt="Rye, sourdough, tin and seeded loaves, pumpernickel and crispbread"></a>
</p>
<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=boulangerie"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/boulangerie.webp" width="49%" alt="Baguette, épi, fougasse, focaccia, grissini, brioche and panettone on marble"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=breads"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/breads.webp" width="49%" alt="Plaited loaf, challah, simit, barbari, lavash, bagel and shokupan on patterned tiles"></a>
</p>

### In the larder

A farmhouse loaf, braided onions, herbs, a sheaf of wheat, loose grain and hazelnuts, in and out of their husks. They need no plate, and two of them hang from a nail. [How to hang them](https://github.com/maxliebscher/FoodsJS/blob/main/docs/api.md#stores-that-lie-stand-or-hang).

<p align="center"><a href="https://maxliebscher.github.io/FoodsJS/?table=larder"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/larder.webp" width="98%" alt="A larder table with a cut loaf, onion braids, herbs, wheat and hazelnuts"></a></p>

## Cook it, leave it

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=rome&dish=panis&mode=cook&method=bake&temp=215&minutes=0"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/bread-0.webp" width="32%" alt="Raw dough, scored into eight wedges"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=rome&dish=panis&mode=cook&method=bake&temp=215&minutes=55"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/bread-1.webp" width="32%" alt="The same loaf baked brown"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=rome&dish=panis&mode=cook&method=bake&temp=300&minutes=130"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/bread-2.webp" width="32%" alt="The same loaf burnt black"></a>
</p>

`cook()` turns method, temperature and minutes into core temperature, doneness and crust. Dough rises, boiled food never browns, and thick pieces take longer than thin ones.

<p align="center">
  <a href="https://maxliebscher.github.io/FoodsJS/?table=court&dish=applebowl"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/fruit-0.webp" width="32%" alt="A bowl of fresh apples and pears"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=court&dish=applebowl&mode=wait&climate=summer&days=4"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/fruit-1.webp" width="32%" alt="The fruit after four summer days"></a>
  <a href="https://maxliebscher.github.io/FoodsJS/?table=court&dish=applebowl&mode=wait&climate=summer&days=20"><img src="https://raw.githubusercontent.com/maxliebscher/FoodsJS/main/docs/media/fruit-2.webp" width="32%" alt="The fruit after twenty days, covered in mould"></a>
</p>

`age()` turns days, temperature and humidity into wilting, rot and mould. Berries go before apples. Rusk and honey outlast everybody. Time is absolute, so you can scrub backwards.

**This is a model of appearance.** Do not use it to decide whether real food is cooked or safe to eat.

## Quick start

Install the release next to Three.js:

```sh
npm install three@0.185.1 https://github.com/maxliebscher/FoodsJS/releases/download/v0.3.0/foodsjs-0.3.0.tgz
```

Three.js r185 to r187 is supported. The library ships as ES modules with TypeScript declarations.

In your own scene:

```js
import { createPantry, buildFood, planFood } from 'foodsjs'

const pantry = createPantry()                       // one per renderer, shared by all dishes
pantry.setSun(sun.position, sun.color)              // light passing through jelly, fat and leaves

const cake = buildFood(planFood('gugelhupf', { seed: 7, left: .6 }), { pantry })
scene.add(cake.group)                               // metres, resting on y = 0

cake.cook({ method: 'bake', temp: 180, minutes: 50 })
cake.age({ days: 9, temp: 20, humidity: .9, covered: true })
renderer.render(scene, camera)                      // your loop, or a single frame
```

That is for `WebGPURenderer`, on WebGPU or WebGL 2. With the plain `THREE.WebGLRenderer`, import the same names from `foodsjs/webgl`. [What differs](https://github.com/maxliebscher/FoodsJS/blob/main/docs/api.md#webglrenderer).

For a full dining room, build each dish once and place copies in three levels of detail:

```js
const near = cake.instantiate(closeSeats)                    // [{ id, matrix }]
const far = cake.instantiate(otherSeats, { lod: 'far' })     // less than a tenth of the triangles
scene.add(near.group, far.group)
```

Your application owns the renderer, camera and clock. FoodsJS starts no loop. The smallest complete page is [examples/minimal.js](https://github.com/maxliebscher/FoodsJS/blob/main/examples/minimal.js), the full interface is in [docs/api.md](https://github.com/maxliebscher/FoodsJS/blob/main/docs/api.md).

## Cost

All food shares one material, and a dish is **one draw call**, or two if it contains glass. Cooking and spoiling write a few numbers into a small texture. No geometry is rebuilt.

Measured on 22 December 2026 in Chromium, 1500 × 950 at DPR 1, on an NVIDIA GeForce RTX 3080 Laptop GPU. The set around the table is included, the shadow map is only redrawn when something changes:

| Table | Draws | Triangles | Frame, WebGL 2 (median / p95) | Frame, WebGPU (median / p95) |
|---|---:|---:|---:|---:|
| Palatinate | 17 | 238,000 | 2.8 / 3.0 ms | 2.8 / 2.9 ms |
| Court | 16 | 298,000 | 2.8 / 3.0 ms | 2.8 / 3.0 ms |
| Edo | 11 | 325,000 | 2.8 / 3.5 ms | 2.8 / 3.0 ms |
| Mughal court | 12 | 257,000 | 2.8 / 4.6 ms | 2.8 / 3.2 ms |

2.8 ms is the refresh interval of that display, so the real cost is at or below it. Integrated graphics and phones have not been measured. Building a complete table with its set took 1 to 1.4 seconds.

The showcase draws only when something changes, at most 30 times a second, and stops completely when idle.

## The lab

To run it yourself, clone the repository, then `npm install` and `npm run dev`.

**Prepare** and **Let it stand** open the time slider and **Space** plays it. The region menu narrows the timeline. Arrow keys change the table, **Esc** returns to the whole table and **H** hides the controls. The address always holds the current view. The interface speaks English and German. Add `&gpu` for native WebGPU, `&gl` for the plain `WebGLRenderer`, or `&lod=far` for the lightest meshes.

The trailer is filmed in the same lab. `node tools/trailer.mjs` renders it again, including the soundtrack, which is synthesized in [tools/score.mjs](https://github.com/maxliebscher/FoodsJS/blob/main/tools/score.mjs).

## Licence

[MIT](https://github.com/maxliebscher/FoodsJS/blob/main/LICENSE)
