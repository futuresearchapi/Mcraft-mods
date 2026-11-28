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
bot keys) appear in the mod's settings panel and are stored with the other MCraft options.

## What is ported

| ChipmunkMod (Fabric)                      | MCraft port                                                                 |
| ----------------------------------------- | --------------------------------------------------------------------------- |
| Client command framework (`.` prefix)      | ✅ `.` prefix, `.prefix` to change it, `.help` to list                      |
| `CustomChat` (tellraw chat, `&` codes)     | ✅ `.customchat`, legacy colours + hex, URL linkifying, auto-fallback        |
| `RainbowName`                             | ✅ `.rainbowname enabled/setName` (team prefix + essentials nick)            |
| `SelfCare` (op / gamemode / cspy / skin / prefix) | ✅ `.selfcare`, `autoskin`, `autoprefix` and mod settings            |
| `CommandLoopManager` / `.cloop`           | ✅ `.cloop add/remove/clear/list`                                            |
| `BotValidationUtilities` / `.validate`    | ✅ hbot, sbot, chomens, nitori, qilk, nbot, kittycorp                        |
| `Chat.sendChatMessage`                    | ✅ normal chat, `.say` to bypass custom chat                                 |
| `KaboomCheck`                             | ⚠️ not needed: tellraw failures are detected and custom chat falls back      |
| `CommandCore` (command-block execution)   | ❌ not portable — see below                                                 |
| `.music` (NBS/MIDI song player)           | ❌ built on CommandCore                                                     |
| `.item`, `.eval`                          | ❌ built on CommandCore                                                     |
| `.username` (change session username)     | ❌ requires a client reconnect, which an MCraft mod cannot trigger          |
| `ChomeNSBotCommandSuggestions`            | ❌ MCraft owns the chat completion UI                                       |

## Commands

Everything runs locally in the browser and never reaches the server unless a `.` command needs to.

| Command | Description |
| --- | --- |
| `.help [command]` | List client commands |
| `.prefix <newPrefix>` | Change the client command prefix |
| `.say <message>` | Send a chat message without custom chat |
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

Type `..anything` to send a message that literally starts with the prefix.

## How it works

MCraft loads `mainUnstable.js` as an ES module at startup and hands the mod the
[mineflayer](https://github.com/PrismarineJS/mineflayer) bot through `globalThis.bot`. The port:

* wraps `bot.chat` to intercept client commands and to re-route plain chat through
  `/tellraw @a <json>` when custom chat is enabled (the same mechanism ChipmunkMod uses);
* prints client feedback with `bot._client.emit('systemChat', …)`, the helper MCraft itself uses
  for local chat;
* uses `bot.on('message')` to track `/skin`, `/prefix` and CommandSpy confirmations, exactly like
  `SelfCare.chatMessageReceived`;
* reads the server command tree from `declare_commands` to know whether `/op`, `/c`, `/skin` and
  `/prefix` exist (`ServerUtilities.serverHasCommand`);
* queues outbound commands with a configurable delay so rainbow name and loops do not flood the
  server, and disables a self care probe after three permission errors so an unsupported server is
  not spammed.

### Not portable, and why

`CommandCore` does not send chat commands: it writes commands into command blocks over
`ServerboundSetCommandBlockPacket`, refills the block area with `/fill`, and crafts
creative-mode command-block item stacks. `.music`, `.item` and `.eval` all route through it because
they need more than chat (long JSON, NBT payloads, thousands of sounds).

An MCraft mod sits at the mineflayer layer, where the world is a prismarine world proxy and there is
no creative slot prediction pipeline, no `MultiPlayerGameMode`, and no command-block block entity
packet helpers. Reproducing it would mean hand-writing a packet-level reimplementation of the core
plus its creative inventory handling; that is a separate project, not a port of the client features.
The features above cover everything ChipmunkMod does through chat, which is what MCraft can do safely.

## Development

There is no build step: the file fetched from this repository is the code that runs. Keep it a single
ES module with no imports (bare specifiers cannot resolve inside MCraft's blob-loaded module).

`mainUnstable.js` must export a default function (called with the mod definition and its settings
proxy) and `deactivate` (called when the mod is disabled or MCraft unloads it).

## License

CC0-1.0, matching ChipmunkMod.
