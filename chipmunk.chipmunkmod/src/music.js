//@ts-check
import { getBot } from './output.js'
import { getNumberSetting } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// music (NBS songs, played with /playsound)
// ---------------------------------------------------------------------------

// NBS instrument ids, in the note block order NBS uses.
const NBS_INSTRUMENTS = [
  'harp', 'bass', 'basedrum', 'snare', 'hat', 'guitar', 'flute', 'bell', 'chime', 'xylophone',
  'iron_xylophone', 'cow_bell', 'didgeridoo', 'bit', 'banjo', 'pling',
  'trumpet', 'trumpet_exposed', 'trumpet_weathered', 'trumpet_oxidized',
]

const MUSIC_SELECTOR = '@a[tag=!nomusic,tag=!chipmunkmod_nomusic]'

const readNbsString = (view, bytes, cursor) => {
  const length = view.getInt32(cursor.offset, true)
  cursor.offset += 4
  const text = new TextDecoder().decode(bytes.subarray(cursor.offset, cursor.offset + length))
  cursor.offset += length
  return text
}

/**
 * Parse an NBS (Note Block Studio) file. Mirrors ChipmunkMod's NBSConverter.
 * @param {Uint8Array} bytes
 * @param {string} fileName
 */
const parseNbs = (bytes, fileName) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const cursor = { offset: 0 }
  const readByte = () => view.getUint8(cursor.offset++)
  const readShort = () => {
    const value = view.getInt16(cursor.offset, true)
    cursor.offset += 2
    return value
  }
  const readUnsignedShort = () => {
    const value = view.getUint16(cursor.offset, true)
    cursor.offset += 2
    return value
  }
  const readInt = () => {
    const value = view.getInt32(cursor.offset, true)
    cursor.offset += 4
    return value
  }

  let songLength = readShort()
  let format = 0
  let vanillaInstrumentCount = 10
  if (songLength === 0) format = readByte()
  if (format >= 1) vanillaInstrumentCount = readByte()
  if (format >= 3) songLength = readShort()

  const layerCount = readShort()
  const songName = readNbsString(view, bytes, cursor)
  readNbsString(view, bytes, cursor) // song author
  readNbsString(view, bytes, cursor) // original author
  readNbsString(view, bytes, cursor) // description
  const tempo = readShort()
  readByte() // auto saving
  readByte() // auto saving duration
  readByte() // time signature
  readInt() // minutes spent
  readInt() // left clicks
  readInt() // right clicks
  readInt() // blocks added
  readInt() // blocks removed
  readNbsString(view, bytes, cursor) // original file name

  let loop = 0
  let maxLoopCount = 0
  let loopStartTick = 0
  if (format >= 4) {
    loop = readByte()
    maxLoopCount = readByte()
    loopStartTick = readShort()
  }

  const nbsNotes = []
  let tick = -1
  while (cursor.offset + 4 <= bytes.length) {
    const tickJumps = readUnsignedShort()
    if (tickJumps === 0) break
    tick += tickJumps

    let layer = -1
    for (;;) {
      const layerJumps = readShort()
      if (layerJumps === 0) break
      layer += layerJumps
      const instrument = readByte()
      const key = readByte()
      let velocity = 100
      let panning = 100
      let finePitch = 0
      if (format >= 4) {
        velocity = readByte()
        panning = readByte()
        finePitch = readShort()
      }
      nbsNotes.push({ tick, layer, instrument, key, velocity, panning, finePitch })
    }
  }

  const layers = []
  if (cursor.offset < bytes.length) {
    for (let i = 0; i < layerCount; i++) {
      const name = readNbsString(view, bytes, cursor)
      if (format >= 4) readByte() // lock
      const volume = readByte()
      let stereo = 100
      if (format >= 2) stereo = readByte()
      layers.push({ name, volume, stereo })
    }
  }

  const milliTime = (noteTick) => Math.floor((1000 * noteTick * 100) / tempo)
  const notes = []

  for (const nbsNote of nbsNotes) {
    if (nbsNote.instrument >= vanillaInstrumentCount) continue // custom sounds are not vanilla
    const instrument = NBS_INSTRUMENTS[nbsNote.instrument]
    if (!instrument) continue

    let key = (nbsNote.key * 100 + nbsNote.finePitch) / 100
    while (key < 33) key += 12
    while (key > 57) key -= 12
    const pitch = key - 33

    const layer = layers[nbsNote.layer] ?? { volume: 100, stereo: 100 }
    const volume = (nbsNote.velocity * layer.volume) / 10000

    let panning = nbsNote.panning
    if (layer.stereo === 100 && panning !== 100) panning = panning
    else if (panning === 100 && layer.stereo !== 100) panning = layer.stereo
    else panning = (layer.stereo + panning) / 2
    const x = (100 - panning) / 100

    notes.push({ time: milliTime(nbsNote.tick), instrument, volume, pitch, x })
  }

  notes.sort((a, b) => a.time - b.time)

  return {
    name: songName.trim() || fileName,
    tempo,
    notes,
    length: notes.length ? notes[notes.length - 1].time + 50 : 0,
    loop: loop > 0,
    loopCount: maxLoopCount,
    loopPosition: milliTime(loopStartTick),
  }
}

const musicNoteCommand = (note) => {
  const sound = `block.note_block.${note.instrument}`
  const pitch = Math.min(Math.max(0.5 * 2 ** (note.pitch / 12), 0.5), 2)
  const volume = Math.max(0, Math.min(note.volume, 1))
  return `execute as ${MUSIC_SELECTOR} at @s run playsound ${sound} record @s ^${note.x.toFixed(2)} ^0 ^0 ${volume.toFixed(2)} ${pitch.toFixed(2)}`
}

export const stopMusic = () => {
  state.music.playing = false
  if (state.music.timer) clearTimeout(state.music.timer)
  state.music.timer = null
}

/** Send a note right away: the command queue's spacing would ruin the timing. */
const sendMusicCommand = (command) => {
  try {
    state.originalChat?.call(getBot(), `/${command}`)
  } catch (error) {
    console.warn('[chipmunkmod] music command failed', error)
  }
}

export const startMusic = (song) => {
  stopMusic()
  state.music.playing = true
  state.music.song = song
  state.music.dropped = 0

  // The server kicks connections that send more than ~20 commands a second, and
  // a song can ask for far more than that, so the notes past the budget drop.
  const maxPerSecond = getNumberSetting('musicNoteRate', 18, 1, 20)
  let loopsDone = song.loop ? 0 : 1
  const maxLoops = song.loop ? (song.loopCount === 0 ? Number.POSITIVE_INFINITY : song.loopCount) : 1

  const playPass = (fromTime) => {
    const notes = fromTime > 0
      ? song.notes.filter(note => note.time >= fromTime)
      : song.notes
    const startedAt = performance.now()
    let index = 0
    let windowStart = 0
    let sentInWindow = 0

    const schedule = () => {
      if (!state.music.playing) return
      const elapsed = performance.now() - startedAt

      if (elapsed - windowStart >= 1000) {
        windowStart = elapsed
        sentInWindow = 0
      }

      while (index < notes.length && notes[index].time - (fromTime > 0 ? fromTime : 0) <= elapsed) {
        const note = notes[index++]
        if (sentInWindow >= maxPerSecond) {
          state.music.dropped++
          continue
        }
        sendMusicCommand(musicNoteCommand(note))
        sentInWindow++
      }

      if (index >= notes.length) {
        loopsDone++
        if (song.loop && loopsDone < maxLoops) {
          return playPass(song.loopPosition)
        }
        state.music.playing = false
        state.music.song = null
        return
      }

      state.music.timer = setTimeout(schedule, 15)
    }

    schedule()
  }

  playPass(0)
}

export const loadSongFromUrl = async (url) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not download the song: ${response.status} ${response.statusText}`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  return parseNbs(bytes, url.split('/').pop() || 'song')
}
