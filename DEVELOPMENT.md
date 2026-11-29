# Developing mods

MCraft loads a mod's script as **one file** (`<mod>/mainUnstable.js`), so mods are written as many
files and bundled with [esbuild](https://esbuild.github.io/).

```
chipmunk.chipmunkmod/
  src/            <- edit these
    main.js       <- entry: `export default` + `deactivate`
    commands/     <- one file per client command
    ...
  mainUnstable.js <- GENERATED, never edit by hand
```

## Commands

```bash
npm install
npm run build   # src/ -> mainUnstable.js
npm run watch   # rebuild on save
npm test        # load the built bundle against a fake bot and run a few commands
npm run check   # fail if the committed mainUnstable.js is stale
```

## CI

`.github/workflows/build.yml` builds and smoke-tests every pull request. On a push to `main` that
touches `*/src/**` it rebuilds `mainUnstable.js` and commits it, so changing sources on github.com
is enough.

## Adding a mod

Create `<name>.<modname>/src/main.js`. The build picks up every folder that has a `src/main.js`.
Add the mod to `mcraft-repo.json` as usual.

## Rules for sources

- Plain ES modules with relative imports (`import { x } from './x.js'`). npm packages work too: they
  are inlined into the bundle.
- `src/main.js` must keep `export default function (mod, context)` and `export { ... as deactivate }`:
  the loader calls both.
- Modules may import each other in cycles, but don't use an imported value at the top level of a module.
