//@ts-check

// ---------------------------------------------------------------------------
// local chat output
//
// MeteorClient prints through ChatUtils; a browser mod prints by emitting the
// client's own system chat packet, the same trick the other ports use.
// ---------------------------------------------------------------------------

export const getBot = () => {
  const bot = globalThis.bot
  return bot && typeof bot === 'object' ? bot : null
}

const getBotVersionMajorMinor = () => {
  const version = String(getBot()?.version ?? '')
  const match = /^(\d+)\.(\d+)/.exec(version)
  if (!match) return [1, 21]
  return [Number(match[1]), Number(match[2])]
}

/**
 * Print a message in the local chat.
 * @param {string | Record<string, any>} message
 */
export const printChat = (message) => {
  const payload = typeof message === 'string' ? { text: message } : message
  const bot = getBot()
  try {
    const [major, minor] = getBotVersionMajorMinor()
    const formattedMessage = JSON.stringify(payload)
    if (major > 1 || (major === 1 && minor >= 19)) {
      bot?._client?.emit('systemChat', { formattedMessage, position: 0, sender: 'minecraft:chat' })
    } else {
      bot?._client?.emit('chat', { message: formattedMessage, position: 0, sender: 'minecraft:chat' })
    }
  } catch (error) {
    console.log('[meteorclient]', typeof payload === 'string' ? payload : JSON.stringify(payload))
  }
}

export const printError = (message) => printChat({ text: message, color: 'red' })

/** MeteorClient prefixes every line with `[Meteor]`; so does this. */
export const printModule = (title, message) => printChat({ text: `[${title}] ${message}`, color: 'gray' })
