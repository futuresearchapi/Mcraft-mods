//@ts-check
import { ATTESTATION_SEED_KEY, getAttestation } from '../attestation.js'
import { parseAttestationKey } from '../botValidation.js'
import { registerCommand } from './registry.js'
import { printChat, printError } from '../output.js'
import { getBoolSetting } from '../settings.js'
import { state } from '../state.js'
import { bytesToBase64, storageGet, storageSet } from '../storage.js'

export const registerAttestCommand = () => {
  registerCommand('attest', '.attest [status|enable|disable|key <base64>|reset]', 'Sign your chat like chat-attestation does', async (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    switch ((subcommand || 'status').toLowerCase()) {
      case 'status': {
        const enabled = getBoolSetting('chatAttestation', false)
        const fallback = getBoolSetting('chatAttestationFallback', false)
        const attestation = await getAttestation()
        printChat(`Chat attestation is ${enabled ? 'on' : 'off'}`)
        printChat({
          text: fallback
            ? 'Delivery: inline $$message$$payload (visible to clients without the mod)'
            : 'Delivery: plain chat + chat-attestation channel',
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
      default:
        return printError('Usage: .attest [status|enable|disable|key <base64>|reset]')
    }
  })
}
