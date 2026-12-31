import type { Effect } from '../components/effects/catalog'

// Milliseconds between strikes. A sweep over the dock or the stamps
// should sound like individual detents, even with a high polling rate mouse.
const interval = {
  foil: 360, flip: 220, stamp: 105, snow: 1600, tick: 75,
  hover: 75, press: 95, jump: 1200, cut: 500, peel: 130,
}
type Cue = keyof typeof interval
type Motion = 'glide' | 'print'
type Clip = Cue | Motion | Exclude<Effect, 'postmarks'>
const all: Clip[] = [...(Object.keys(interval) as Cue[]), 'glide', 'print']
let firstClip: Clip | undefined
const last = new Map<Cue, number>()
let latest: Cue | undefined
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
let loadingEntrance = false
const outputListeners = new Set<() => void>()

// A saved "on" is permission to try. The browser may still suspend audio.
export function soundRunning() {
  return context?.state === 'running'
}

export function subscribeSoundOutput(listener: () => void) {
  outputListeners.add(listener)
  return () => { outputListeners.delete(listener) }
}

function outputChanged() {
  // Route an allowed autoplay through media volume too. While blocked,
  // leave the phone's audio session alone until a real gesture.
  if (soundRunning()) requestPlayback()
  for (const listener of outputListeners) listener()
}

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

function requestPlayback() {
  const session = touchSession()
  try {
    if (session?.type === 'auto') {
      session.type = 'playback'
      playback = session
    }
  } catch { /* Ordinary Web Audio still works without the optional API. */ }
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

// The base bank covers the normal page. Fetch optional openings individually.
function prepareSounds(audio: AudioContext, bank = all) {
  for (const name of bank) {
    if (clips.has(name)) continue
    const loading = fetch('/sounds/' + name + '.mp3', { priority: bank === all ? 'auto' : 'high' })
      .then(response => {
        if (!response.ok) throw new Error('Could not load ' + name)
        return response.arrayBuffer()
      })
      .then(bytes => audio.decodeAudioData(bytes))
      .catch(() => {
        // A transient network error can retry on the next interaction.
        if (clips.get(name) === loading) clips.delete(name)
        return undefined
      })
    clips.set(name, loading)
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
      if (context?.state !== 'running' || touchSession()?.type === 'auto') firstTouch = {}
      return
    }
  }
  const cue = firstTouch?.cue
  firstTouch = undefined
  enableSounds()
  if (cue) playSound(cue)
}

// Try the real output on load and return. A browser can leave resume()
// pending until activation. Never queue scroll effects behind that promise.
export function syncSoundOutput() {
  if (document.hidden) stopOutput()
  else openOutput(false)
}

export function enableSounds() {
  openOutput(true)
}

function openOutput(activated: boolean) {
  if (typeof AudioContext === 'undefined' || document.hidden) return
  // Set the route within the gesture, before creating or resuming audio.
  if (activated) requestPlayback()
  const opening = !context
  if (!context) {
    try {
      context = new AudioContext()
    } catch {
      releasePlayback()
      return
    }
    context.onstatechange = outputChanged
  }
  if (firstClip) prepareSounds(context, [firstClip])
  prepareSounds(context)
  if (opening) outputChanged()
  if (context.state !== 'running') {
    const pending = context.resume().catch(() => {})
    if (activated) {
      resuming = pending
      void pending.then(() => { if (resuming === pending) resuming = undefined })
    }
  }
}

function stopOutput() {
  if (context) context.onstatechange = null
  void context?.close().catch(() => {})
  context = undefined
  resuming = undefined
  firstTouch = undefined
  loadingEntrance = false
  latest = undefined
  last.clear()
  loops.clear()
  releasePlayback()
  outputChanged()
}

export function disableSounds() {
  stopOutput()
  clips.clear()
}

// The footer reads the mute setting later in this React commit. Let it
// fetch the short opening cue before the other sounds if audio is enabled.
export function prepareOpening(name: Effect) {
  if (name === 'postmarks' || document.hidden) return
  if (name === 'tunnel' && document.getElementById('tunnel-arrival')?.dataset.played
    && !document.querySelector('#tunnel-host > [data-effect]')) return
  if (context) return prepareSounds(context, [name])
  firstClip = name
  queueMicrotask(() => { firstClip = undefined })
}

// Always join a running animation at the current frame, even if decoding
// or browser activation took time. Stopping cancels scheduled hits too.
export function playOpening(name: Effect, start: number, end: number, hits: number[]) {
  const clip = name === 'postmarks' ? 'stamp' : name
  let pending: AudioContext | undefined
  let stopped = false
  const voices: AudioBufferSourceNode[] = []
  function sync() {
    const audio = context
    if (!audio || stopped || document.hidden || pending === audio) return
    prepareSounds(audio, [clip])
    if (audio.state !== 'running') return
    pending = audio
    void clips.get(clip)?.then(buffer => {
      if (stopped || !buffer || audio !== context || document.hidden || audio.state !== 'running') return
      const now = performance.now()
      const delay = buffer.duration > (end - start) / 1000 + .01 ? 1105 / 48000 : 0
      for (const [i, hit] of hits.entries()) {
        const remaining = (start - now) / 1000 + hit
        const offset = delay + Math.max(0, -remaining)
        const duration = (end - now) / 1000 - Math.max(0, remaining)
        if (duration < .04 || offset >= buffer.duration) continue
        const time = audio.currentTime + Math.max(0, remaining)
        const voice = audio.createBufferSource()
        const volume = audio.createGain()
        volume.gain.setValueAtTime(0, time)
        volume.gain.linearRampToValueAtTime(1, time + .006)
        volume.gain.setValueAtTime(1, time + duration - .02)
        volume.gain.linearRampToValueAtTime(0, time + duration)
        voice.buffer = buffer
        if (clip === 'stamp') voice.playbackRate.value = .9 + i % 3 * .09
        voice.connect(volume).connect(audio.destination)
        voice.start(time, offset, duration)
        voices.push(voice)
      }
    })
  }
  const unsubscribe = subscribeSoundOutput(sync)
  const timer = window.setTimeout(quiet, Math.max(0, end - performance.now()))
  function quiet() {
    if (stopped) return
    stopped = true
    window.clearTimeout(timer)
    unsubscribe()
    for (const voice of voices) voice.stop()
  }
  sync()
  return quiet
}

// The first load can be slow. Keep the entrance eligible while the card
// is still visible and no interaction has already produced a sound.
export async function playCardEntrance(card: HTMLElement) {
  const audio = context
  if (!audio || document.hidden || loadingEntrance || last.size) return
  loadingEntrance = true
  const foil = await clips.get('foil')
  if (audio !== context) return
  loadingEntrance = false
  if (!foil || audio.state !== 'running' || document.hidden) return
  if (firstTouch || last.size || !card.isConnected) return
  const rect = card.getBoundingClientRect()
  if (rect.height > 0 && rect.top >= 0 && rect.bottom <= window.innerHeight) playSound('foil')
}

export function playSound(cue: Cue | 'unmute', rate = 1) {
  const name = cue === 'unmute' ? 'tick' : cue
  // A hover during download shares the entrance. Otherwise its short
  // timeout can suppress both copies of the same sound.
  if (name === 'foil' && loadingEntrance) return
  if (firstTouch && (name === 'foil' || name === 'peel')) {
    firstTouch.cue = name
    return
  }
  const audio = context
  if (!audio || document.hidden) return
  const waking = audio.state !== 'running'
  if (waking && !resuming) return
  const now = performance.now()
  if (now - (last.get(name) ?? -Infinity) < interval[name]) return
  last.set(name, now)
  latest = name
  // Align the snap with the edge-on moment of the 740ms card turn.
  const delay = name === 'flip' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 170 : 0
  void Promise.all([clips.get(name), resuming]).then(([buffer]) => {
    if (!buffer || audio !== context || audio.state !== 'running' || document.hidden) return
    const remaining = now + delay - performance.now()
    // WebKit can take a moment to open the output on a first tap.
    // Give only the latest action extra time, never an old scroll cue.
    const direct = name === 'foil' || name === 'flip' || name === 'peel' || name === 'press' || name === 'stamp'
    const canCatchUp = latest === name && (cue === 'unmute' || (waking && direct))
    const grace = canCatchUp ? 2500 : 300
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
