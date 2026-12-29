import { print } from './print'
import { designs, width, type Design } from './designs'
import type { Reading } from './ticket'
import { bend, columns, points, rows, stride, stub, visibleFeed } from './ribbon'
import { renderer } from './renderer'
import { track } from '@/lib/analytics'
import { playMotion, playSound } from '@/lib/sounds'

const limit = (n: number, cap = 1) => Math.min(cap, Math.max(-cap, n))
const clamp = (n: number) => Math.min(1, Math.max(0, n))

// Integrate in short steps so a dropped frame or a flick on a 120 Hz display
// can't change how stiff the paper feels.
function spring(frequency: number, damping: number) {
  let value = 0
  let velocity = 0
  return {
    get value() { return value },
    get velocity() { return velocity },
    jump(to: number) { value = to; velocity = 0 },
    step(target: number, elapsed: number) {
      const steps = Math.ceil(elapsed * 150)
      for (let i = 0; i < steps; i++) {
        velocity += ((target - value) * frequency - 2 * damping * velocity) * frequency * elapsed / steps
        value += velocity * elapsed / steps
      }
      if (Math.abs(target - value) + Math.abs(velocity) < .001) {
        this.jump(target)
        return false
      }
      return true
    },
  }
}

export async function mountPaper(
  holder: HTMLElement, items: Reading[], design: Design, photo: HTMLCanvasElement | undefined,
  ready: (canvas: HTMLCanvasElement) => void,
) {
  const { rowTop, rowBottom, height, margin } = designs[design]
  const sheetRatio = height / width
  const surface = holder.querySelector('canvas')
  const links = Array.from(holder.querySelectorAll('a'))
  const paper = await print(holder, items, design, photo)
  if (!surface || !paper || !holder.isConnected) return
  ready(paper.canvas)
  const canvas = surface
  const layer = renderer(canvas, paper.canvas)
  if (!layer) return
  const sheet = layer

  const vertices = new Float32Array(points * stride)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const feed = spring(23, 1)
  const sway = spring(14, .76)
  const lift = spring(17, .72)
  const twist = spring(13, .72)
  const ripple = spring(14, .68)
  const pitch = (rowBottom - rowTop) / items.length / height
  let pageWidth = 0
  let frame = 0
  let last = 0
  let target = 0
  let visible = false
  let measure = true
  let resizeCanvas = true
  let focus = !!holder.querySelector('a:focus-visible')
  let hover = 0
  let drag: { x: number; y: number; id: number; side: number } | undefined
  let dx = 0
  let dy = 0
  let pulled = false
  const events = new AbortController()
  const signal = events.signal

  // Keep normal links for keyboard, touch and the browser's context menu.
  // Their centres and angles follow the very same rows that carry the ink.
  function positionLinks(travel: number) {
    links.forEach((link, i) => {
      const v = rowTop / height + pitch * (i + .5)
      const y = 1 - (1 - v) / travel
      const at = clamp(y) * rows
      const index = Math.min(rows - 1, Math.floor(at))
      const fraction = at - index
      const sample = (column: number, axis: number) => {
        const k = (index * (columns + 1) + column) * stride + axis
        return vertices[k] * (1 - fraction) + vertices[k + stride * (columns + 1)] * fraction
      }
      const center = columns / 2
      const z = sample(center, 2) * .14
      const x = sample(center, 0) * (1 + z) + margin / width
      const top = (sample(center, 1) - .8) * (1 + z) + .8 - .5 * sheetRatio * pitch
      const angle = Math.atan2(sample(columns, 1) - sample(0, 1), sample(columns, 0) - sample(0, 0))
      link.style.transform = `translate3d(${x * pageWidth}px,${top * pageWidth}px,0) rotate(${angle}rad)`
      link.style.pointerEvents = y < 0 ? 'none' : ''
    })
  }

  function paint(now: number) {
    frame = 0
    if (document.hidden) return
    if (measure) {
      // Check proximity and feed from the same position. During fast history
      // navigation a delayed intersection event can describe the previous page.
      const { top, height } = holder.getBoundingClientRect()
      const viewport = window.innerHeight
      measure = false
      if (top > viewport + 120) {
        if (visible) {
          visible = false
          reset()
          feed.jump(stub)
          last = 0
        }
        return
      }
      visible = true
      target = focus || motion.matches ? 1 : visibleFeed(top, height, viewport)
      // A deep link or restored scroll position should already be readable.
      if (!holder.hasAttribute('data-live')) feed.jump(target)
    }
    if (resizeCanvas) {
      pageWidth = holder.offsetWidth
      const resolution = Math.min(3, devicePixelRatio, 1150 / pageWidth)
      const width = Math.round(canvas.offsetWidth * resolution)
      const height = Math.round(canvas.offsetHeight * resolution)
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      resizeCanvas = false
    }
    const dt = last ? Math.min(.056, (now - last) / 1000) : 1 / 60
    last = now
    if (motion.matches || focus) feed.jump(1)
    const previous = feed.value
    let moving = feed.step(target, dt)
    const speed = limit(feed.velocity / 3)
    // Only advancing paper drives the motor. A restored page, a keyboard
    // jump to a link, or tugging on an already printed slip stays quiet.
    if (speed > .018) void playMotion('print', speed)
    if (target === 1 && previous < .994 && feed.value >= .994) playSound('cut')
    moving = ripple.step(speed * .44, dt) || moving
    moving = sway.step(dx + hover * .004 - speed * .013, dt) || moving
    moving = lift.step(limit(Math.abs(dx) * 1.6 - dy * 1.32 + Math.abs(speed) * .16, .86), dt) || moving
    moving = twist.step(limit(dx * 2.25 + hover * .028 - dy * (drag?.side ?? 0)), dt) || moving
    // The very top edge stays under the roller after the cutter sounds.
    const travel = feed.value * .981
    bend(vertices, {
      feed: travel,
      sway: sway.value, lift: lift.value, twist: twist.value, flutter: ripple.value,
    }, sheetRatio)
    sheet.draw(vertices, document.documentElement.dataset.theme === 'dark')
    positionLinks(travel)
    if (!holder.hasAttribute('data-live')) holder.dataset.live = ''
    if (moving) request()
    else last = 0
  }

  function request() {
    if (!frame && (visible || measure) && !document.hidden) frame = requestAnimationFrame(paint)
  }
  function scroll() {
    measure = true
    request()
  }
  function resize() {
    resizeCanvas = true
    scroll()
  }
  function reset() {
    drag = undefined
    hover = dx = dy = 0
    delete holder.dataset.held
    request()
  }
  function preference() {
    holder.toggleAttribute('data-still', motion.matches)
    if (motion.matches) {
      reset()
      for (const mode of [sway, lift, twist, ripple]) mode.jump(0)
    }
    scroll()
  }

  function press(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || motion.matches) return
    const rect = holder.getBoundingClientRect()
    const side = limit((event.clientX - rect.left) / rect.width * 2 - 1)
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId, side }
    pulled = false
  }
  function move(event: PointerEvent) {
    if (motion.matches || !event.isPrimary) return
    if (!drag) {
      if (event.pointerType !== 'mouse') return
      const rect = holder.getBoundingClientRect()
      hover = limit((event.clientX - rect.left) / rect.width * 2 - 1)
    } else if (drag.id === event.pointerId) {
      const x = event.clientX - drag.x
      const y = event.clientY - drag.y
      if (!pulled && Math.hypot(x, y) < 6) return
      if (!pulled) {
        pulled = true
        holder.setPointerCapture(event.pointerId)
        holder.dataset.held = ''
        track('receipt_pulled')
      }
      dx = Math.tanh(x / pageWidth * 3.4) * .23
      dy = Math.tanh(y / pageWidth * 3.4) * .35
    }
    request()
  }
  const size = new ResizeObserver(resize)
  const theme = new MutationObserver(request)

  function release() {
    events.abort()
    size.disconnect()
    theme.disconnect()
    cancelAnimationFrame(frame)
    sheet.release()
    delete holder.dataset.live
    delete holder.dataset.held
    delete holder.dataset.still
    links.forEach(link => link.removeAttribute('style'))
  }

  for (const [i, link] of links.entries()) {
    link.style.height = pitch * 100 + '%'
    link.style.width = (1 - 2 * margin / width) * 100 + '%'
    link.style.setProperty('--indent', paper.indent / width * 100 + 'cqw')
    link.style.setProperty('--underline', paper.underlines[i] * 100 + 'cqw')
  }
  canvas.addEventListener('webglcontextlost', release, { signal, once: true })
  document.addEventListener('visibilitychange', scroll, { signal })
  window.addEventListener('scroll', scroll, { passive: true, signal })
  window.addEventListener('resize', resize, { signal })
  motion.addEventListener('change', preference, { signal })
  holder.addEventListener('pointerdown', press, { signal })
  holder.addEventListener('pointermove', move, { signal })
  holder.addEventListener('pointerleave', () => { if (!pulled) reset() }, { signal })
  holder.addEventListener('pointerup', reset, { signal })
  holder.addEventListener('pointercancel', reset, { signal })
  holder.addEventListener('lostpointercapture', event => {
    // A touch may move capture from a printed link to the whole sheet.
    if (event.target === holder) reset()
  }, { signal })
  holder.addEventListener('click', e => {
    if (pulled && e.detail) e.preventDefault()
    pulled = false
  }, { capture: true, signal })
  holder.addEventListener('focusin', event => {
    if (!(event.target instanceof HTMLElement && event.target.matches(':focus-visible'))) return
    focus = true
    scroll()
  }, { signal })
  holder.addEventListener('focusout', () => { focus = false; scroll() }, { signal })

  preference()
  size.observe(holder)
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  resize()
  return release
}
