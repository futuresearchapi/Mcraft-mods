# ChipmunkMod for MCraft

MCraft mod repository that ports two Java Minecraft clients to
[MCraft](https://github.com/zardoy/minecraft-web-client), the Minecraft client that runs in the
browser:

* [ChipmunkMod](https://code.chipmunk.land/ChomeNS/chipmunkmod) — the Fabric client mod used on
  chipmunk.land / Kaboom servers;
* [SkiBot](https://code.chipmunk.land/Parker2991/SkiBot) — Parker2991's Java client bot for
  kaboom.pw, ported as **SkidBot**;
* [Kaboom Server List](https://code.chipmunk.land/opt/kaboom-server-list-mod) — OptimisticDev's
  Fabric mod that puts Kaboom's public server list in the multiplayer screen;
* [Meteor Client](https://github.com/MeteorDevelopment/meteor-client) — MeteorDevelopment's utility
  client, ported module for module: its 169 modules, their settings, its commands and module list.

Layout follows the [mcraft-client-mods](https://github.com/zardoy/mcraft-client-mods) template:
one folder per package, `mainUnstable.js` inside it, and an `mcraft-repo.json` manifest.

```
mcraft-repo.json
chipmunk.chipmunkmod/
  mainUnstable.js
parker2991.skidbot/
  mainUnstable.js
optmstc.kaboomserverlist/
  mainUnstable.js
meteordevelopment.meteorclient/
  mainUnstable.js
```

## Install

1. Open MCraft, go to the **Mods** page.
2. **Add repository** and enter `futuresearchapi/Mcraft-mods`.
3. Install and enable **ChipmunkMod**, **SkidBot**, **Kaboom Server List** and **Meteor Client**, or
   any combination.

Both mods activate on every server you join. Their settings (prefix, chat format, self care toggles,
attestation, bot keys) appear in the mod's settings panel and are stored with the other MCraft
options.

## Commands

All commands run locally in the browser; only the ones that need the server send anything.

| Command | Description |
| --- | --- |
| `.help [command]` | List client commands |
| `.prefix <newPrefix>` | Change the client command prefix |
| `.say <message>` | Send a chat message without custom chat or attestation |
| `.cloop add <interval ms> <command>` | Loop a server command |
| `.cloop remove <id>` / `.cloop clear` / `.cloop list` | Manage loops |
| `.autoprefix <prefix\|off>` | Keep a `/prefix` tag applied |
| `.autoskin <username\|off>` | Keep a `/skin` applied |
| `.selfcare op\|gamemode\|cspy <true\|false>` | Toggle self care modules |
| `.customchat enabled\|onlyUseWhenNecessary <true\|false>` | Configure custom chat |
| `.customchat format <json>` | Set the chat format (JSON text component) |
| `.rainbowname enabled <true\|false>` | Animate your name colours |
| `.rainbowname setName <name>` | Change the rainbow display name |
| `.validate <bot> <command>` | Send a hash-signed bot command |
| `.attest [status\|enable\|disable\|key <base64>\|reset]` | Chat attestation (see below) |
| `.attest verify [player]` | Signature verdicts: verified, unclaimed, unknown key, invalid, expired, replayed |
| `.attest keys [filter]` / `.attest reload` / `.attest manifest <url>` | The key manifest that turns a key into a name |
| `.eval <javascript>` | Evaluate JavaScript with `bot` in scope |
| `.item <item> [count]` | Replace your held item |
| `.sit [player\|stop]` | Sit on an invisible interaction entity (needs op) |
| `.rtp` | Teleport yourself to a random spot far away (needs op) |
| `.uuid [name]` | Known and offline-mode UUIDs for a player |
| `.music play <url>` / `.music stop` / `.music status` | Play an NBS song |
| `.core run <command>` | Run a command through the command-block core |
| `.core runTracked <command>` | Run it with track-output and print the block's `LastOutput` |
| `.core refill` / `.core move` | Refill the core area / move it to you |
| `.core runFillCommand <true\|false>` | Whether the core may send `/fill` |
| `.core on\|off\|status\|clear` | MCraft extras for this port (the core is on by default) |
| `.test` | Print `Hello, world!` |
| `.reloadconfig` | Re-apply the core area and custom chat settings |

`.sit` summons an invisible `minecraft:interaction` entity tagged `chipmunkmod_sit_<player>` and
makes the player ride it with `/ride`; `.sit stop` dismounts and kills the entity again. Both it and
`.rtp` (`/tp` to a random spot in a 10,000,000-block range at y=100, the reference bot's range) need
op on the server.

`.uuid [name]` prints the UUID the client knows for that player — your own from the session, anyone
else from the tab list — next to the UUID an offline-mode server would derive
(`UUID.nameUUIDFromBytes("OfflinePlayer:<name>")`, version 3). A browser mod has no player database,
so a player you have not seen is `known: unknown`; the offline UUID can always be computed, and the
command notes when an online-mode UUID differs from it. The MD5 that offline UUID needs lives in
`src/crypto/md5.js`, because WebCrypto has none.

Type `..anything` to send a message that literally starts with the prefix.

## SkidBot

The `parker2991.skidbot` package is a port of [SkiBot](https://code.chipmunk.land/Parker2991/SkiBot),
usable on its own: it needs neither ChipmunkMod nor anything outside MCraft. Its console commands
become chat commands behind SkiBot's own `c.` prefix (configurable), and its settings panel replaces
`config.yml`.

| Command | Description |
| --- | --- |
| `c.help [command]` | List the SkidBot commands |
| `c.prefix <newPrefix>` | Change the command prefix |
| `c.echo <message>` | Send a message, or a command when it starts with `/` |
| `c.cloop add <interval ms> <command>` / `remove <id>` / `clear` / `list` | Loop a command through the core |
| `c.core <command>` | Run a command through the command core (`c.core` alone prints its state) |
| `c.rc` | Refill the core area on your chunk |
| `c.reconnect` | Disconnect; MCraft reconnects with its own setting |
| `c.selfcare <module> [true\|false]` | Toggle a self care module (`c.selfcare <module>` toggles it) |
| `c.validate chomens\|nitoribot <command>` | Send a hash-signed bot command |
| `c.suggestions [status\|request]` | The ChomeNS bot's command list |
| `c.attest [status\|enable\|disable\|key <base64>\|reset]` | Chat attestation (see below) |
| `c.attest verify [player]` | Signature verdicts for other players' lines |
| `c.attest keys [filter]` / `.attest reload` / `c.attest manifest <url>` | The key manifest |

**Self care** is `SelfcareModule`: once a second it re-applies the first thing the server forgot, in
SkiBot's order — op, gamemode, mute, CommandSpy, username, prefix, nickname, god — using the same
commands (`op @s[type=player]`, `essentials:unmute <uuid>`, `commandspy <uuid> on`, `prefix off`,
`essentials:nick <uuid> off`, `essentials:god <name> on`). It learns the state from the server's
lines (`You have been muted`, `God mode enabled.`, `Successfully enabled CommandSpy`, the op
notices) and, for the display name, from the tab list, like `DisplayNameSelfcare`. One difference:
SkiBot runs its chain every second, which asks a server that ignores one of these every second, so
the port keeps a 10-second cooldown per action to avoid a command flood. `selfCareUsername` can only
re-apply a name the server itself changed, because MCraft cannot change the session username.

**The command core** is `CommandCoreModule`: a 16×1×16 area of `repeating_command_block` on your
chunk, filled with `/fill` (SkiBot's `chatRefill`, because its `itemRefill` writes a creative slot
and a use-item packet that mineflayer does differently), and commands are written into its blocks
over `update_command_block` — never as chat, so `c.core` and `c.cloop` can carry commands far past
256 characters. SkiBot leaves the command in the block and relies on a Kaboom-like server running an
updated block once; this port clears it a tick later on other servers, so a repeating block cannot
turn into a chat flood. On a server without `/fill` (no creative, no op) the core falls back to
sending the command as chat.

**Validation** is `ValidationModule`: `c.validate chomens <command>` sends
`*<command> <hash> <arguments>` with the first 16 hex characters of
`sha256(uuid + command + floor(now/5000) + key)`, and `c.validate nitoribot <command>` sends
`~<command> <hash> <arguments>` with `sha256(floor(now/2000) + key)`. Set the keys in the mod
settings; the prefixes are settings too.

**Bot command suggestions** is `ChomeNSBotCommandSuggestionsModule`: the bot advertises its selector
on the action bar, the mod asks for its command list with a tellraw through the core, and typing `*`
completes those command names on Tab. MCraft's chat box has no Brigadier dispatcher to replace, so
the port wraps `bot.tabComplete` — completions happen on Tab, not live while typing.

The mod also hides the lines SkiBot's `ChatModule` swallows: the command block's `Command set: …`
confirmation, the not-allowed and undelivered replies, and the bot's suggestion reply.

**Chat attestation** is the same port of [chat-attestation](https://code.chipmunk.land/opt/chat-attestation)
that the ChipmunkMod package carries, copied here so SkidBot works alone: Ed25519 and SHA3-224 in
plain JS (WebCrypto has neither), the payload delivered over messaging-lib's transport (one
`extras:message` plugin message carrying `chat-attestation/v1:stream`, the content hash, signature,
key hash, nonce and a 10-second expiry), and the chat line left exactly as typed. `c.attest status`
prints your public key, `c.attest key <base64>` imports an existing seed or PKCS#8 private key,
`c.attest reset` makes a new one, and `c.attest enable|disable` toggles signing (the *Chat
attestation* setting does the same). The seed lives in `localStorage` under
`chipmunkmod:attestation-seed`, the same key ChipmunkMod uses, so the identity you already published
stays yours whichever of the two you install; **enable attestation in only one of them**, or a
message would carry two signatures.

**Checking other players** is ported from `My-new-repo`'s receiver: on join the mod registers the
extras channels and `chat-attestation/v1:stream`, parses the relayed payloads (`extras:message` =
channel, sender UUID, content hash + signature + key hash + nonce + expiry), and checks them against
the key manifest that maps signing keys to the names they claim (`https://optmstc.dev/key-manifest-v1.json`
by default, configurable in the settings). `c.attest verify` shows the counters and the channel
state, `c.attest verify <player>` lists that player's newest verdicts, `c.attest keys [filter]` lists
the manifest, `c.attest reload` refetches it and `c.attest manifest <url>` points at another one. A
verdict is `verified` only when the signature is valid and the key claims the name on the line;
otherwise it is `valid-but-unclaimed`, `unknown-key`, `invalid-signature`, `expired` or `replayed`.

Both ports share chat-attestation's limits: the server has to run the extras messaging plugin (the
transport messaging-lib uses on Kaboom servers), messages are always sent uncompressed, a compressed
incoming payload is reported as unreadable because a browser has no zstd, the manifest fetch needs
CORS (the last good copy is cached in `localStorage` and reused), and messages without a signature
are simply unsigned.

Not ported: the proxy list and the polling console (MCraft owns the connection and ships a settings
panel) and `itemRefill`.

## Kaboom Server List

The `optmstc.kaboomserverlist` package ports
[kaboom-server-list-mod](https://code.chipmunk.land/opt/kaboom-server-list-mod) (author
OptimisticDev, UNLICENSE). It fetches Kaboom's public list from
`https://api.optmstc.dev/server-list/v1/servers` every minute, drops servers that are down or
answered no ping, sorts the rest by online players (the mod's `sortedAndFilteredEntries`), resolves
owner UUIDs to names, and caches the answer in `localStorage` so the list is there before the first
request finishes (the Fabric mod caches to `cache/kaboom-server-list-mod/cache.json`).

MCraft's multiplayer screen is its own React UI with no hook for a mod, so instead of inserting a
`---Kaboom Server List---` header and its rows, the port gives you the list two ways:

| Command | Description |
| --- | --- |
| `.ksl` / `.ksl status` | How many servers are up, when the list was fetched, the API in use |
| `.ksl list [count]` | The list, most players first (10 by default) |
| `.ksl search <text>` | Match a name, address or owner |
| `.ksl join <number\|address\|name>` | Join that server, or any address you type (domain or raw IP, with or without `:port`) |
| `.ksl refresh` | Fetch the list now |
| `.ksl api <url>` | Point the mod at another list |
| `.ksl ui` | The list as a panel over the client: refresh, and one click to join |

Joining is the one part a browser client has to do differently: MCraft connects from its own page, so
`.ksl join` navigates the client to the same URL with `ip` set for that server and `autoConnect=1`.
When MCraft's `allowAutoConnect` is off it opens the prefilled connect screen instead of connecting
straight away.

Limits: owner names come from Mojang's session server, which sends no `Access-Control-Allow-Origin`,
so in most browsers an owner stays `???` (the list itself allows CORS and is unaffected; the setting
*Resolve owner names* turns the attempts off). The Fabric mod's `AddressCheck` bypass is not ported
because the browser client reaches servers through its proxy, which has no such check. The address a
server is joined on is `raw.address` as-is, like the Fabric mod: the API's `port` is the forwarding
port it pings, not something you append (a link to `norat.pw:10169` goes nowhere; `norat.pw` is the
server). Servers that are listed by IP address work the same way: `Blackbox` at `91.99.119.210`
joins as `?ip=91.99.119.210`, and `.ksl join` also takes an address that is not in the list at all -
a domain or a raw IP, with or without a port.

## Meteor Client

The `meteordevelopment.meteorclient` package ports
[Meteor Client](https://github.com/MeteorDevelopment/meteor-client) (MeteorDevelopment, GPL-3.0). The
module set is exactly the one `Modules.java` registers: **169 modules** in Meteor's six categories —
Combat (29), Player (31), Movement (31), Render (38), World (24), Misc (16) — each with the name,
description, aliases and settings its Java source declares, 1247 settings in all.
`src/systems/modules/catalog.js` is that catalog, generated from the Java sources; nothing is added,
renamed or dropped.

Meteor's framework is ported with it: `Category`, `Module` (toggle with chat feedback, keybind,
favourite), `Settings` and its setting types (`BoolSetting`, `IntSetting`, `DoubleSetting`,
`StringSetting`, `EnumSetting`, `ColorSetting`, list settings, …), and a config that keeps the active
modules and their settings in `localStorage` under `meteorclient:config`, the way Meteor keeps
`meteor-client/config`.

| Command | Description |
| --- | --- |
| `.toggle <module>` / `.t <module>` | Turn a module on or off |
| `.enable <module>` / `.disable <module>` | Turn it on, or off |
| `.modules [category\|search <text>]` / `.m` | Meteor's module list, grouped by category |
| `.settings <module> [setting]` | A module's settings, with their descriptions |
| `.set <module> <setting> <value>` | Change one setting |
| `.reset <module> [setting]` | Reset a module or one of its settings |
| `.gui` | The module list as a panel: category tabs, search, toggles, settings |
| `.help` / `.h` / `.meteor` | The command list |

The prefix is Meteor's `.`. ChipmunkMod uses `.` as well: when both mods are enabled, change this mod's
prefix in its settings (to `;`, for example). Both wrap `bot.chat`, and this port hands a line it does
not know back down the chain, but whichever wrapper sits first still sees the line first.

### Which modules do something

Meteor subscribes to Fabric events and mixes into the Minecraft client — `onTick`, `onRender` and a
render pipeline for its 38 Render modules, packet events for the anti-cheat modules, and
`Minecraft.getInstance()` everywhere else. MCraft runs the game through a mineflayer-style bot on a web
page, which gives a module the bot's controls, inventory, packets and chat, and nothing to draw with.

21 modules are therefore ported with real behaviour (`src/systems/modules/behaviour.js`):
`sprint`, `sneak`, `auto-walk`, `auto-jump`, `kill-aura`, `auto-armor`, `auto-weapon`, `auto-totem`,
`auto-log`, `auto-eat`, `auto-respawn`, `anti-afk`, `auto-clicker`, `auto-shearer`, `auto-breed`,
`auto-mount`, `auto-fish`, `spam`, `auto-reconnect`, `packet-logger` and `notifier`. They use the
module's own Meteor settings (`range`, `hit-delay`, `hunger-threshold`, `messages` + `delay` in ticks,
`health`, …), so `.set` and the panel change the same values the Java module reads.

The other 148 keep their place, name, description and settings — the module surface is Meteor's — but
report *"this client has no hook for it"* when enabled. That is the platform, not a missing module:
ESP, Tracers, XRay, Fullbright, Freecam, Nametags, Chams, Hole ESP and the rest draw through Meteor's
renderer, and Burrow, Surround, No Fall, Velocity and the rest depend on mixins into the client's
movement and packet code. A page cannot reach either. Meteor's HUD editor, macros, friends/enemies and
profiles are not ported for the same reason (there is no HUD to edit and no screen to put them in);
the module list panel is this port's ClickGUI.

## Chat attestation

Port of [chat-attestation](https://code.chipmunk.land/opt/chat-attestation): your chat carries an
Ed25519 signature so other clients can tell you apart from someone impersonating your name.

`.attest enable` signs every chat message you send and delivers the signature the way chat-attestation
does: over messaging-lib's plugin-message transport. MCraft has no messaging-lib, so the mod speaks
its wire format itself. On Kaboom servers that transport is the
[extras](https://github.com/kaboomserver/extras) plugin: one `extras:message` plugin message carries
the logical channel name (`chat-attestation/v1:stream`, US-ASCII with the high bit set on its last
byte) followed by the content hash and the payload (signature, SHA3-224 key hash, random nonce, a
10-second expiry). The server forwards it to the players that registered that channel, so the sender
never registers anything, and the chat line stays exactly what you typed: bots still read `>commands`,
and other players see plain text instead of a `$$…$$` wrapper. The crypto runs in the mod: Ed25519
(RFC 8032) and SHA3-224 are implemented in plain JS because WebCrypto has neither.

* `.attest status` prints your public key (base64). Publish it in a key manifest
  (`key_to_claims` → your username) so other chat-attestation clients mark you as verified.
* `.attest key <base64>` imports an existing key: a 32-byte Ed25519 seed, or a PKCS#8 private key —
  including the `chat-attestation.priv.key` file, so you keep the identity you already have there.
* `.attest reset` throws the stored key away and generates a new one. The key lives in
  `localStorage` under `chipmunkmod:attestation-seed`.

Custom chat works with attestation: the tellraw carries the same text that was signed, so the
receiver's content hash still matches and the message keeps its format.

Limits, because MCraft is not a Fabric client:

* The server has to run the extras plugin (the transport messaging-lib uses on Kaboom servers). On a
  server without it the message still goes out, just unattested, and the mod says so once.
* Messages without compression are always sent: chat-attestation only compresses past its inline
  budget, which does not apply here. Compression (zstd) is not implemented.
### Verifying other players

`.attest verify` is the receiving half, ported from `My-new-repo`'s `src/attest.js`. On join the mod
registers the extras channels with the proxy (`minecraft:register`), then `extras:register` for
`chat-attestation/v1:stream`, so the plugin relays the payloads it already forwards:
`extras:message` = the channel name, the sender's UUID, then
`[1B compressed length][zstd message][64B signature][16B key hash][2B nonce][8B expiry]`. The
signature covers nonce, expiry and the message, and the relay files the blob under a 16-byte
SHA3-224 hash of the chat text, so a payload is tied to the exact line it belongs to.

A signature is checked against the published manifest (`key_to_claims`, base64 raw Ed25519 keys to
the names they claim; `https://optmstc.dev/key-manifest-v1.json` by default, and the
*Attestation key manifest URL* setting). The answer is deliberately split, because a key that
produces a valid signature still says nothing about the name unless the manifest claims it:

* `verified` — signature valid and the key's manifest claim is the player whose line it is;
* `valid-but-unclaimed` — valid signature, key in the manifest, but it claims another name;
* `unknown-key` — valid or not, the manifest does not carry this key;
* `invalid-signature`, `expired` (past the payload's 10-second expiry), `replayed` (the same
  signature seen twice).

`.attest verify <player>` lists that player's newest verdicts, `.attest keys [filter]` lists the
manifest, `.attest reload` refetches it and `.attest manifest <url>` points at another one. Lines
are cached by content hash, so a payload that arrives before its line is matched when the line
arrives, and custom chat formats are handled by also hashing the message body after the usual
`Name › ` / `<Name>` / `Name: ` decorations. A line with no signature is simply unsigned - that is the
answer on servers without the extras plugin, not an error.

Limits: the browser has no zstd, so a compressed payload is counted as unreadable instead of
invalid, and the manifest fetch needs CORS (the last good copy is cached in `localStorage` under
`chipmunkmod:attestation-manifest` and reused when the fetch fails). Verification is on by default;
the *Verify others' attestations* setting turns the channel registration off. Because MCraft has no
hook to re-render a chat line, verdicts are reported by command rather than as a "verified by …" tag
on the message itself; the `$$…$$<payload>` wrapper is still stripped from incoming lines when it is
there, best effort.
* `.say` and the bot validation commands are not attested — chat-attestation only signs chat you send
  normally, and so does this.

## Music

`.music play <url>` downloads an [NBS](https://opennbs.org/) file and plays it with
`/execute as @a[tag=!nomusic,tag=!chipmunkmod_nomusic] at @s run playsound …` — the same sound
selection, panning, volume and pitch maths as ChipmunkMod's `NBSConverter`, minus the command block.
Notes are sent straight to the server (the command queue's spacing would ruin the timing), and the
rate is capped by the `Music notes per second` setting (18 by default) so the server does not kick
you for spam; notes past that budget are dropped and `.music status` says how many.

Not ported: MIDI songs, the song queue, and the action-bar progress display.

## The command core

Minecraft chat caps a message at 256 characters, which is why ChipmunkMod's `CommandCore` writes
commands into command blocks over `ServerboundSetCommandBlockPacket` instead. The port is a direct
port of `CommandCore.java`, down to the field names, and it is **on by default** (the *Command core*
setting, or `.core off`).

The area is ChipmunkMod's default `core.relativeArea`: **16×1×16**, chunk-aligned on X/Z, at the
relative area's own Y, clamped into the dimension's height. It is placed next to you and re-placed
when you change dimension or walk further than the server's simulation distance.

1. `CommandCore.init` starts a 50 ms timer and moves the area to your chunk. Moving first queues
   `fill <old area> air` for the old area.
2. `refill` fills the area with `command_block`. It first tries `runPlaceBlock`: a creative-mode slot
   write plus a block placement, with the `/fill` written into that block (mode AUTO, always
   active) so the placed block creates the whole area and is itself replaced by it. After five
   failed placements, or when the client cannot place a block, the `/fill` is sent as a chat command
   — `.core runFillCommand false` disables the chat path entirely.
3. Every tick the area is checked; any block that is not a command block makes the core refill, and
   the replaced block is queued for `setblock … <old block state>` so nothing is destroyed.
4. `coreRun` writes commands into the area's blocks in turn (`incrementCurrentBlock`: X, then Z, then
   Y) over `update_command_block`:

   ```js
   bot._client.write('update_command_block', { location, command, mode: 1, flags: 4 })
   ```

   `mode: 1` is AUTO and `flags: 4` sets always active, so the block runs on the next server tick.
   On a server that runs updated blocks once (anything Kaboom-like) that is the whole story, like
   `CommandCore.run`. Everywhere else an always-active repeating block would run the command every
   tick, so the command is cleared one tick later; the command may run twice on a slow connection,
   but it never turns into a chat flood. A command may be up to 32,767 characters — the protocol's
   limit and the same check the Fabric mod makes. The core is `ready` 75 ms after a move, exactly
   like `CommandCore.move`'s scheduled task.
5. 800 ms after a move the port checks whether the area really became command blocks (the client can
   only see what the server sent). Placement can fail silently — no free hotbar slot, a server that
   refuses the creative slot write, a spot that is not air. In that case the `/fill` goes out once as
   a chat command, which is the same fallback the Fabric mod has. `.core status` reports
   `area filled: yes/no` and the last error, so a silent failure is visible.
6. `.core clear` (and `.core off`) fills the area back to air **through the core itself**, so cleanup
   is not a chat message either.

`KaboomCheck` is ported too: the server is Kaboom when its command tree has `extras:prefix` (with op)
or `minecraft:op`, and that decides between the always-on and the redstone-pulse packet shapes.

Requirements and limits:

* Creative mode and op: the server checks `canUseGameMasterBlocks` when the packet arrives.
* `.core status` says whether the core is on, ready, how many blocks, queued commands, whether the
  server is Kaboom, and where the area is.

Because `.core run` takes its argument from chat, typing it is still limited to a chat message. To
send something longer, use `.eval`, which has the core on its API:

```
.eval api.core.run('/tellraw @a ' + 'x'.repeat(20000))
```

`api.core` also exposes `status()`, `place()` and `clear()`.

## Rainbow name

`.rainbowname` follows `RainbowName.java`: it makes your username invisible with `extras:username` and
a string of legacy colour codes, puts you in a random team with the `@p[nbt={UUID:[I;…]}]` selector the
Fabric mod builds, and then rewrites `minecraft:team modify <team> prefix <json>` plus
`essentials:nick <uuid> <&#rrggbb…>` every `rainbowInterval` ms, advancing the hue by
`360 / max(name length, 20)` per character and per frame.

All of those go **through the command core**, like `CommandCore.INSTANCE.run`, for two reasons: the
prefix JSON is roughly 400 characters and a chat command may only be 256, and a command block's
commands never appear in chat. Turning it off reverses all of it (`essentials:nick … off`,
`minecraft:team remove`, `extras:username <your name>`), again through the core. The timer runs every
50 ms, the same as the Fabric mod's timer.

## Custom chat

Custom chat is `CustomChat.java` ported line for line, with the same decisions:

* **Plain player chat** when custom chat is off, when `onlyUseWhenNecessary` is on and the message is
  non-empty, at most 256 characters and made only of allowed chat characters, or when you cannot use
  game master blocks (no creative and no op) — `shouldUsePlayerChat` in the Fabric mod.
* **Through the command core** otherwise: `CommandCore.run("tellraw @a <json>")`. Nothing is sent to
  the chat box, so the 256-character chat-command cap does not apply, and the format may be any
  length. (Sending a longer `/tellraw` as a chat command is exactly what used to produce
  `DecoderException: Failed to decode packet 'serverbound/minecraft:chat_command_signed'`.)
* The command is `minecraft:tellraw` on Kaboom (detected from a command tree with `extras:prefix` or
  `minecraft:op`, like `KaboomCheck`), plain `tellraw` elsewhere.

The JSON is rendered by a port of `CustomChatComponentRenderer`, then compacted like
`Component.compact()`:

* `MESSAGE` in the format becomes the message parsed from legacy codes (`&a`, `&l`, `&x&f&f&0&0&0&0`),
  URLs turned into blue underlined links with a "Click here to open the URL" hover, and the format
  node's style as the fallback style;
* `USERNAME` becomes your name, and every `MESSAGE`/`USERNAME` inside a click value is substituted
  too, so `copy_to_clipboard: "MESSAGE"` copies what you typed;
* an `@s` selector becomes your **UUID** (`player.getStringUUID()` in the Fabric mod), not the `@s`
  token.

The built-in format is ChipmunkMod's own, unchanged: `[ChipmunkMod] yourname › message` with the green
branded name, its hover and `open_url` to the mod's source, and a hover plus `copy_to_clipboard` on the
message. It is around 460 characters before your message is added, and it works because the core
carries it.

The format is this port's own, not ChipmunkMod's built-in one: see `DEFAULT_CUSTOM_CHAT_FORMAT` in
`src/constants.js` (and the *Custom chat format* setting to override it).

If the core is off (`.core off`) or cannot be used, the Fabric mod has no equivalent state, so this
port falls back to plain chat with a one-time warning rather than dropping the message.
`sendCommand` refuses anything over 256 characters outright rather than letting the server disconnect
you.

Attestation takes priority over custom chat when both are on: a signature has to be attached to the
real chat message, and a tellraw command carries none.

## Chat noise

`ClientPacketListenerMixin.handleSystemChat` hides a few lines in ChipmunkMod, so the port drops them
too, before MCraft's chat sees them: the command block confirmation `Command set: …`
(`advMode.setCommand.success`, which every command-block write produces), the rainbow nickname
confirmations while rainbow name is on, and the ChomeNS bot's suggestion reply. The check is on the
translation key, not the rendered English text, so it works whatever language MCraft resolves it in.
The mod still receives and parses those messages; `bot.emit` is wrapped for `message` events, and the
mod's own handlers get the raw message on `chipmunkmod:message`. Everything else reaches chat as
usual. The filter moves to the new bot when MCraft reconnects and creates a fresh bot object.

## Bot command suggestions

`.suggestions` follows `ChomeNSBotCommandSuggestions.java`: the bot puts its selector on the action
bar (`{"translate":"","with":["chomens_bot_selector","<selector>"]}`), the mod asks it for its
command list with `tellraw <selector> {"text":"chomens_bot_request_command_suggestion", …}` through the
core, and parses the reply — first sibling is the request id, the rest are commands with their trust
level, an alias boolean and the aliases.

Typing `*` (the *ChomeNS bot prefix* setting) completes those command names, and typing `.<Tab>`
completes this mod's client commands. `.suggestions status|request|list` shows the selector and the
commands it found.

One difference from the Fabric mod: MCraft has no Brigadier dispatcher for the chat box, so a mod
cannot replace the pending suggestion future. MCraft asks `bot.tabComplete` for completions and
renders them itself, so this port wraps that method — Bot commands complete on **Tab** (and whenever
MCraft asks for completions), not live while typing a message that doesn't start with `/`.

## What is ported

| ChipmunkMod (Fabric)                      | MCraft port                                                                 |
| ----------------------------------------- | --------------------------------------------------------------------------- |
| Client command framework (`.` prefix)      | ✅ `.` prefix, `.prefix` to change it, `.help` to list                      |
| `CustomChat` (tellraw chat, `&` codes)     | ✅ `.customchat`, legacy colours + hex, URL linkifying, splitting and core   |
| `RainbowName`                             | ✅ `.rainbowname enabled/setName` (team prefix + essentials nick, via the core) |
| `SelfCare` (op / gamemode / cspy / skin / prefix) | ✅ `.selfcare`, `autoskin`, `autoprefix` and mod settings            |
| `CommandLoopManager` / `.cloop`           | ✅ `.cloop add/remove/clear/list`                                            |
| `BotValidationUtilities` / `.validate`    | ✅ hbot, sbot, chomens, nitori, qilk, nbot, kittycorp                        |
| `Chat.sendChatMessage`                    | ✅ normal chat, `.say` to bypass custom chat                                 |
| `.eval` (Lua)                             | ✅ `.eval` runs JavaScript instead, with `bot` in scope                      |
| `.item`                                   | ✅ `/item replace` on your held hotbar slot, components included             |
| `.music`                                  | ✅ NBS only, played with `playsound`                                         |
| chat-attestation (separate mod)           | ✅ signing (messaging channel + optional inline fallback), key import/export |
| `KaboomCheck`                             | ✅ decides between always-on and redstone-pulse core packets               |
| `CommandCore` (command-block execution)   | ✅ `.core`: 16×1×16 area, creative placement, refill, tracked commands     |
| `.username` (change session username)     | ❌ requires a client reconnect, which an MCraft mod cannot trigger          |
| `ChomeNSBotCommandSuggestions`            | ✅ `.suggestions`: bot selector handshake + Tab completion of bot/client commands |

## Commands from `futuresearchapi/My-new-repo`

| Command | Status |
| --- | --- |
| `filter` | ❌ removed from this port |
| `kick` | ❌ removed from this port |
| `crashchest` | ❌ not ported |
| `rtp` | ✅ `.rtp`: `/tp` to a random spot in a 10,000,000-block range at y=100 |
| `sit` | ✅ `.sit [player|stop]`: invisible `minecraft:interaction` mount per player |
| `uuid` | ✅ `.uuid [name]`: the client's known UUID plus the derived offline UUID |

With the core in place `crashchest` *could* now be rebuilt here: that is exactly what the core is for, and
it is why the payload-building code is the part that stays out.

`crashchest`, `kick`'s teleport and oversized-title methods, and `filter`'s punishment engine do not
kick anyone through the server: they build a chest whose name crashes the client that opens it, or
throw `/tp` at −20,000,000 twenty times a second, multi-megabyte title packets, `jumpscare` spam and
floods of `tellraw` at a named player until their client disconnects. They are aimed at players, not
at the server's moderation API, and they keep firing at anyone in the filter list regardless of who
they are.

That is a client-crash and forced-disconnect toolkit, so I did not write it into a distribution mod
anyone can install: the harm lands on other people's game clients, and the same commands would work
against any player on any server where you have op. The moderation-shaped parts (`filter` lists,
`.kick` through the server) were dropped from the port as well, so it ships no kick or blocklist
command at all.

## How it works

MCraft loads `mainUnstable.js` as an ES module at startup and hands the mod the
[mineflayer](https://github.com/PrismarineJS/mineflayer) bot through `globalThis.bot`. The port:

* sends command block packets with `bot._client.write('update_command_block', …)` and places the
  blocks with `/fill`, which is what makes the core possible in a browser client;
* wraps `bot.chat` to intercept client commands, re-route plain chat through `/tellraw @a <json>`
  when custom chat is on, and sign it when attestation is on;
* prints client feedback with `bot._client.emit('systemChat', …)`, the helper MCraft itself uses
  for local chat;
* uses `bot.on('message')` to track `/skin`, `/prefix` and CommandSpy confirmations, exactly like
  `SelfCare.chatMessageReceived`;
* reads the server command tree from `declare_commands` to know whether `/op`, `/c`, `/skin` and
  `/prefix` exist (`ServerUtilities.serverHasCommand`);
* sends rainbow name, custom chat, CommandSpy and `.cloop` through the core, like
  `CommandCore.INSTANCE.run`;
* queues outbound chat commands with a configurable delay, and keeps each one under 256 characters.

Attestation stores its state in `localStorage`; nothing leaves the browser.

## Development

MCraft loads one file, so each mod is written as many files under `<mod>/src/` and bundled with
esbuild into `<mod>/mainUnstable.js` (see `DEVELOPMENT.md`). Never edit a bundle by hand; CI rebuilds
and commits it when `src/` changes on `main`.

```bash
npm install
npm run build   # src/ -> mainUnstable.js
npm test        # fake-bot smoke test
npm run check   # fail if the committed bundle is stale
npm run bump    # patch-bump every version in mcraft-repo.json
```

On a push to `main` that touches `*/src/**`, `tools/**` or `package.json`, CI rebuilds the bundle,
runs the smoke test, bumps the patch version in `mcraft-repo.json` and commits both with `[skip ci]`,
so a source edit is all a release needs.

`mainUnstable.js` must export a default function (called with the mod definition and its settings
proxy) and `deactivate` (called when the mod is disabled or MCraft unloads it).

## License

CC0-1.0, matching ChipmunkMod.
