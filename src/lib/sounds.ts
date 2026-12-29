// Milliseconds between strikes. A sweep over the dock or the stamps
// should sound like individual detents, even with a high polling rate mouse.
const interval = {
  tick: 75, flip: 220, stamp: 105, snow: 1600,
  foil: 360, hover: 75, press: 95, jump: 1200, cut: 500, peel: 130,
}
type Cue = keyof typeof interval
type Motion = 'glide' | 'print'
type Clip = Cue | Motion
const all: Clip[] = [...(Object.keys(interval) as Cue[]), 'glide', 'print']
const first: Clip[] = ['foil', 'flip', 'stamp', 'snow', 'tick', 'peel']
const last = new Map<Cue, number>()
const clips = new Map<Clip, Promise<AudioBuffer | undefined>>()
const loops = new Map<Motion, {
  source: AudioBufferSourceNode
  volume: GainNode
  pan?: StereoPannerNode
  until: number
}>()
let context: AudioContext | undefined
let resuming: Promise<void> | undefined
let firstTouch: { cue?: 'foil' | 'peel' } | undefined

// WebKit normally routes Web Audio as ambient sound, which the iPhone
// silence switch mutes. A playback session uses the media volume instead.
type AudioSession = { type: string }
let playback: AudioSession | undefined

function touchSession() {
  try {
    if (navigator.maxTouchPoints > 0) {
      return (navigator as Navigator & { audioSession?: AudioSession }).audioSession
    }
  } catch { /* Some embedded browsers restrict access to the session. */ }
}

export function soundPreference(saved: string | null) {
  return saved !== 'off'
}

function releasePlayback() {
  try {
    if (playback?.type === 'playback') playback.type = 'auto'
  } catch { /* The page may already be detached. */ }
  playback = undefined
}

// Some MP3 decoders retain the encoder delay and trailing padding.
// Use the original 48 kHz sample counts for seamless loops and touchdown.
const samples = { glide: 171428, print: 39360, jump: 58560 }
function leadIn(name: keyof typeof samples, buffer: AudioBuffer) {
  return buffer.duration > samples[name] / 48000 + .01 ? 1105 / 48000 : 0
}

// Decode ahead of the first card flip, without opening an output device.
// A saved mute skips even these small downloads.
export function prepareSounds(decoder?: BaseAudioContext) {
  if (typeof AudioContext === 'undefined') return
  const names = decoder ? all : first
  if (clips.size >= names.length) return
  if (!decoder) {
    try { decoder = new OfflineAudioContext(1, 1, 44100) } catch { return }
  }
  for (const name of names) {
    if (clips.has(name)) continue
    clips.set(name, fetch('/sounds/' + name + '.mp3')
      .then(response => response.arrayBuffer())
      .then(bytes => decoder.decodeAudioData(bytes))
      .catch(() => undefined))
  }
}

// A swipe starts just like a tap. Wait for pointerup before taking over
// media playback, and carry the first card or sticker sound to that tap.
export function wakeSounds(event: Event) {
  if (!event.isTrusted) return
  if (event.type === 'pointercancel') {
    firstTouch = undefined
    return
  }
  if (event.type === 'pointerdown' || event.type === 'pointerup') {
    const pointer = event as PointerEvent
    if (!pointer.isPrimary || pointer.button !== 0) return
    if (pointer.pointerType !== 'mouse' && event.type === 'pointerdown') {
      if (!context) firstTouch = {}
      return
    }
  }
  const cue = firstTouch?.cue
  firstTouch = undefined
  enableSounds()
  if (cue) playSound(cue)
}

export function enableSounds() {
  if (typeof AudioContext === 'undefined' || document.hidden) return
  // Set the route within the gesture, before creating or resuming audio.
  const session = touchSession()
  try {
    if (session?.type === 'auto') {
      session.type = 'playback'
      playback = session
    }
  } catch { /* Ordinary Web Audio still works without the optional API. */ }
  if (!context) {
    try {
      context = new AudioContext()
    } catch {
      releasePlayback()
      return
    }
    prepareSounds(context)
  }
  if (context.state !== 'running') resuming = context.resume().catch(() => {})
}

function stopOutput() {
  void context?.close().catch(() => {})
  context = undefined
  resuming = undefined
  firstTouch = undefined
  last.clear()
  loops.clear()
  releasePlayback()
}

export function pauseHiddenPlayback() {
  // Keep decoded clips for the next tap, but give other apps the output.
  if (document.hidden && playback) stopOutput()
}

export function disableSounds() {
  stopOutput()
  clips.clear()
}

export function playSound(cue: Cue | 'unmute', rate = 1) {
  const name = cue === 'unmute' ? 'tick' : cue
  if (firstTouch && (name === 'foil' || name === 'peel')) {
    firstTouch.cue = name
    return
  }
  // Some browsers allow a real hover before the first click. A saved
  // mute leaves the bank empty. Never try to unlock sound on scroll.
  const hover = name === 'foil' || name === 'hover' || name === 'jump'
  if (hover && !context && clips.size && !document.hidden && !touchSession()) {
    enableSounds()
  }
  const audio = context
  if (!audio || document.hidden) return
  const now = performance.now()
  if (now - (last.get(name) ?? -Infinity) < interval[name]) return
  last.set(name, now)
  // Align the snap with the edge-on moment of the 740ms card turn.
  const delay = name === 'flip' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 170 : 0
  void Promise.all([clips.get(name), resuming]).then(([buffer]) => {
    if (!buffer || audio !== context || audio.state !== 'running' || document.hidden) return
    const remaining = now + delay - performance.now()
    // Re-enabling sound starts a fresh download. Allow the confirmation
    // to arrive late only while no newer effect has played.
    const grace = cue === 'unmute' && last.size === 1 ? 1500 : 300
    if (last.get(name) !== now || remaining < -grace) return
    const voice = audio.createBufferSource()
    voice.buffer = buffer
    voice.playbackRate.value = rate
    voice.connect(audio.destination)
    // Keep the landing on the snow even if a mobile audio device takes
    // a few frames to wake up on the first tap.
    const offset = name === 'jump' ? leadIn(name, buffer) + Math.max(0, -remaining) / 1000 : 0
    voice.start(audio.currentTime + Math.max(0, remaining) / 1000, offset)
  })
}

// A moving frame extends the same voice. Schedule the release on the
// audio clock so even a suspended animation or a lost canvas falls quiet.
export async function playMotion(name: Motion, strength: number, position = 0) {
  const audio = context
  if (strength < .018 || !audio || audio.state !== 'running' || document.hidden) return
  let loop = loops.get(name)
  if (!loop || loop.until <= audio.currentTime) {
    const requested = performance.now()
    const buffer = await clips.get(name)
    if (!buffer || audio !== context || audio.state !== 'running' || document.hidden || performance.now() - requested > 65) return
    if (loops.get(name) !== loop) return
    const source = audio.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.loopStart = leadIn(name, buffer)
    source.loopEnd = Math.min(buffer.duration, source.loopStart + samples[name] / 48000)
    const volume = audio.createGain()
    volume.gain.value = 0
    const pan = name === 'glide' ? audio.createStereoPanner?.() : undefined
    source.connect(volume)
    if (pan) volume.connect(pan).connect(audio.destination)
    else volume.connect(audio.destination)
    source.onended = () => {
      if (loops.get(name)?.source === source) loops.delete(name)
    }
    source.start(0, source.loopStart)
    loop = { source, volume, pan, until: 0 }
    loops.set(name, loop)
  }
  const t = audio.currentTime
  const speed = Math.min(1, strength)
  const gain = loop.volume.gain
  gain.cancelScheduledValues(t)
  gain.setTargetAtTime(.76 * Math.sqrt(speed), t, .012)
  gain.setTargetAtTime(0, t + .045, .019)
  loop.source.playbackRate.setTargetAtTime(.78 + speed * .32, t, .04)
  loop.pan?.pan.setTargetAtTime(position * .6, t, .045)
  loop.until = t + .18
  loop.source.stop(loop.until)
}
