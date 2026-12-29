import { seededNoise, shadeSnow, smooth, type Line, type Surface } from './snow-texture'

export type Point = { x: number; y: number }
export type Relief = { points: Point[]; image: ImageData; unit: number }

// Paint the actual glyphs at their laid-out positions. A DOM range accounts for
// kerning, nested links and line breaks, including a wrapped team name on phones.
function letterMask(canvas: HTMLCanvasElement, root: HTMLElement, width: number, height: number) {
  const bounds = canvas.getBoundingClientRect()
  const scale = width / bounds.width
  const glyphs = document.createElement('canvas')
  glyphs.width = width
  glyphs.height = height
  const ink = glyphs.getContext('2d')
  if (!ink) return
  const points: Point[] = []
  const lines: Line[] = []
  ink.scale(scale, scale)
  ink.lineJoin = 'round'
  const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const range = new Range()
  let node
  while ((node = nodes.nextNode())) {
    const parent = node.parentElement
    const value = node.textContent ?? ''
    if (!parent || parent.closest('h1 [aria-hidden="true"]')) continue
    const style = getComputedStyle(parent)
    ink.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    const size = parseFloat(style.fontSize)
    const metrics = ink.measureText('M')
    const baseline = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2 || size * .36
    ink.lineWidth = size * .022
    for (let i = 0; i < value.length; i++) {
      if (value[i] === ' ') continue
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const rect = range.getBoundingClientRect()
      const x = rect.left - bounds.left
      const y = rect.top - bounds.top + rect.height / 2
      const center = y * scale
      const line = lines[lines.length - 1]
      if (line && Math.abs(center - line.y) < size * scale / 2) {
        line.left = Math.min(line.left, x * scale)
        line.right = Math.max(line.right, (x + rect.width) * scale)
      } else {
        lines.push({ left: x * scale, right: (x + rect.width) * scale, y: center })
      }
      ink.strokeText(value[i], x, y + baseline)
      ink.fillText(value[i], x, y + baseline)
      for (const dy of [-.19, .19]) {
        points.push({ x: (x + rect.width / 2) * scale, y: (y + size * dy) * scale })
      }
    }
  }
  return { mask: ink.getImageData(0, 0, width, height).data, points, lines }
}

// Only the most recent size and theme for this heading are kept. The
// original pixels stay untouched when the visible layer is brushed away.
const textures = new WeakMap<HTMLElement, { key: string; relief: Relief }>()

export function prepareSnow(canvas: HTMLCanvasElement, ready: (result?: Relief) => void) {
  const root = canvas.closest('section')?.querySelector('h1')
  const { width, height } = canvas
  const scale = width / canvas.getBoundingClientRect().width
  if (!root) { ready(); return }
  // The same heading can be a fraction of a pixel higher after scrolling.
  // Reuse its local geometry without measuring or drawing every glyph again.
  const unit = parseFloat(getComputedStyle(root).fontSize) * scale
  const dark = document.documentElement.dataset.theme === 'dark'
  const key = JSON.stringify([width, height, dark, unit, root.clientWidth, root.textContent])
  const cached = textures.get(root)
  if (cached?.key === key) { ready(cached.relief); return }

  const letters = letterMask(canvas, root, width, height)
  if (!letters?.points.length) { ready(); return }
  const { points, mask, lines } = letters
  const input: Surface = { width, height, mask, dark, lines, unit }
  // A direct link to About or a fast scroll can beat the worker. In that
  // case paint a lighter first pass that can be brushed away immediately.
  let worker: Worker | undefined
  let stopped = false
  const preview = new IntersectionObserver(([entry]) => {
    if (stopped || !entry.isIntersecting) return
    preview.disconnect()
    const divisor = width < 1000 ? 3 : 4
    const w = Math.round(width / divisor)
    const h = Math.round(height / divisor)
    const small = letterMask(canvas, root, w, h)
    if (!small?.points.length) return
    const size = unit * w / width
    const image = shadeSnow({ ...small, width: w, height: h, unit: size, dark })
    ready({ points: small.points, image, unit: size })
  }, { rootMargin: '120px' })

  function cancel() {
    stopped = true
    preview.disconnect()
    worker?.terminate()
  }
  const finish = (image: ImageData) => {
    if (stopped) return
    cancel()
    const relief = { points, image, unit }
    textures.set(root, { key, relief })
    ready(relief)
  }
  try {
    worker = new Worker(new URL('./snow-worker.ts', import.meta.url))
    worker.onmessage = (event: MessageEvent<ImageData>) => finish(event.data)
    worker.onerror = event => {
      event.preventDefault()
      finish(shadeSnow(input))
    }
    worker.onmessageerror = () => finish(shadeSnow(input))
    worker.postMessage(input)
    preview.observe(root)
    return cancel
  } catch {
    // A synchronous fallback covers restrictive CSPs and older WebViews.
    finish(shadeSnow(input))
  }
}

// Pre-render a ragged fingertip with a lip of displaced snow. Drawing the lip
// source-atop keeps it on the remaining powder, even as brush strokes overlap.
export function snowBrush(radius: number, random: () => number) {
  const cut = document.createElement('canvas')
  const lip = document.createElement('canvas')
  const side = Math.ceil(radius * 2)
  cut.width = cut.height = lip.width = lip.height = side
  const erase = cut.getContext('2d')
  const rim = lip.getContext('2d')
  if (!erase || !rim) return
  const alpha = erase.createImageData(side, side)
  const grains = rim.createImageData(side, side)
  const dark = document.documentElement.dataset.theme === 'dark'
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const p = (y * side + x) * 4
      const u = x / radius - 1
      const v = y / radius - 1
      const distance = Math.sqrt(u * u + v * v)
      if (distance < .54) { alpha.data[p + 3] = 255; continue }
      if (distance > 1.02) continue
      const angle = Math.atan2(v, u)
      const grain = random() + random() - 1
      const uneven = .016 * Math.sin(angle * 7) + .009 * Math.sin(angle * 19) + .006 * Math.cos(angle * 36)
      const d = distance + grain * .043 + uneven
      alpha.data[p + 3] = 255 * smooth((.778 - d) * 8)
      // The upper edge of the furrow falls in shadow. The bottom catches
      // light, with a broken crest of white just outside the cleared area.
      const crest = smooth((d - .67) * 6.5) * smooth((.99 - d) * 7)
      const slope = (v + u * .46) * (.838 - d)
      const shade = Math.min(1, Math.max(-.38, .53 - .6 * crest - slope * 7))
      const base = (dark ? 156 : 255) + grain * 49 - shade * (dark ? 124 : 72)
      grains.data[p] = base - (dark ? 24 : 5)
      grains.data[p + 1] = base - (dark ? 11 : 2)
      grains.data[p + 2] = base + 3
      grains.data[p + 3] = 220 * smooth((.987 - d + uneven) * 7) * smooth((d - .64) * 11)
    }
  }
  erase.putImageData(alpha, 0, 0)
  rim.putImageData(grains, 0, 0)
  return { cut, lip }
}

// Each patch of powder lifts at a slightly different time. Interpolate
// a small mask over the full-resolution snow, leaving brush tracks intact.
export function snowGust(layer: CanvasRenderingContext2D, { image, unit }: Relief, lift: (x: number, y: number) => void) {
  const { width, height } = image
  const w = Math.min(256, Math.ceil(width / 6))
  const h = Math.min(192, Math.ceil(height / 6))
  const mask = document.createElement('canvas')
  mask.width = w
  mask.height = h
  const ctx = mask.getContext('2d')
  if (!ctx) return
  const frame = ctx.createImageData(w, h)
  const delay = new Float32Array(w * h)
  const remaining = new Float32Array(w * h).fill(1)
  const random = seededNoise(42)
  const chance = Math.min(2400, 7 * width * height / (unit * unit)) / delay.length
  for (let y = 0; y < h; y++) {
    const v = (y + .5) / h
    for (let x = 0; x < w; x++) {
      const u = (x + .5) / w
      const ripple = .058 * Math.sin(10 * v + 4 * u) + .028 * Math.cos(29 * v - 11 * u)
        + .014 * Math.sin(52 * v + 24 * u) + .028 * (random() - .5)
      delay[y * w + x] = Math.max(0, Math.min(.56, .04 + .38 * u + .14 * (1 - v) + ripple))
    }
  }
  return (progress: number) => {
    for (let i = 0; i < delay.length; i++) {
      if (progress <= delay[i] || remaining[i] === 0) continue
      const next = 1 - smooth((progress - delay[i]) / .33)
      if (remaining[i] > .65 && next <= .65 && random() < chance) {
        const x = Math.floor((i % w + random()) * width / w)
        const y = Math.floor((Math.floor(i / w) + random()) * height / h)
        if (image.data[(y * width + x) * 4 + 3] > random() * 255) lift(x, y)
      }
      // Erase only the change since the last frame. The fade follows
      // elapsed time even on high refresh rate screens or after a stall.
      frame.data[i * 4 + 3] = 255 * (1 - next / remaining[i])
      remaining[i] = next
    }
    ctx.putImageData(frame, 0, 0)
    layer.drawImage(mask, 0, 0, width, height)
  }
}

// Bake the shading into each sprite. The nearest flakes are out of focus.
export function snowTuft(soft = false) {
  const tuft = document.createElement('canvas')
  tuft.width = tuft.height = 32
  const ctx = tuft.getContext('2d')
  if (ctx) {
    if (soft) {
      const haze = ctx.createRadialGradient(14, 13, 0, 16, 16, 16)
      haze.addColorStop(0, '#d5e1ede0')
      haze.addColorStop(.28, '#cbd9e7ac')
      haze.addColorStop(.58, '#bed0e05a')
      haze.addColorStop(1, '#b9cce000')
      ctx.fillStyle = haze
      ctx.fillRect(0, 0, 32, 32)
      return tuft
    }
    const light = ctx.createLinearGradient(9, 9, 17, 25)
    light.addColorStop(0, '#fff')
    light.addColorStop(.48, '#f8fbff')
    light.addColorStop(1, '#bfcedf')
    ctx.shadowColor = '#6483a6a8'
    ctx.shadowOffsetY = 2
    ctx.shadowBlur = 5
    ctx.fillStyle = light
    ctx.beginPath()
    for (const [x, y, r] of [[10, 14, 7], [17, 11, 8], [21, 16, 7], [14, 19, 6]]) {
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, 2 * Math.PI)
    }
    ctx.fill()
  }
  return tuft
}
