//@ts-check
import { registerCommand } from './registry.js'
import { loadSongFromUrl, startMusic, stopMusic } from '../music.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'

export const registerMusicCommand = () => {
  registerCommand('music', '.music play <url> | stop | status', 'Play an NBS song with /playsound', (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    switch ((subcommand || 'status').toLowerCase()) {
      case 'play': {
        const url = rest.join(' ').trim()
        if (!url) return printError('Usage: .music play <nbs url>')
        printChat(`Loading ${url}...`)
        return loadSongFromUrl(url)
          .then(song => {
            if (!song.notes.length) throw new Error('The song has no playable notes')
            startMusic(song)
            printChat(`Now playing ${song.name} (${song.notes.length} notes)`)
          })
          .catch(error => printError(`Failed to play song: ${error?.message ?? error}`))
      }
      case 'stop':
        if (!state.music.playing) return printChat('Nothing is playing')
        stopMusic()
        return printChat('Stopped the song')
      case 'status':
        if (!state.music.playing) return printChat('Nothing is playing')
        return printChat(`Playing ${state.music.song?.name ?? 'a song'} (${state.music.dropped} notes dropped for rate limiting)`)
      default:
        return printError('Usage: .music play <url> | stop | status')
    }
  })
}
