# API

Units are metres, days, minutes and degrees Celsius. Invalid input throws.

## `createPantry({ capacity = 1024, renderer })`

Pass `renderer` if it is a plain `THREE.WebGLRenderer`, see [WebGLRenderer](#webglrenderer). Material, noise volumes and part states shared by all dishes. `capacity` is the number of parts in the scene. The included tables need 12 to 96.

`capacity` must be an integer from 1 to 16,384. Each part uses 16 Float32 values in the shared state store.

| Member | |
|---|---|
| `setSun(direction, color, strength)` | Sets the key light for translucency without creating a light. Direction must be finite, numeric colors are 24-bit integers, and `strength` must fit finite non-negative Float32. |
| `used`, `capacity` | Parts in use and available |
| `dispose()` | Call after all dishes are disposed |

## `planFood(kind, { seed, left, state })`

A plain JSON object, safe to store or send. `seed` is an unsigned 32-bit integer. `left` is the share still on the plate, .1 to 1, for dishes that can be cut. Where `describeFood(kind).clears` is true it goes down to 0: an empty plate with traces and the used knife and fork, a glass with the last sip. `kinds` lists all dishes, `describeFood(kind)` returns names, course, earliest year and size, `fitsYear(kind, year, region)` checks for anachronisms. `year` must be finite. Without a region, `fitsYear` uses the home of the dish. `regions` lists the seven regions, `arrivals` the first year of travelling ingredients in each.

## `buildFood(plan, { pantry, lod = 'near', shadows = true })`

| Member | |
|---|---|
| `group` | Add this to the scene |
| `footprint` | `{ minX, maxX, minZ, maxZ, height }` in metres, plate included, in the frame of the dish. It depends on `left`, because a used spoon sticks out over the rim |
| `parts` | Names such as `soup`, `herbs`, `sausage`. They differ from dish to dish |
| `cook({ method, temp, minutes }, part?)` | Absolute, from raw. Returns the least finished part with `core` in °C |
| `age({ days, temp, humidity, covered }, part?)` | Absolute, from serving |
| `setState({ cook, brown, mould, wilt, rot, wet, dust }, part?)` | Direct control. All 0 to 1, `brown` 0 to 3 |
| `getState(part?)` | Copy of the current state |
| `slots`, `triangles` | Cost of this dish, at the level it shows |
| `lod`, `setLod(level)` | The level `group` shows: `near`, `mid` or `far` |
| `instantiate([{ id, matrix }], { lod })` | Copies of this dish for a banquet, one draw call per 256, or a single one with `WebGLRenderer`. They share its state, so `cook` and `age` change every copy. Without `lod` they take the level of the dish |
| `dispose()` | Frees geometry and slots |

Ageing takes finite, non-negative `days` and finite `temp`. It clamps `humidity` to 0–1 and rejects `NaN`. Cooking takes finite, non-negative `minutes`, finite `start`, and a finite positive `thickness` when supplied. It caps `temp` at the selected method's surface limit.

`instantiate` returns `{ group, ids, lod, idAt(mesh, index), setMatrix(id, matrix), dispose() }`. `idAt(hit.object, hit.instanceId)` names the copy a raycast hit. Dispose batches before the dish they came from.

```js
const roast = buildFood(planFood('lambmint'), { pantry })
const hall = roast.instantiate(seats.map((s, i) => ({ id: `seat-${i}`, matrix: s.matrix })))
scene.add(hall.group)                               // roast.group itself need not be shown
```

## Levels of detail

Every dish has three levels. `near` is the full mesh and the default. `mid` and `far` are cut from it, so they keep its outline, colours, shade and grain. Where a pilaf has more grains than a level has room for, the buried ones go first and the rest grow a little.

| | near | mid | far |
|---|---:|---:|---:|
| Red wine | 7,264 | 2,324 | 652 |
| Coffee in Blue Onion china | 10,476 | 3,352 | 941 |
| Lamb with mint sauce | 35,444 | 11,341 | 3,188 |
| Oysters | 28,576 | 9,144 | 2,570 |
| Croissants | 16,356 | 5,232 | 1,472 |
| Black Forest gateau | 35,721 | 11,429 | 3,214 |
| Jewelled pilaf | 63,560 | 20,338 | 5,719 |
| Salmon mayonnaise | 154,420 | 49,413 | 13,896 |
| Median of all 335 dishes | 30,504 | 9,760 | 2,745 |
| Sum of all 335 dishes | 11,401,676 | 3,648,207 | 1,025,813 |

Triangles, measured with the default seed. No dish exceeds 32.1 % at `mid` or 9.1 % at `far`. The box around a dish moves by less than 1 mm at `mid` and 5 mm at `far`.

A plate of 27 cm can change from `near` to `mid` when it is about 250 pixels wide and to `far` at about 90. With a 50° camera on a screen of 1080 pixels that is 1.3 and 3.5 metres.

All levels of a dish share its slots and its state. Build it once and ask for batches in the levels you need. The application decides which copy is drawn from which level, for example with one `THREE.LOD` per table:

```js
const lamb = buildFood(planFood('lambmint'), { pantry })
for (const table of tables) {
  const place = new THREE.LOD()
  place.position.copy(table.position)
  const rows = table.seats.map(s => ({ id: s.id, matrix: s.matrix }))   // relative to the table
  place.addLevel(lamb.instantiate(rows, { lod: 'near' }).group, 0)
  place.addLevel(lamb.instantiate(rows, { lod: 'mid' }).group, 1.5)
  place.addLevel(lamb.instantiate(rows, { lod: 'far' }).group, 4)
  scene.add(place)
}
lamb.age({ days: 2 })                               // every copy, every level
```

A level is worked out the first time it is asked for and kept until the dish is disposed. That takes about as long as building the dish, so ask for all of them while loading.

## WebGLRenderer

`foodsjs` draws with `WebGPURenderer`, on WebGPU or on its WebGL 2 backend. For the plain `THREE.WebGLRenderer` import the same names from `foodsjs/webgl`:

```js
import * as THREE from 'three'
import { createPantry, buildFood, planFood } from 'foodsjs/webgl'

const renderer = new THREE.WebGLRenderer({ antialias: true, outputBufferType: THREE.HalfFloatType })
const pantry = createPantry()
const dish = buildFood(planFood('lambmint', { left: .5 }), { pantry, lod: 'mid' })
```

This entry loads neither `three/webgpu` nor `three/tsl`. If an application picks its renderer at run time and loads both anyway, `createPantry({ renderer })` and `createSteam(sources, { renderer })` from `foodsjs` choose by the renderer. If you use an import map, both entries need `three`; `foodsjs` also needs `three/webgpu` and `three/tsl`. Pantry and steam belong to one kind of renderer, dishes work with either.

Cooking, browning, mould, wilting, eaten plates, glass, steam, instances and levels look the same in both. Fog, clipping planes and logarithmic depth work as in any `MeshStandardMaterial`. What differs:

- **Glass.** `WebGLRenderer` tone maps before it blends, so clear glass looks a little greyer. `outputBufferType: THREE.HalfFloatType`, or a composer with an `OutputPass`, blends in linear light and removes the difference.
- **Edges.** For the same reason bright edges are smoothed slightly differently. Shadow filtering is that of the renderer.
- **Shadows in your own depth pass.** Meshes carry `customDepthMaterial` and `customDistanceMaterial` so that shadows change shape with the food. A pass that sets `scene.overrideMaterial` sees the plain mesh.
- **Batches.** Any number of copies share one draw call. With `WebGPURenderer` it is 256.

## After a change of state

Render a frame. If your shadow map is static, set `needsUpdate`, because food rises and shrivels.

Methods: `boil`, `steam`, `bake`, `roast`, `fry`, `grill`, `smoke`.

## One course at one place

A dish is a group of its own and needs neither table nor cloth. Its origin is the middle of the plate, y = 0 rests on whatever it stands on, and the guest sits towards +Z.

```js
const place = (kind, seat, left) => {
  const dish = buildFood(planFood(kind, { seed: 7, left }), { pantry })
  dish.group.position.set(seat.x, tableHeight, seat.z)
  dish.group.rotation.y = seat.turn
  scene.add(dish.group)
  return dish
}
let plate = place('lambmint', seat, 1)     // just served
plate.dispose(); plate.group.removeFromParent()
plate = place('lambmint', seat, .5)        // half eaten, knife and fork on the rim
```

`left` is part of the geometry, so a new state is a new dish. Build the three states of a course once and show one of them if many guests eat at the same time. `kinds.filter(kind => describeFood(kind).clears)` lists everything that can be emptied, and `place`, `from` and `course` in the same record narrow it down.

## `createSteam([{ position, size }], { strength = .16 })`

One draw for all sources. Sizes must be non-negative. Positions must fit in finite Float32 coordinates after the offsets are applied. Numeric colors are 24-bit integers and strength is a finite non-negative Float32 value. Add `mesh` to the scene and set finite Float32 `time` in seconds yourself.

## Stores that lie, stand or hang

`farmloaf`, `onionbraid`, `herbbunch`, `wheatsheaf`, `wheatears`, `wheatgrain`, `hazelnutpile` and `cobnuts` come without a plate or board. `onionrope` and `driedherbs` hang: their loop is `describeFood(kind).hangs` metres above the origin, so to hang one from a nail set `group.position.y` to the height of the nail minus `hangs`. `farmloaf` is cut open with `left` below 1.

## Without Three.js

`foodsjs/kitchen` exports `cook`, `age`, `serve`, `pace` and `stuffs` as pure functions. They describe appearance and are not food-safety advice. `foodsjs/plan` contains the catalogue and validation.

## Tables

`tables` holds the 54 menus: `id`, `year`, `region`, names in `de` and `en`, and `items` as `[kind, x, z, turn, left, y]` in metres and radians. `y` lifts food that hangs. Rooms and table tops belong to the showcase, not to the package.

TypeScript declarations are included.

## Development

`npm run lay` arranges the tables from `tools/menus.mjs` and writes `src/world/tables.js`.

`npm test` checks the model, catalogue, geometry and table layout. With `npm run dev -- --port 4310` running, `npm run shots -- name:"table=rome&clean"` writes a picture to `test-results/`, and `node tools/check.mjs [gpu|gl]` looks for leaks, idle redraws and frame time. `node tools/mouse.mjs` works every control. `npm run test:package` installs the packed library into empty projects.

In the lab, `&gpu` draws with native WebGPU, `&gl` with the plain `WebGLRenderer`, and `&lod=mid` or `&lod=far` shows a lighter level.

The film look (depth of field, bloom, grain) is available with `&film`, except with `&gl`, and `&intro=4` plays the opening in slow motion. `tools/film.js` holds the camera moves of the launch trailer, `tools/story.mjs` its cut. `node tools/trailer.mjs sheet` writes contact sheets, `node tools/trailer.mjs` renders the film and its soundtrack, `node tools/media.mjs` takes the README pictures. All three need `ffmpeg`.
