# API

Units are metres, days, minutes and degrees Celsius. Invalid input throws.

## `createPantry({ capacity = 1024 })`

Material, noise volumes and part states shared by all dishes. `capacity` is the number of parts in the scene. The included tables need 13 to 91.

| Member | |
|---|---|
| `setSun(direction, color, strength)` | Key light for translucency. Does not create a light |
| `used`, `capacity` | Parts in use and available |
| `dispose()` | Call after all dishes are disposed |

## `planFood(kind, { seed, left, state })`

A plain JSON object, safe to store or send. `left` is the share still on the plate, .1 to 1, for dishes that can be cut. `kinds` lists all dishes, `describeFood(kind)` returns names, course, earliest year and size, `fitsYear(kind, year, region)` checks for anachronisms. Without a region it uses the home of the dish. `regions` lists the seven regions, `arrivals` the first year of travelling ingredients in each.

## `buildFood(plan, { pantry, detail = 'near', shadows = true })`

| Member | |
|---|---|
| `group` | Add this to the scene |
| `parts` | Names such as `soup`, `herbs`, `sausage`. They differ from dish to dish |
| `cook({ method, temp, minutes }, part?)` | Absolute, from raw. Returns the least finished part with `core` in °C |
| `age({ days, temp, humidity, covered }, part?)` | Absolute, from serving |
| `setState({ cook, brown, mould, wilt, rot, wet, dust }, part?)` | Direct control. All 0 to 1, `brown` 0 to 3 |
| `getState(part?)` | Copy of the current state |
| `slots`, `triangles` | Cost of this dish |
| `dispose()` | Frees geometry and slots |

After a change of state, render a frame. If your shadow map is static, set `needsUpdate`, because food rises and shrivels.

Methods: `boil`, `steam`, `bake`, `roast`, `fry`, `grill`, `smoke`.

## `createSteam([{ position, size }])`

One draw for all sources. Add `mesh` to the scene and set `time` in seconds yourself.

## Stores that lie, stand or hang

`farmloaf`, `onionbraid`, `herbbunch`, `wheatsheaf`, `wheatears`, `wheatgrain`, `hazelnutpile` and `cobnuts` come without a plate or board. `onionrope` and `driedherbs` hang: their loop is `describeFood(kind).hangs` metres above the origin, so to hang one from a nail set `group.position.y` to the height of the nail minus `hangs`. `farmloaf` is cut open with `left` below 1.

## Without Three.js

`foodsjs/kitchen` exports `cook`, `age`, `serve`, `pace` and `stuffs` as pure functions. They describe appearance and are not food-safety advice. `foodsjs/plan` contains the catalogue and validation.

## Tables

`tables` holds the 42 menus: `id`, `year`, `region`, names in `de` and `en`, and `items` as `[kind, x, z, turn, left, y]` in metres and radians. `y` lifts food that hangs. Rooms and table tops belong to the showcase, not to the package.

TypeScript declarations are included.

## Development

`npm run lay` arranges the tables from `tools/menus.mjs` and writes `src/world/tables.js`.

`npm test` checks the model, catalogue, geometry and table layout. With `npm run dev -- --port 4310` running, `npm run shots -- name:"table=rome&clean"` writes a picture to `test-results/`, and `node tools/check.mjs [gpu]` looks for leaks, idle redraws and frame time. `node tools/mouse.mjs` works every control. `npm run test:package` installs the packed library into empty projects.

The film look (depth of field, bloom, grain) is available in the lab with `&film`, and `&intro=4` plays the opening in slow motion. `tools/film.js` holds the camera moves of the launch trailer, `tools/story.mjs` its cut. `node tools/trailer.mjs sheet` writes contact sheets, `node tools/trailer.mjs` renders the film and its soundtrack, `node tools/media.mjs` takes the README pictures. All three need `ffmpeg`.
