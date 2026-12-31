import { seededNoise, type Paint } from './scene'

const tau = 2 * Math.PI
const colors = {
  pink: ['#f21c71', '#ff64af'], gold: ['#e78400', '#ffce5b'],
  blue: ['#065aff', '#55acff'], violet: ['#8526e8', '#bf80ff'],
  coral: ['#ff4220', '#ff7652'], mint: ['#009b85', '#3df3c7'],
}

type Color = keyof typeof colors
type Shape = 'peony' | 'willow' | 'ring' | 'heart' | 'crackle'
type Shell = [number, number, number, number, number, number, Color, Color, Shape?]

// Seconds from the start of the recording, landscape x/y, portrait x/y,
// size and the two colours. Let the card occlude the launches in the middle.
const score: Shell[] = [
  [-.14, .18, .27, .23, .20, 1.05, 'pink', 'gold'],
  [-.06, .80, .72, .75, .79, .98, 'mint', 'blue'],
  [.10, .84, .27, .76, .19, 1.12, 'blue', 'violet'],
  [.12, .34, .14, .43, .72, .56, 'violet', 'pink', 'ring'],
  [.29, .16, .68, .16, .73, 1.05, 'gold', 'coral', 'willow'],
  [.31, .67, .14, .54, .28, .70, 'coral', 'pink'],
  [.39, .58, .13, .91, .66, .66, 'pink', 'gold', 'ring'],
  [.53, .06, .41, .06, .29, .53, 'mint', 'blue'],
  [.66, .50, .78, .50, .188, .76, 'pink', 'coral', 'heart'],
  [.72, .93, .53, .93, .32, .83, 'violet', 'blue', 'willow'],
  [.81, .26, .82, .35, .84, .85, 'blue', 'mint', 'ring'],
  [.88, .16, .27, .13, .15, .77, 'mint', 'gold'],
  [.99, .75, .78, .63, .69, .92, 'coral', 'gold'],
  [1.04, .86, .17, .85, .13, .72, 'gold', 'pink', 'ring'],
  [1.15, .10, .61, .06, .61, .68, 'violet', 'pink'],
  // The recording's finale lands at 1.29, 1.37, 1.42 and 1.56 seconds.
  [1.29, .22, .32, .26, .21, 1.22, 'blue', 'mint'],
  [1.30, .79, .67, .71, .75, 1.13, 'pink', 'violet'],
  [1.37, .84, .26, .77, .23, 1.26, 'gold', 'coral', 'willow'],
  [1.39, .38, .12, .05, .27, .67, 'coral', 'pink'],
  [1.42, .19, .74, .24, .79, 1.08, 'pink', 'gold'],
  [1.45, .51, .86, .48, .87, .79, 'mint', 'blue', 'ring'],
  [1.54, .66, .17, .88, .66, .77, 'violet', 'blue'],
  [1.56, .50, .12, .53, .13, 1.02, 'gold', 'pink', 'willow'],
  [1.59, .94, .53, .95, .31, .79, 'mint', 'blue'],
  [1.64, .06, .47, .06, .65, .79, 'coral', 'gold'],
  [1.76, .30, .73, .48, .66, .58, 'gold', 'mint', 'crackle'],
  [1.82, .71, .25, .71, .30, .48, 'pink', 'gold', 'crackle'],
  [1.89, .12, .20, .16, .12, .55, 'gold', 'pink', 'crackle'],
  [1.92, .87, .83, .89, .84, .50, 'blue', 'mint', 'crackle'],
]

function choreograph() {
  const random = seededNoise(2027)
  return score.map(([at, x, y, px, py, scale, main, accent, shape = 'peony']) => {
    const heart = shape === 'heart'
    const willow = shape === 'willow'
    const lifetime = Math.min(2.5 - at, willow || heart ? 1.12 : shape === 'crackle' ? .57 : .91)
    const layers = [main, accent].map((color, index) => {
      const count = Math.ceil((index ? 32 : 63) * scale)
      const rays = Array.from({ length: count }, (_, i) => {
        const a = (i + (heart ? 0 : .45 * random())) / count * tau
        const speed = shape === 'ring' ? .93 + .07 * random() : .64 + .42 * random()
        const dx = heart ? Math.sin(a) ** 3 : speed * Math.cos(a)
        const dy = heart
          ? -(13 * Math.cos(a) - 5 * Math.cos(a * 2) - 2 * Math.cos(a * 3) - Math.cos(a * 4) + 2) / 16
          : speed * Math.sin(a)
        return { dx, dy, phase: random() * tau }
      })
      return { color, rays, radius: index ? .5 : 1 }
    })
    return { at, x, y, px, py, scale, layers, lifetime, shape, gravity: willow ? .88 : heart ? .12 : .44 }
  })
}

// Keep the glow off the main drawing loop, especially on high-DPI phones.
function flare(color: string) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const ctx = sprite.getContext('2d')!
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, color)
  glow.addColorStop(.24, color + '80')
  glow.addColorStop(1, color + '00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 64, 64)
  return sprite
}

export function displayFireworks(ctx: CanvasRenderingContext2D): Paint {
  const shells = choreograph()
  const glows = new Map<string, HTMLCanvasElement>()
  function glow(color: string, x: number, y: number, radius: number, opacity: number) {
    if (!glows.has(color)) glows.set(color, flare(color))
    ctx.globalAlpha = opacity
    ctx.drawImage(glows.get(color)!, x - radius, y - radius, 2 * radius, 2 * radius)
  }

  return (age, { width, height, dark }) => {
    const portrait = width <= height || width < 760
    const radius = portrait ? Math.min(width * .38, height * .195) : Math.min(width * .22, height * .31, 380)
    const weight = portrait ? .83 : 1
    ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over'
    ctx.lineCap = 'round'

    for (const shell of shells) {
      const t = age - shell.at
      const { lifetime, shape, gravity } = shell
      if (t < -.38 || t >= lifetime) continue
      const x = width * (portrait ? shell.px : shell.x)
      const y = height * (portrait ? shell.py : shell.y)
      const r = shape === 'heart' ? height * (portrait ? .096 : .11) : radius * shell.scale
      const color = colors[shell.layers[0].color][+dark]
      if (t < 0) {
        // The rockets fan out from behind the card and slow before bursting.
        if (shape === 'crackle') continue
        const u = -t / .38
        for (let i = 0; i < 22; i++) {
          const k = u + i / 42
          if (k > 1) break
          const cx = x + (.5 * width - x) * k * k * .45
          const cy = y + (.94 * height - y) * k ** 1.6
          const size = i ? 2.2 - i * .08 : 3.5
          if (!i) glow(color, cx, cy, 15, .6)
          ctx.globalAlpha = (1 - i / 22) * (1 - k ** 5)
          ctx.fillStyle = color
          ctx.beginPath()
          ctx.arc(cx, cy, size * weight, 0, tau)
          ctx.fill()
        }
        continue
      }

      const fade = Math.min(1, (lifetime - t) / .34)
      if (t < .39) glow(color, x, y, r * .67, (1 - t / .39) * (dark ? .58 : .32))
      // The same drag curve drives every spark in a layer. Batch each trail
      // segment into one stroke and let gravity bend the fading tails.
      const drag = shape === 'crackle' ? 8 : 4.5
      const travel = (s: number) => 1 - Math.exp(-s * drag)
      const head = travel(t)
      const yHead = y + r * gravity * (t - head / drag)
      for (const layer of shell.layers) {
        const tint = colors[layer.color][+dark]
        const size = r * layer.radius
        const length = shape === 'willow' ? .44 : shape === 'heart' || shape === 'ring' ? .15 : .28
        ctx.strokeStyle = ctx.fillStyle = tint
        let from = head * size, top = yHead, lastTime = t
        for (let i = 0; i < 4; i++) {
          const u = Math.max(0, t - (i + 1) * length / 4)
          const f = travel(u)
          const to = f * size, bottom = y + r * gravity * (u - f / drag)
          // Pass the curve through the true midpoint of the trajectory.
          const mid = (u + lastTime) / 2
          const control = 2 * travel(mid) - (from / size + f) / 2
          const cy = y + r * gravity * (mid - control / drag)
          ctx.lineWidth = weight * (1.85 - .37 * i)
          ctx.globalAlpha = fade * (.78 - .22 * i)
          ctx.beginPath()
          for (const { dx, dy } of layer.rays) {
            ctx.moveTo(x + dx * from, top + dy * from)
            ctx.quadraticCurveTo(x + dx * size * control, cy + dy * size * control, x + dx * to, bottom + dy * to)
          }
          ctx.stroke()
          if (!u) break
          from = to
          top = bottom
          lastTime = u
        }

        if (shape === 'heart') {
          ctx.globalAlpha = .56 * fade
          ctx.lineWidth = 1.55 * weight
          ctx.beginPath()
          for (const { dx, dy } of layer.rays) ctx.lineTo(x + dx * head * size, yHead + dy * head * size)
          ctx.closePath()
          ctx.stroke()
        }
        for (let i = 0; i < layer.rays.length; i++) {
          const { dx, dy, phase } = layer.rays[i]
          const cx = x + dx * head * size, cy = yHead + dy * head * size
          const sparkle = .5 + .5 * Math.cos(phase + t * 17)
          const dot = weight * (1.2 + sparkle * 1.2)
          if (dark && i % 3 === 0) glow(tint, cx, cy, dot * 5, fade * .56)
          ctx.globalAlpha = fade * (.48 + sparkle * .52)
          ctx.fillStyle = dark && i % 4 === 0 ? '#fff9dc' : tint
          ctx.beginPath()
          ctx.arc(cx, cy, dot, 0, tau)
          ctx.fill()
          if (i % 6 === 0) {
            const ray = dot * (1 + sparkle * 2.4)
            ctx.fillRect(cx - ray, cy - .55, 2 * ray, 1.1)
            ctx.fillRect(cx - .55, cy - ray, 1.1, 2 * ray)
          }
        }
      }
    }
  }
}
