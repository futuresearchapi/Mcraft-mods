//@ts-check
import { getBot } from './output.js'

// ---------------------------------------------------------------------------
// messaging
//
// chat-attestation does not put its payload on the wire itself: it hands it to
// messaging-lib, which transports it over the server's plugin-message channel.
// On Kaboom servers that transport is the extras Bukkit plugin, which speaks
// two channels:
//
//   extras:message   <channel name> <payload>
//   extras:register  <channel name> [short limit]
//
// Names are US-ASCII with the high bit set on their last byte, and the server
// forwards a message only to the players that registered that channel, so a
// sender (us) never needs to register. This is what lets the attested chat stay
// a plain chat line: `chat-attestation/v1:stream` is a logical channel name, not
// a resource location, so it may only travel inside this envelope.
// ---------------------------------------------------------------------------

export const EXTRAS_MESSAGE_CHANNEL = 'extras:message'

/** chat-attestation's `MessagingEntrypointImpl.CHANNEL_NAME` */
export const ATTESTATION_CHANNEL = 'chat-attestation/v1:stream'

const END_OF_NAME_MASK = 0x80

/** extras' `readString`: a channel name whose last byte has its high bit set. */
const encodeChannelName = (name) => {
  const bytes = Buffer.alloc(name.length)
  for (let index = 0; index < name.length; index++) bytes[index] = name.charCodeAt(index) & 0x7f
  bytes[name.length - 1] |= END_OF_NAME_MASK
  return bytes
}

/**
 * Send one plugin message through extras, like messaging-lib's `sendMessage`.
 * @param {string} channelName the logical channel, e.g. chat-attestation/v1:stream
 * @param {Uint8Array} data
 * @returns {boolean} whether the packet was written
 */
export const sendMessagingPayload = (channelName, data) => {
  const bot = getBot()
  const client = bot?._client
  if (!client || typeof client.write !== 'function') return false
  if (typeof Buffer === 'undefined') return false

  if (channelName.length === 0 || channelName.length > 255) return false
  for (let index = 0; index < channelName.length; index++) {
    if (channelName.charCodeAt(index) > 0x7e) return false
  }

  try {
    const packet = Buffer.concat([encodeChannelName(channelName), Buffer.from(data)])
    client.write('custom_payload', { channel: EXTRAS_MESSAGE_CHANNEL, data: packet })
    return true
  } catch (error) {
    console.warn('[chipmunkmod] could not send a messaging payload', error)
    return false
  }
}
