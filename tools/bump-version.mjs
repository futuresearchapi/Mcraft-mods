// Bumps the patch version of every package in mcraft-repo.json.
//
//   node tools/bump-version.mjs            bump and write the manifest
//   node tools/bump-version.mjs --dry-run  print the new versions only
//
// CI runs this on every push to main that changes mod sources, so the version
// MCraft sees always moves forward without a manual edit.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const manifestPath = join(root, 'mcraft-repo.json')

const bump = (version) => {
  const [core, ...prerelease] = String(version).split('-')
  const parts = core.split('.').map(part => Number.parseInt(part, 10))
  if (parts.some(part => !Number.isFinite(part))) throw new Error(`Not a version: ${version}`)
  while (parts.length < 3) parts.push(0)
  parts[2] += 1
  return [parts.join('.'), ...prerelease].join('-')
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const packages = manifest.packages ?? []
if (!packages.length) {
  console.log('mcraft-repo.json has no packages, nothing to bump')
  process.exit(0)
}

const bumps = []
for (const pkg of packages) {
  if (!pkg.version) continue
  const previous = pkg.version
  pkg.version = bump(previous)
  bumps.push(`${pkg.name} ${previous} -> ${pkg.version}`)
}

if (process.argv.includes('--dry-run')) {
  console.log(bumps.join('\n'))
  process.exit(0)
}

writeFileSync(manifestPath, `${JSON.stringify(manifest, undefined, 4)}\n`)
console.log(bumps.join('\n'))
