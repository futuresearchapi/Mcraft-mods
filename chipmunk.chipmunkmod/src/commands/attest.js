//@ts-check
import { ATTESTATION_SEED_KEY, getAttestation } from '../attestation.js'
import {
  STATUS,
  verifierKeys,
  verifierLoad,
  verifierManifestUrl,
  verifierRecentFor,
  verifierSummary,
} from '../attestationVerify.js'
import { parseAttestationKey } from '../botValidation.js'
import { registerCommand } from './registry.js'
import { printChat, printError } from '../output.js'
import { getBoolSetting } from '../settings.js'
import { state } from '../state.js'
import { bytesToBase64, storageGet, storageSet } from '../storage.js'

const VERDICT_COLOURS = {
  [STATUS.VERIFIED]: 'green',
  [STATUS.UNCLAIMED]: 'yellow',
  [STATUS.UNKNOWN_KEY]: 'gold',
  [STATUS.INVALID]: 'red',
  [STATUS.EXPIRED]: 'red',
  [STATUS.REPLAYED]: 'red',
}

const ago = (ms) => {
  if (!ms) return 'never'
  const seconds = Math.max(0, Math.round((Date.now() - ms) / 1000))
  if (seconds < 90) return `${seconds}s ago`
  const minutes = Math.round(seconds / 60)
  return minutes < 90 ? `${minutes}m ago` : `${Math.round(minutes / 60)}h ago`
}

const verdictLine = (record) => {
  const who = record.claimed?.length ? record.claimed[0] : 'nobody'
  const text = record.text.length > 70 ? `${record.text.slice(0, 70)}...` : record.text
  return { text: `${record.status} (${who}) ${ago(record.at)}: ${text}`, color: VERDICT_COLOURS[record.status] ?? 'gray' }
}

const printVerifierSummary = () => {
  const summary = verifierSummary()
  printChat(`Attestation verification: ${summary.enabled ? 'on' : 'off'}`)
  printChat({
    text: `Channel: chat-attestation/v1:stream, ${summary.registered ? 'registered' : 'not registered'}`
      + ` | manifest keys: ${summary.keys} (loaded ${ago(summary.loadedAt)})`,
    color: 'gray',
  })
  printChat({
    text: `Payloads: ${summary.payloads} | verified ${summary.verified} | unclaimed ${summary.unclaimed}`
      + ` | unknown key ${summary.unknownKey} | invalid ${summary.invalid} | expired ${summary.expired}`
      + ` | replayed ${summary.replayed} | unreadable ${summary.undecodable}`,
    color: 'gray',
  })
  if (!summary.handshaked) {
    printChat({ text: 'The extras channels were not registered on this connection, so nothing can be relayed.', color: 'red' })
  } else if (!summary.payloads) {
    printChat({ text: 'Channel registered, but this server relays no payloads: every line is unsigned here.', color: 'gray' })
  } else if (summary.keys && summary.verified === 0) {
    printChat({ text: 'Payloads arrive but none verify: the manifest does not carry these keys.', color: 'yellow' })
  }
  printChat({ text: `Manifest: ${verifierManifestUrl()}`, color: 'gray' })
}

export const registerAttestCommand = () => {
  registerCommand('attest', '.attest [status|enable|disable|key <base64>|reset|verify [player]|keys [filter]|reload|manifest <url>]', 'Sign your chat, and check other players\' signatures', async (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    switch ((subcommand || 'status').toLowerCase()) {
      case 'status': {
        const enabled = getBoolSetting('chatAttestation', false)
        const attestation = await getAttestation()
        printChat(`Chat attestation is ${enabled ? 'on' : 'off'}`)
        printChat({
          text: 'Delivery: extras:message over chat-attestation/v1:stream (chat text stays as typed)',
          color: 'gray',
        })
        printChat({ text: `Public key: ${bytesToBase64(attestation.publicKey)}`, color: 'gray' })
        printChat({ text: 'Publish it in a key manifest (key_to_claims) so other clients can verify you.', color: 'gray' })
        return
      }
      case 'enable':
        state.settings.chatAttestation = true
        return printChat('Chat attestation is now on')
      case 'disable':
        state.settings.chatAttestation = false
        return printChat('Chat attestation is now off')
      case 'key': {
        const value = rest.join(' ').trim()
        if (!value) return printError('Usage: .attest key <base64 seed or PKCS#8 private key>')
        const seed = parseAttestationKey(value)
        storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed))
        state.attestation = { ready: false, seed: null, publicKey: null, keyHash: null, warned: false }
        const attestation = await getAttestation()
        state.settings.chatAttestation = true
        return printChat({ text: `Imported attestation key. Public key: ${bytesToBase64(attestation.publicKey)}`, color: 'green' })
      }
      case 'reset': {
        if (!storageGet(ATTESTATION_SEED_KEY)) return printChat('There is no attestation key stored yet')
        const seed = globalThis.crypto.getRandomValues(new Uint8Array(32))
        storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed))
        state.attestation = { ready: false, seed: null, publicKey: null, keyHash: null, warned: false }
        const attestation = await getAttestation()
        return printChat({ text: `Generated a new attestation key: ${bytesToBase64(attestation.publicKey)}`, color: 'green' })
      }
      case 'verify': {
        const name = rest.join(' ').trim()
        if (!name) return printVerifierSummary()
        const records = verifierRecentFor(name)
        if (!records.length) {
          return printChat({ text: `No signed lines from ${name} yet. .attest verify shows the counters.`, color: 'gray' })
        }
        printChat(`Signed lines from ${name}:`)
        for (const record of records) printChat(verdictLine(record))
        return
      }
      case 'keys': {
        const keys = verifierKeys(rest.join(' '))
        if (!keys.length) {
          return printChat({ text: 'No manifest keys loaded. .attest reload fetches them.', color: 'gray' })
        }
        printChat(`Manifest keys (${keys.length}):`)
        for (const entry of keys.slice(0, 12)) {
          printChat({ text: `${entry.hex.slice(0, 8)} ${entry.claims.join(', ') || '(no name claimed)'}`, color: 'aqua' })
        }
        if (keys.length > 12) printChat({ text: `... and ${keys.length - 12} more`, color: 'gray' })
        return
      }
      case 'reload': {
        const loaded = await verifierLoad(true)
        return printChat(loaded ? `Reloaded ${loaded} key(s) from ${verifierManifestUrl()}` : 'No manifest could be read')
      }
      case 'manifest': {
        const url = rest.join(' ').trim()
        if (!url) return printChat({ text: `Manifest: ${verifierManifestUrl()}`, color: 'gray' })
        state.settings.attestationManifestUrl = url
        const loaded = await verifierLoad(true)
        return printChat(loaded ? `Reloaded ${loaded} key(s) from ${url}` : `Could not read ${url}`)
      }
      default:
        return printError('Usage: .attest [status|enable|disable|key <base64>|reset|verify [player]|keys [filter]|reload|manifest <url>]')
    }
  })
}
