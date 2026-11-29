// Bundles every `<mod>/src/main.js` into `<mod>/mainUnstable.js`.
//
// MCraft loads a mod's script as one blob module, so a mod made of many files has to be
// bundled before it is published.
//
//   node tools/build.mjs            build all mods
//   node tools/build.mjs --watch    rebuild on change
//   node tools/build.mjs --check    build in memory and fail if a committed mainUnstable.js is stale
import { build, context } from 'esbuild'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = new Set(process.argv.slice(2))

const mods = readdirSync(root, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(join(root, entry.name, 'src', 'main.js')))
  .map(entry => entry.name)

if (mods.length === 0) {
  console.error('No mods found: expected <mod>/src/main.js')
  process.exit(1)
}

const options = (mod, extra = {}) => ({
  entryPoints: [join(root, mod, 'src', 'main.js')],
  outfile: join(root, mod, 'mainUnstable.js'),
  bundle: true,
  format: 'esm', // the loader does `import(blobUrl)` and reads `default` and `deactivate`
  platform: 'browser',
  target: 'es2022',
  minify: false, // keep the published file readable and diffable
  legalComments: 'none',
  banner: { js: `// GENERATED FILE: do not edit. Built from ${mod}/src by \`npm run build\`.` },
  logLevel: 'info',
  ...extra,
})

let stale = false
for (const mod of mods) {
  if (args.has('--watch')) {
    const ctx = await context(options(mod))
    await ctx.watch()
    console.log(`Watching ${mod}/src`)
  } else if (args.has('--check')) {
    const result = await build(options(mod, { write: false, logLevel: 'warning' }))
    const built = result.outputFiles[0].text
    const outfile = join(root, mod, 'mainUnstable.js')
    const committed = existsSync(outfile) ? readFileSync(outfile, 'utf8') : ''
    if (built !== committed) {
      console.error(`${mod}/mainUnstable.js is out of date. Run \`npm run build\` and commit the result.`)
      stale = true
    } else {
      console.log(`${mod}/mainUnstable.js is up to date`)
    }
  } else {
    await build(options(mod))
  }
}
if (stale) process.exit(1)
