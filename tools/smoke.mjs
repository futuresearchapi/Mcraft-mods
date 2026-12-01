// Loads every built mainUnstable.js against a fake bot and runs a few client commands.
// Catches what esbuild can't: undefined identifiers (a forgotten import), a missing
// `default`/`deactivate` export, or a throw while activating or running commands.
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const mods = readdirSync(root, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(join(root, entry.name, 'src', 'main.js')))
  .map(entry => entry.name)

const store = new Map()
globalThis.window = globalThis
globalThis.localStorage = {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key),
}
globalThis.fetch = async () => { throw new Error('no network in smoke test') }
globalThis.customEvents = { on () {}, removeListener () {} }

const emitted = []
const sent = []
globalThis.bot = {
  version: '1.21.4',
  username: 'tester',
  uuid: '00000000-0000-0000-0000-000000000001',
  chat: message => sent.push(message),
  _client: { emit: (event, payload) => emitted.push([event, payload]), on () {}, removeListener () {}, write () {} },
  on () {}, removeListener () {}, once () {},
  game: { gameMode: 'creative' },
  players: {},
}

const defaultCommands = ['.help', '.help cloop', '.prefix !', '!prefix .', '.say hello', '.cloop list', '.selfcare op true', '.customchat enabled true',
  '.attest status', '.music status', '.core status', '.sit', '.sit stop', '.rtp', '.uuid', '.uuid tester',
  '.validate hbot say hi', '.attest verify', '.attest keys', '.attest verify tester',
  '.nonexistent', 'hello &cworld https://example.com']

// Each mod has its own prefix (SkiBot keeps its `c.` console prefix).
const commandSets = {
  // UI-only mod: it has no chat commands, so there is nothing for the fake bot to answer.
  'futuresearchapi.directconnect': [],
  'optmstc.kaboomserverlist': ['.ksl', '.ksl status', '.ksl list 3', '.ksl search kaboom', '.ksl join 0', '.ksl join 91.99.119.210', '.ksl join norat.pw:25565',
    '.ksl refresh', '.ksl ui', '.ksl help', '.nonexistent'],
  'meteordevelopment.meteorclient': ['.help', '.modules', '.modules movement', '.modules search aura',
    '.toggle sprint', '.toggle sprint', '.settings kill-aura', '.settings kill-aura range',
    '.set sprint keep-sprint true', '.set sprint nope 1', '.reset sprint', '.reset sprint keep-sprint',
    '.enable flight', '.disable flight', '.gui', '.toggle nope', '.meteor', '.h', '.t nope'],
  'parker2991.skidbot': ['c.help', 'c.help cloop', 'c.prefix c.', 'c.echo hello', 'c.cloop add 5000 say hi', 'c.cloop list',
    'c.cloop remove 0', 'c.cloop clear', 'c.selfcare op false', 'c.selfcare gamemode true', 'c.selfcare nope',
    'c.core', 'c.core say hi', 'c.rc', 'c.validate chomens say hi', 'c.validate nitoribot', 'c.suggestions status',
    'c.attest status', 'c.attest enable', 'c.attest disable', 'c.attest verify', 'c.attest keys', 'c.attest verify tester',
    'c.nonexistent', 'c.prefix c.'],
}

let failed = false
for (const mod of mods) {
  const file = join(root, mod, 'mainUnstable.js')
  try {
    const module = await import(pathToFileURL(file).href)
    for (const name of ['default', 'deactivate']) {
      if (typeof module[name] !== 'function') throw new Error(`missing export "${name}"`)
    }
    module.default({ name: mod, version: '0.0.0' }, { settings: {} })
    const commands = commandSets[mod] ?? defaultCommands
    for (const command of commands) {
      globalThis.bot.chat(command)
      await new Promise(resolve => setTimeout(resolve, 10))
    }
    // A mod with no commands (a UI-only one) legitimately prints nothing here.
    if (commands.length && emitted.length === 0) throw new Error('commands produced no local chat output')
    module.deactivate()
    console.log(`ok  ${mod} (${emitted.length} messages)`)
  } catch (error) {
    failed = true
    console.error(`FAIL ${mod}:`, error)
  }
}
process.exit(failed ? 1 : 0)
