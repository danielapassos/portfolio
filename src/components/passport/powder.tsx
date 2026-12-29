'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { track } from '@/lib/analytics'
import styles from './passport.module.css'
import { prepareSnow, snowBrush, snowGust, snowTuft, type Point, type Relief } from './snowdrift'
import { seededNoise, smooth } from './snow-texture'

type Kind = 'card' | 'bio'
export type Brush = { at: (x: number, y: number) => void; lift: () => void; blow: () => void }
type Flake = Point & { vx: number; vy: number; life: number; size: number }
type Props = { kind: Kind; onClear?: () => void }

// A softly changing boundary interspersed with fine, loose grains.
// Generate the texture once at card resolution, independent of browser zoom.
function cardDust(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas
  const layer = ctx.createImageData(width, height)
  const random = seededNoise(42)
  for (let x = 0; x < width; x++) {
    const u = x / width
    const ripple = Math.cos(17 * u) * .019 + Math.sin(60 * u) * .009 + Math.cos(162 * u) * .004
    const top = .062 + u ** 4 * .305 + ripple + Math.cos(8 * u) * .021
    const base = .08 + (1 - u) ** 5 * .24 + u ** 5 * .08 - ripple - Math.sin(9 * u) * .023
    for (let y = 0; y < height; y++) {
      const v = y / height
      const edge = .014 * Math.cos(y / 24) + .005 * Math.sin(y / 5)
      const coverage = Math.max(top - v, v - 1 + base, .016 + edge - u, u - .976 - edge)
      const grain = random() + random() - 1
      const depth = coverage + grain * .061
      const scatter = Math.exp(Math.min(0, coverage * 20))
      const flake = random() < (scatter * .36 + .004)
      if (depth < -.02 && !flake) continue
      const index = (y * width + x) * 4
      const light = 242 + grain * 22 + random() * 8
      layer.data[index] = light - 2
      layer.data[index + 1] = light + 1
      layer.data[index + 2] = light + 6
      layer.data[index + 3] = flake ? 230 : Math.min((depth + .02) * 4100, 252)
    }
  }
  ctx.putImageData(layer, 0, 0)
  for (let i = 0; i < 920; i++) {
    const x = random() * width
    const y = random() * height
    const size = .5 + random() ** 4 * 2.65
    ctx.fillStyle = 'rgba(255,255,255,' + (.42 + random() * .55) + ')'
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.fill()
  }
}

function makeBrush(powder: HTMLCanvasElement, air: HTMLCanvasElement, onClear?: () => void, relief?: Relief) {
  const layer = powder.getContext('2d')
  const particles = air.getContext('2d')
  if (!layer || !particles) return
  const { width, height } = powder
  const bio = Boolean(relief)
  const radius = relief ? relief.unit * 1.3 : 74
  const brush = bio ? snowBrush(radius, seededNoise(303)) : undefined
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const tuft = snowTuft()
  const flakes: Flake[] = []
  const step = Math.max(1, Math.round(radius / 7))
  const swept = new Set<number>()
  let previous: Point | null = null
  let animation = 0
  let last = 0
  let moved = 0
  let cleared = false
  let restoring = false
  let gust: { start: number; draw: (progress: number) => void } | undefined
  const spacingX = bio ? 0 : (air.width - width) / 2
  const spacingY = bio ? 0 : (air.height - height) / 2
  if (bio) particles.setTransform(air.width / width, 0, 0, air.height / height, 0, 0)
  powder.style.opacity = '1'
  const points = relief?.points ?? []
  if (relief) layer.putImageData(relief.image, 0, 0)
  else cardDust(layer)
  let remaining = points
  layer.globalCompositeOperation = 'destination-out'

  const finish = () => {
    cleared = true
    powder.style.opacity = '0'
    onClear?.()
    track('snow_cleared')
  }

  const liftGrain = (x: number, y: number) => {
    if (flakes.length >= 650) return
    const cell = (Math.round(y / step) * width + Math.round(x / step)) * step
    if (swept.has(cell)) return
    flakes.push({
      x, y,
      vx: radius * (.05 + Math.random() * .22),
      vy: -radius * (.08 + Math.random() * .15),
      life: 10 + Math.random() * 13,
      size: radius * (.014 + Math.random() ** 3 * .062),
    })
  }

  const frame = (now: number) => {
    const dt = Math.max(0, Math.min((now - last) / 16.67, 2))
    last = now
    let opacity = 1
    if (gust) {
      const progress = Math.max(0, (now - gust.start) / 860)
      if (progress >= 1) { finish(); return }
      gust.draw(progress)
      opacity = 1 - smooth((progress - .68) / .32)
    }
    particles.clearRect(0, 0, width + 2 * spacingX, height + 2 * spacingY)
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i]
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.vy += .38 * dt
      f.vx *= .96 ** dt
      f.life -= dt
      if (f.life <= 0) { flakes.splice(i, 1); continue }
      particles.globalAlpha = opacity * Math.min(1, f.life / 10)
      particles.drawImage(tuft, f.x - f.size, f.y - f.size, f.size * 2, f.size * 2)
    }
    animation = flakes.length || gust !== undefined ? requestAnimationFrame(frame) : 0
  }

  const animate = () => {
    if (animation) return
    last = performance.now()
    animation = requestAnimationFrame(frame)
  }

  const blow = () => {
    if (cleared || gust !== undefined) return
    if (reduce || !relief) { finish(); return }
    const draw = snowGust(layer, relief, liftGrain)
    if (!draw) { finish(); return }
    gust = { start: performance.now(), draw }
    powder.parentElement?.setAttribute('data-clearing', '')
    animate()
  }

  // Sample the original snow on a coarse grid. Each covered cell only
  // releases flakes once, so moving back through a track doesn't make snow.
  const scatter = (x: number, y: number, dx: number, dy: number) => {
    if (!relief || reduce) return
    const left = Math.max(0, Math.ceil((x - radius) / step) * step)
    const top = Math.max(0, Math.ceil((y - radius) / step) * step)
    const force = Math.min(.25, 9 / Math.max(1, Math.hypot(dx, dy)))
    for (let row = top; row < Math.min(y + radius, height); row += step) {
      for (let col = left; col < Math.min(x + radius, width); col += step) {
        const i = row * width + col
        if (swept.has(i) || relief.image.data[i * 4 + 3] < 145) continue
        const u = (col - x) / radius
        const v = (row - y) / radius
        if (u * u + v * v > .58) continue
        swept.add(i)
        if (restoring || flakes.length >= 510 || Math.random() > .72) continue
        flakes.push({
          x: col + spacingX + (Math.random() - .5) * step, y: row + spacingY + (Math.random() - .5) * step,
          vx: dx * force + u * 12 + (Math.random() - .5) * 5,
          vy: dy * force * .55 + v * 9 - 3 - Math.random() * 7,
          size: radius * (.015 + Math.random() ** 4 * .071),
          life: 16 + Math.random() * 22,
        })
      }
    }
    if (flakes.length) animate()
  }

  const dab = (x: number, y: number, dx: number, dy: number) => {
    if (brush) {
      const r = radius * (.97 + Math.random() * .065)
      const left = Math.round(x - r)
      const top = Math.round(y - r)
      const side = Math.round(r * 2)
      layer.globalCompositeOperation = 'source-atop'
      layer.drawImage(brush.lip, left, top, side, side)
      layer.globalCompositeOperation = 'destination-out'
      layer.drawImage(brush.cut, left, top, side, side)
      scatter(x, y, dx, dy)
      // Count contact with the lettering, so repeated movements over the
      // same patch cannot accidentally wipe the whole sentence.
      remaining = remaining.filter(point => (x - point.x) ** 2 + (y - point.y) ** 2 > (.74 * radius) ** 2)
      return
    }
    const g = layer.createRadialGradient(x, y, radius * .58, x, y, radius)
    g.addColorStop(0, '#000')
    g.addColorStop(.7, 'rgba(0,0,0,.78)')
    g.addColorStop(1, 'transparent')
    layer.fillStyle = g
    layer.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
    // Crumble the outer edge for a less regular trail.
    layer.fillStyle = 'rgba(0,0,0,.52)'
    layer.beginPath()
    for (let i = 0; i < 32; i++) {
      const phi = Math.random() * Math.PI * 2
      const d = radius * (.75 + .22 * Math.random())
      const px = x + Math.cos(phi) * d
      const py = y + Math.sin(phi) * d
      const r = 1 + Math.random() * 3.6
      layer.moveTo(px + r, py)
      layer.arc(px, py, r, 0, 2 * Math.PI)
    }
    layer.fill()
  }

  const at = (u: number, v: number) => {
    if (cleared || gust !== undefined || u < 0 || u > 1 || v < 0 || v > 1) return
    const x = u * width
    const y = v * height
    const dx = previous ? x - previous.x : 0
    const dy = previous ? y - previous.y : 0
    const length = Math.hypot(dx, dy)
    if (previous && length < .7) return
    const steps = Math.max(1, Math.ceil(length / (radius * (bio ? .17 : .38))))
    for (let i = 1; i <= steps; i++) dab(x - dx + dx * i / steps, y - dy + dy * i / steps, dx, dy)
    moved += length
    previous = { x, y }
    if (!bio && !reduce && length > .7) {
      const speed = Math.min(10, length * .25) / length
      for (let i = 0; i < Math.min(18, length / 2) && flakes.length < 230; i++) {
        flakes.push({
          x: x + spacingX + (Math.random() - .5) * radius,
          y: y + spacingY + (Math.random() - .5) * radius,
          vx: dx * speed + (Math.random() - .5) * 10,
          vy: -5 - Math.random() * 5 + dy * speed * .7,
          life: 12 + Math.random() * 19,
          size: .7 + Math.random() * 2.8,
        })
      }
      animate()
    }
    if (bio ? remaining.length < points.length * .08 : moved > width * 2.3) blow()
  }

  return {
    at,
    blow,
    lift: () => { previous = null },
    get clearing() { return cleared || gust !== undefined },
    restore: (strokes: (Point | null)[]) => {
      restoring = true
      for (const point of strokes) {
        if (point) at(point.x, point.y)
        else previous = null
      }
      restoring = false
    },
    dispose: () => {
      cancelAnimationFrame(animation)
      powder.parentElement?.removeAttribute('data-clearing')
    },
  }
}

export const Powder = forwardRef<Brush, Props>(function Powder({ kind, onClear }, ref) {
  const powder = useRef<HTMLCanvasElement>(null)
  const air = useRef<HTMLCanvasElement>(null)
  const brush = useRef<ReturnType<typeof makeBrush>>()
  // Keep normalized strokes until the worker replaces the early, softer
  // preview. Null lifts the brush between swipes. Drop history once sharp.
  const pending = useRef<(Point | null)[] | null>([])
  const height = kind === 'card' ? 636 : 300

  useEffect(() => {
    const layer = powder.current
    const particles = air.current
    if (!layer || !particles) return
    let stopped = false
    let frame = 0
    let layout = ''
    let cancel: (() => void) | undefined
    function prepare() {
      if (stopped || !layer || !particles) return
      const bounds = layer.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      const key = [bounds.width, bounds.height, document.documentElement.dataset.theme].join('/')
      if (layout === key) return
      layout = key
      cancel?.()
      brush.current?.dispose()
      brush.current = undefined
      if (kind === 'card') {
        brush.current = makeBrush(layer, particles, onClear)
        return
      }
      pending.current ??= []
      const width = Math.min(2100, Math.round(bounds.width * 2))
      layer.width = width
      layer.height = Math.round(layer.width * bounds.height / bounds.width)
      cancel = prepareSnow(layer, result => {
        if (stopped) return
        if (!result) { onClear?.(); return }
        // Never interrupt a gust or repaint over an incomplete history.
        if (brush.current?.clearing || !pending.current) return
        brush.current?.dispose()
        layer.width = result.image.width
        layer.height = result.image.height
        // Keep the detailed relief at full resolution. The moving, soft
        // grains only need one sample per screen pixel.
        particles.width = Math.min(layer.width, Math.round(bounds.width * devicePixelRatio))
        particles.height = Math.min(layer.height, Math.round(bounds.height * devicePixelRatio))
        const active = makeBrush(layer, particles, onClear, result)
        if (!active) { onClear?.(); return }
        brush.current = active
        active.restore(pending.current)
        if (layer.width === width) pending.current = null
      })
    }
    function queue() {
      if (stopped) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(prepare)
    }
    const resize = new ResizeObserver(queue)
    const mode = new MutationObserver(queue)
    if (kind === 'bio') {
      document.fonts.ready.then(() => {
        if (stopped) return
        prepare()
        resize.observe(layer)
        mode.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
      })
    } else {
      prepare()
    }
    return () => {
      stopped = true
      cancel?.()
      cancelAnimationFrame(frame)
      resize.disconnect()
      mode.disconnect()
      brush.current?.dispose()
      brush.current = undefined
    }
  }, [kind, onClear])

  useImperativeHandle(ref, () => ({
    at: (x, y) => {
      brush.current?.at(x, y)
      if (kind === 'bio' && pending.current) {
        if (pending.current.length < 320) pending.current.push({ x, y })
        else if (brush.current) pending.current = null
      }
    },
    blow: () => { if (brush.current) brush.current.blow(); else onClear?.() },
    lift: () => {
      brush.current?.lift()
      if (pending.current?.at(-1)) pending.current.push(null)
    },
  }), [kind, onClear])

  return (
    <span aria-hidden className={styles.powder} data-layer={kind}>
      <canvas ref={powder} height={height} width="1080" />
      <canvas ref={air} className={styles.air} height={height + 180} width="1260" />
    </span>
  )
})
