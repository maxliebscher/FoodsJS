// Pack, install into empty projects and import every public entry, with the
// oldest and the newest supported Three.js at the same time.
import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const run = promisify(exec), root = fileURLToPath(new URL('../', import.meta.url))
const { name, version, exports, peerDependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const oldest = peerDependencies.three.match(/>=([\d.]+)/)[1], home = mkdtempSync(join(tmpdir(), name + '-'))
try {
  await run(`npm pack --silent --pack-destination "${home}"`, { cwd: root })
  await Promise.all([oldest, peerDependencies.three].map(async three => {
    const cwd = mkdtempSync(join(home, 'host-'))
    writeFileSync(join(cwd, 'package.json'), '{"private":true,"type":"module"}')
    await run(`npm install --no-audit --no-fund "${join(home, `${name}-${version}.tgz`)}" "three@${three}"`, { cwd })
    for (const e of Object.values(exports)) for (const file of Object.values(e)) if (!existsSync(join(cwd, 'node_modules', name, file))) throw new Error(file + ' is not in the package')
    writeFileSync(join(cwd, 'check.js'), `import { REVISION } from 'three'
for (const entry of ${JSON.stringify(Object.keys(exports).map(key => name + key.slice(1)))}) if (!Object.keys(await import(entry)).length) throw new Error(entry + ' exports nothing')
const { buildFood, createPantry, kinds } = await import('${name}')
const pantry = createPantry(), dish = buildFood('stollen', { pantry })
if (!(dish.triangles > 100)) throw new Error('empty dish')
dish.dispose(); pantry.dispose()
console.log('${name} ${version}: ' + kinds.length + ' dishes with Three.js r' + REVISION)`)
    process.stdout.write((await run('node check.js', { cwd })).stdout)
  }))
} finally { rmSync(home, { recursive: true, force: true }) }
