# ChipmunkMod for MCraft

MCraft mod repository that ports [ChipmunkMod](https://code.chipmunk.land/ChomeNS/chipmunkmod)
(the Fabric client mod used on chipmunk.land / Kaboom servers) to
[MCraft](https://github.com/zardoy/minecraft-web-client), the Minecraft client that runs in the
browser.

Layout follows the [mcraft-client-mods](https://github.com/zardoy/mcraft-client-mods) template:
one folder per package, `mainUnstable.js` inside it, and an `mcraft-repo.json` manifest.

```
mcraft-repo.json
chipmunk.chipmunkmod/
  mainUnstable.js
```

## Install

1. Open MCraft, go to the **Mods** page.
2. **Add repository** and enter `futuresearchapi/Mcraft-mods`.
3. Install and enable **ChipmunkMod**.

The mod activates on every server you join. Its settings (prefix, chat format, self care toggles,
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
| `.eval <javascript>` | Evaluate JavaScript with `bot` in scope |
| `.item <item> [count]` | Replace your held item |
| `.filter ...` | Manage the player filter (see below) |
| `.kick <player\|selector> [reason]` | Kick with the server's own `/kick` |
| `.music play <url>` / `.music stop` / `.music status` | Play an NBS song |
| `.core [on\|off\|status\|run <command>\|clear]` | Command-block core, on by default (see below) |

Type `..anything` to send a message that literally starts with the prefix.

## Chat attestation

Port of [chat-attestation](https://code.chipmunk.land/opt/chat-attestation): your chat carries an
Ed25519 signature so other clients can tell you apart from someone impersonating your name.

`.attest enable` signs every plain chat message as `$$<message>$$<payload>` — the mod's chat-only
fallback form, with the signature, the SHA3-224 key hash, a random nonce and a 10-second expiry,
encoded in chat-attestation's 256-codepoint alphabet. The crypto runs in the mod: Ed25519 (RFC 8032)
and SHA3-224 are implemented in plain JS because WebCrypto has neither.

* `.attest status` prints your public key (base64). Publish it in a key manifest
  (`key_to_claims` → your username) so other chat-attestation clients mark you as verified.
* `.attest key <base64>` imports an existing key: a 32-byte Ed25519 seed, or a PKCS#8 private key —
  including the `chat-attestation.priv.key` file, so you keep the identity you already have there.
* `.attest reset` throws the stored key away and generates a new one. The key lives in
  `localStorage` under `chipmunkmod:attestation-seed`.

Limits, because MCraft is not a Fabric client:

* The fallback form is capped at Minecraft's 256-character chat limit, so about 161 characters of
  message can be signed. Longer messages go out unattested (with a warning).
* Compression (zstd) is not implemented, so the compressed form is never produced.
* There is no verification of *incoming* attested messages: MCraft's chat has no hook to re-render a
  line, so this cannot add the "verified by …" tag or check manifests. The mod does strip the
  `$$…$$<payload>` wrapper from incoming lines when it can (best effort) so attested players do not
  show up as gibberish.
* Messages sent through custom chat (tellraw), `.say` and the bot validation commands are not
  attested — chat-attestation only signs the chat packet, and so does this.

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
commands into command blocks over `ServerboundSetCommandBlockPacket` instead. The port does the same
thing, in the same order as the Fabric mod, and it is **on by default** (the *Command core* setting,
or `.core off`).

```js
bot._client.write('update_command_block', { location, command, mode: 1, flags: 4 })
```

`mode: 1` is a repeating (auto) command block and `flags: 4` sets it to always active, so nothing
needs a redstone signal and no button is ever pressed. Nothing goes through chat either:

1. The first time it is needed, the core puts **one** command block into the world the way the Fabric
   mod's `runPlaceBlock` does — a creative-mode slot write plus a block placement, no chat command.
   If the client cannot place a block (no room, no creative), that one `/fill` is sent as chat
   instead; that is the only case where the core touches chat.
2. That block carries `fill <row> minecraft:command_block`, so it creates the row it sits in. The
   command blocks are always-active auto blocks from the start.
3. Commands are then written one per tick into the row's blocks in turn, exactly like
   `CommandCore.run` + `incrementCurrentBlock`, so a burst streams out at the server's tick rate. A
   core command may be up to 32,767 characters, which is the protocol's limit and the same check the
   Fabric mod makes.
4. `.core clear` fills the row back to air **through the core itself**, so cleanup is not a chat
   message either.

Requirements and limits:

* Creative mode and op: the server checks `canUseGameMasterBlocks` when the packet arrives.
* The row is placed next to you (two blocks up by default, at the first free spot within reach), so it
  can replace whatever was there. `.core clear` tidies up; walking to another chunk places a new row.
* `.core status` says whether the core is on, ready, how many blocks it has, and whether the row was
  placed by the client or by a chat fallback.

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
`minecraft:team remove`, `extras:username <your name>`), again through the core. The interval defaults
to 50 ms, the same as the Fabric mod's timer.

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

If the core is turned off with `.core off` or cannot place a block, the Fabric mod has no equivalent
state, so this port falls back to the chat box rather than dropping the message: a single `/tellraw`
when it fits in 256 characters, otherwise the message is split across several tellraws (never inside a
`&c`/`&x&f&f&0&0&0&0` code), and if even the format alone is too big it goes out as plain chat with a
warning. `sendCommand` refuses anything over 256 characters outright rather than letting the server
disconnect you.

Attestation takes priority over custom chat when both are on: a signature has to be attached to the
real chat message, and a tellraw command carries none.

## The player filter

`.filter` keeps a per-server blocklist in `localStorage`: players, UUIDs, IPs, a regex over names,
and mutes, each with an optional reason — the same surface as the bot's `filter` command
(`status`, `list`, `on`, `off`, `rescan`, `clear`, `add`, `remove`, `player`, `uuid`, `ip`, `regex`,
`mute`, and `--all` to write to every server's list).

With `Filter: kick on sight` enabled (off by default) a filtered player who joins gets the server's
own `/kick <name> <reason>`. That is the whole enforcement: no teleport loops, no title spam, no
oversized packets. **This is deliberate — see below.**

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
| chat-attestation (separate mod)           | ✅ signing in the chat-only fallback form, key import/export                 |
| `KaboomCheck`                             | ⚠️ not needed: tellraw failures are detected and custom chat falls back      |
| `CommandCore` (command-block execution)   | ✅ `.core`: creative placement, always-active auto blocks, no redstone, no chat |
| `.username` (change session username)     | ❌ requires a client reconnect, which an MCraft mod cannot trigger          |
| `ChomeNSBotCommandSuggestions`            | ❌ MCraft owns the chat completion UI                                       |

## Commands from `futuresearchapi/My-new-repo`

| Command | Status |
| --- | --- |
| `filter` | ✅ ported as the blocklist above, enforced with the server's own `/kick` |
| `kick` | ⚠️ ported as `.kick`, which sends the server's `/kick` |
| `crashchest` | ❌ not ported |

With the core in place these *could* now be rebuilt here: that is exactly what the core is for, and
it is why the payload-building code is the part that stays out.

`crashchest`, `kick`'s teleport and oversized-title methods, and `filter`'s punishment engine do not
kick anyone through the server: they build a chest whose name crashes the client that opens it, or
throw `/tp` at −20,000,000 twenty times a second, multi-megabyte title packets, `jumpscare` spam and
floods of `tellraw` at a named player until their client disconnects. They are aimed at players, not
at the server's moderation API, and they keep firing at anyone in the filter list regardless of who
they are.

That is a client-crash and forced-disconnect toolkit, so I did not write it into a distribution mod
anyone can install: the harm lands on other people's game clients, and the same commands would work
against any player on any server where you have op. The moderation-shaped parts are here (`filter`
lists, `.kick` through the server), because those ask the server to do the kicking instead of
attacking the client.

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
* queues outbound commands with a configurable delay so rainbow name and loops do not flood the
  server, and disables a self care probe after three permission errors.

Attestation and the filter store their state in `localStorage`; nothing leaves the browser.

## Development

There is no build step: the file fetched from this repository is the code that runs. Keep it a single
ES module with no imports (bare specifiers cannot resolve inside MCraft's blob-loaded module).

`mainUnstable.js` must export a default function (called with the mod definition and its settings
proxy) and `deactivate` (called when the mod is disabled or MCraft unloads it).

## License

CC0-1.0, matching ChipmunkMod.
