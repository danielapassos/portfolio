import { durations, impressions, type Effect } from './catalog'
import type { Paint } from './scene'

// Fetch only the scene selected for this build.
const scenes = {
  fireworks: () => import('./fireworks').then(m => m.displayFireworks),
  lightning: () => import('./lightning').then(m => m.lightning),
  rain: () => import('./rain').then(m => m.rain),
  emoji: () => import('./emoji').then(m => m.emoji),
  postmarks: () => import('./postmarks').then(m => m.postmarks),
}
type Soundtrack = (name: Effect, start: number, end: number, hits: number[]) => () => void

// Use a positioned, isolated host. The card is optional on other websites.
export function play(name: Effect, host: HTMLElement, card?: HTMLElement, audio?: Soundtrack) {
  const hits = name === 'postmarks' ? impressions : [0]
  const sync = (start: number, end: number) => audio?.(name, start, end, hits)
  const duration = durations[name]

  function join(flight: Animation | undefined, ownsFlight: boolean) {
    if (!flight) return
    let disposed = false
    let quiet: (() => void) | undefined
    void flight.ready.then(() => {
      if (disposed || flight.playState !== 'running' || flight.startTime === null) return
      const start = Number(flight.startTime)
      if (start + duration <= performance.now()) return
      quiet = sync(start, start + duration)
      if (quiet) void flight.finished.then(quiet, quiet)
    }, () => { /* Cancelled before the first frame. */ })
    return () => {
      disposed = true
      quiet?.()
      if (ownsFlight) flight.cancel()
    }
  }
  if (name === 'tunnel' && document.getElementById('tunnel-arrival')?.dataset.played) {
    // The initial HTML owns the reveal. React can remount the audio listener
    // in development without interrupting or replaying that animation.
    return join(document.querySelector('#tunnel-host > [data-effect]')?.getAnimations()[0], false)
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let cancelled = false
  let finish: (() => void) | undefined
  async function load() {
    if (document.hidden || reduced.matches) return
    const scene = await (name === 'tunnel' ? import('./tunnel') : scenes[name]())
    if (cancelled || document.hidden || reduced.matches || !host.isConnected) return
    const rect = host.getBoundingClientRect()
    if (rect.bottom < innerHeight / 2 || rect.top >= innerHeight) return
    finish = typeof scene === 'function'
      ? animate(scene, name, host, card, sync)
      : join(scene.lightTunnel(duration, card), true)
  }
  void load().catch(() => { /* An unavailable scene must leave the ID usable. */ })
  return () => {
    cancelled = true
    finish?.()
  }
}

function animate(
  create: (ctx: CanvasRenderingContext2D) => Paint,
  name: Effect, host: HTMLElement, card: HTMLElement | undefined,
  sync: (start: number, end: number) => (() => void) | undefined,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const duration = durations[name]
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const paint = create(ctx)
  canvas.dataset.effect = name
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, {
    position: 'absolute', inset: '0', width: '100%', height: '100%',
    zIndex: '-1', pointerEvents: 'none',
  })
  host.appendChild(canvas)

  const start = performance.now()
  const end = start + duration
  const quiet = sync(start, end)
  let frame = 0
  let stopped = false
  const timeout = window.setTimeout(stop, duration)

  function stop() {
    if (stopped) return
    stopped = true
    window.clearTimeout(timeout)
    cancelAnimationFrame(frame)
    window.removeEventListener('pagehide', stop)
    document.removeEventListener('visibilitychange', stop)
    document.removeEventListener('keydown', escape)
    reduced.removeEventListener('change', stop)
    quiet?.()
    canvas.remove()
  }
  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape') stop()
  }
  function draw(now: number) {
    const width = canvas.clientWidth, height = canvas.clientHeight
    const bounds = host.getBoundingClientRect()
    if (now >= end || !width || !height || !ctx) return stop()
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) return stop()

    // Cap the backing store at 2.5 megapixels on Retina screens.
    const ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2500000 / (width * height)))
    const w = Math.round(width * ratio), h = Math.round(height * ratio)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    ctx.setTransform(w / width, 0, 0, h / height, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    paint(Math.max(0, now - start) / 1000, {
      width, height, dark: document.documentElement.dataset.theme === 'dark',
      card: card ? {
        left: card.offsetLeft, top: card.offsetTop, width: card.offsetWidth, height: card.offsetHeight,
      } : { left: width * .35, top: height * .43, width: width * .3, height: height * .14 },
    })
    ctx.restore()
    frame = requestAnimationFrame(draw)
  }

  reduced.addEventListener('change', stop)
  document.addEventListener('keydown', escape)
  document.addEventListener('visibilitychange', stop)
  window.addEventListener('pagehide', stop)
  draw(start)
  return stop
}
