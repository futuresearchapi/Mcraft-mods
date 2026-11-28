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
| `.core [on\|off\|status\|mode pulse\|auto\|run <command>\|clear]` | Command-block core (see below) |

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

## Custom chat and the 256-character limit

Custom chat works by sending `/tellraw @a <json>`, and a server reads every chat command with a
256-character cap. Send it longer and the packet no longer decodes — the server answers with
`Internal Exception: … DecoderException: Failed to decode packet 'serverbound/minecraft:chat_command_signed'`
and drops the connection, which is what the first version of this port did with its oversized
built-in format.

So:

* the built-in format is deliberately small (`[<your name>] message` with colours, roughly 130
  characters of JSON), so normal messages fit;
* if a message would overflow, it is **split across several tellraws**, each one verified to be
  inside the limit before it is queued, and nothing is lost;
* if the *format itself* is too big for a command, `.core on` sends the tellraw through the command
  core instead, which has no such limit — that is how the Fabric mod does it, and how you use a
  format with hover events and click events;
* `sendCommand` refuses anything over 256 characters outright, with a warning, instead of letting the
  server disconnect you.

Attestation takes priority over custom chat when both are on: a signature has to be attached to the
real chat message, and a tellraw command carries none.

## The command core

Minecraft chat caps a message at 256 characters, which is why the Fabric mod writes commands into
command blocks over `ServerboundSetCommandBlockPacket` instead. MCraft hands the mod mineflayer's
raw client, so the same packet is one line away:

```js
bot._client.write('update_command_block', { location: pos, command, mode, flags })
```

`.core on` therefore does what `CommandCore` does, minus the creative slot plumbing:

1. `/fill <x> <y> <z> <x+3> <y> <z> minecraft:command_block` places a row of four blocks two blocks
   above your head (one chat command, well under the limit).
2. Each queued command goes to the next block **by packet**, so its length is only bounded by the
   protocol's 32,000 characters, not by chat.
3. The block is fired, and `.core clear` puts the area back to air.

Two trigger modes:

* `pulse` (default) — the block stays an impulse command block, and the core places a redstone block
  next to it for one tick, then removes it. Every command runs exactly once, which is what you want
  for `/data`, `/item`, `/tellraw` and other one-shot commands.
* `auto` — the block becomes a repeating, always-active command block, so the command in it runs
  **every tick** until it is overwritten. That is the mode ChipmunkMod's own core uses for streaming
  work, and it is not what you want for a one-off command.

Requirements and limits:

* Creative mode and op (the server checks `canUseGameMasterBlocks` on the packet).
* The blocks are placed where you are standing; walking more than two blocks re-places the row, so
  the old blocks are left behind — run `.core off` before you move if you care.
* `.core on` itself reports whether creative is detected; the `/fill` failing silently means op is
  missing.

Because `.core run` takes its argument from chat, it is still a 256-character argument for anything
you type. To send something longer, use `.eval`, which has the core on its API:

```
.eval api.core.run('/tellraw @a ' + 'x'.repeat(20000))
```

`api.core` also exposes `status()`, `place()` and `clear()`.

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
| `RainbowName`                             | ✅ `.rainbowname enabled/setName` (team prefix + essentials nick)            |
| `SelfCare` (op / gamemode / cspy / skin / prefix) | ✅ `.selfcare`, `autoskin`, `autoprefix` and mod settings            |
| `CommandLoopManager` / `.cloop`           | ✅ `.cloop add/remove/clear/list`                                            |
| `BotValidationUtilities` / `.validate`    | ✅ hbot, sbot, chomens, nitori, qilk, nbot, kittycorp                        |
| `Chat.sendChatMessage`                    | ✅ normal chat, `.say` to bypass custom chat                                 |
| `.eval` (Lua)                             | ✅ `.eval` runs JavaScript instead, with `bot` in scope                      |
| `.item`                                   | ✅ `/item replace` on your held hotbar slot, components included             |
| `.music`                                  | ✅ NBS only, `playsound` instead of the command-block core                   |
| chat-attestation (separate mod)           | ✅ signing in the chat-only fallback form, key import/export                 |
| `KaboomCheck`                             | ⚠️ not needed: tellraw failures are detected and custom chat falls back      |
| `CommandCore` (command-block execution)   | ✅ `.core`, over `update_command_block` — see above                          |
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
