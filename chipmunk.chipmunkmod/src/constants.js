//@ts-check

export const DEFAULT_COMMAND_PREFIX = '.'

export const LEGACY_COLORS = {
  0: 'black',
  1: 'dark_blue',
  2: 'dark_green',
  3: 'dark_aqua',
  4: 'dark_red',
  5: 'dark_purple',
  6: 'gold',
  7: 'gray',
  8: 'dark_gray',
  9: 'blue',
  a: 'green',
  b: 'aqua',
  c: 'red',
  d: 'light_purple',
  e: 'yellow',
  f: 'white',
}

export const LEGACY_FORMATS = {
  k: 'obfuscated',
  l: 'bold',
  m: 'strikethrough',
  n: 'underlined',
  o: 'italic',
}

/**
 * ChipmunkMod's own custom chat format: the `§8[§7Chat§8] §aUSERNAME§8 › §7MESSAGE` line with
 * `Chat` renamed to `ChipmunkMod`, a hover and an open_url on the name, and a hover and
 * copy_to_clipboard on the message. It is far past the 256-character chat limit, which is why custom
 * chat is sent through the command core; without the core it falls back to plain chat.
 */
export const DEFAULT_CUSTOM_CHAT_FORMAT = [
  { text: '[', color: 'dark_gray' },
  {
    text: 'SkidMod',
    color: 'red',
    hoverEvent: {
      action: 'show_text',
      contents: { text: "Click here to open the SkidMor source code", color: 'green' },
    },
    clickEvent: { action: 'open_url', value: 'https://sus.red/SkidMod' },
  },
  { text: '] ', color: 'dark_gray' },
  { selector: '@s', color: 'red' },
  { text: ' ››› ', color: 'dark_gray' },
  {
    text: 'MESSAGE',
    color: 'gray',
    hoverEvent: { action: 'show_text', contents: { text: 'Click here to copy the message to your clipboard', color: 'green' } },
    clickEvent: { action: 'copy_to_clipboard', value: 'MESSAGE' },
  },
]

/** Vanilla reads chat commands with readUtf(256); longer ones kill the connection. */
export const MAX_SERVER_COMMAND_LENGTH = 256

/** The 256 counts the packet string, which still has its leading slash. */
export const commandFits = (command) => command.length + 1 <= MAX_SERVER_COMMAND_LENGTH

export const URL_PATTERN = /((?:https?:\/\/|www\.)[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,63}\b(?:[-a-zA-Z0-9@:%_+.~#?&/=]*))/gi

export const PERMISSION_ERROR_PATTERN = /unknown command|unknown or incomplete command|do not have permission|don't have permission|you must be (an? )?(server )?operator|no permission|not allowed to|illegal|can't use that|command not found/i
