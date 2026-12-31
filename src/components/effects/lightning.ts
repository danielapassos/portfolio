import { durations } from './catalog'
import { seededNoise, smooth, surface, type Frame, type Paint } from './scene'
import { downpour, sky } from './weather'

type Point = { x: number, y: number }

// Perturb the leader at successively smaller scales. Keep the points so
// every offshoot starts on an existing conductor, even at a tight bend.
function leader(a: Point, b: Point, random: () => number, steps: number, points: Point[]) {
  if (!steps) {
    points.push(a)
    return
  }
  const along = .29 + random() * .42
  const across = (random() - .5) * (steps <= 3 ? .31 : .43)
  const dx = b.x - a.x, dy = b.y - a.y
  const mid = { x: a.x + dx * along - dy * across, y: a.y + dy * along + dx * across }
  leader(a, mid, random, steps - 1, points)
  leader(mid, b, random, steps - 1, points)
}

function glow(ctx: CanvasRenderingContext2D, point: Point, r: number, strength: number) {
  const { x, y } = point
  const shade = ctx.createRadialGradient(x, y, 0, x, y, r)
  shade.addColorStop(0, '#e4f5ff')
  shade.addColorStop(.27, '#b2c4ffca')
  shade.addColorStop(.68, '#807aff56')
  shade.addColorStop(1, '#434aff00')
  ctx.globalAlpha = strength
  ctx.fillStyle = shade
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
}

function strike({ width, height, card }: Frame, side: number, seed: number) {
  const random = seededNoise(seed)
  const start = { x: width * (.5 + side * .32), y: -.03 * height }
  const end = { x: width * .5 - side * card.width * .12, y: height * 1.05 }
  const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()]
  let channel: Point[] = []
  function branch(a: Point, b: Point, level: number) {
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    const points: Point[] = []
    leader(a, b, random, Math.max(1, Math.min(9, Math.ceil(Math.log2(length)))), points)
    points.push(b)
    // A tall phone has less lateral room for the main discharge.
    if (!level) {
      channel = points
      const spread = Math.min(1, width / height)
      for (const point of points) {
        const axis = a.x + (b.x - a.x) * (point.y - a.y) / (b.y - a.y)
        point.x = axis + (point.x - axis) * spread
      }
    }
    const count = level === 0 ? 21 : level === 1 ? 5 : 2
    for (let part = 0; part < (level ? 2 : 1); part++) {
      const first = part ? Math.floor(points.length * .69) : 0
      const last = !part && level ? Math.floor(points.length * .69) : points.length - 1
      const path = paths[Math.min(3, level + part)]
      path.moveTo(points[first].x, points[first].y)
      for (let j = first + 1; j <= last; j++) path.lineTo(points[j].x, points[j].y)
    }
    if (level >= 3 || length < 16) return
    const angle = Math.atan2(b.y - a.y, b.x - a.x)
    for (let i = 0; i < count; i++) {
      const root = points[Math.floor(points.length * (.04 + .88 * random()))]
      const direction = angle + (random() > .5 ? 1 : -1) * (.29 + random() * 1.04)
      const distance = length * (.065 + random() ** 2 * (level ? .49 : .38))
      branch(root, {
        x: root.x + distance * Math.cos(direction),
        y: root.y + distance * Math.sin(direction),
      }, level + 1)
    }
  }
  branch(start, end, 0)

  // Bake the diffuse light at lower resolution than the white-hot core.
  // This keeps the soft bloom cheap and leaves the fine filaments sharp.
  const ratio = Math.min(1.6, Math.sqrt(1450000 / (width * height)))
  const light = surface(Math.ceil(width * .25), Math.ceil(height * .25))
  light.scale(.25, .25)
  light.lineJoin = light.lineCap = 'round'
  light.save()
  light.globalCompositeOperation = 'lighter'
  // Cast only the blurred shadow onto the image. A wide solid outline
  // around the channel would interrupt the falloff of the scattered light.
  const shift = light.canvas.width + 96
  light.translate(-4 * shift, 0)
  light.shadowOffsetX = shift
  for (const [radius, color] of [[38, '#6c84e8aa'], [14, '#849ffac2'], [4, '#b2caffc8']] as const) {
    light.shadowColor = color
    light.shadowBlur = radius
    light.lineWidth = radius * 1.7
    light.stroke(paths[0])
    light.lineWidth = radius * .43
    light.stroke(paths[1])
  }
  light.restore()
  light.globalCompositeOperation = 'screen'
  glow(light, start, Math.min(width * .59, height * .7), 1)
  glow(light, end, Math.min(width * .4, height * .29), .74)
  const arc = surface(Math.ceil(width * ratio), Math.ceil(height * ratio))
  arc.scale(ratio, ratio)
  arc.drawImage(light.canvas, 0, 0, width, height)
  arc.lineJoin = arc.lineCap = 'round'
  for (const i of [3, 2, 1, 0]) {
    const pen = [2.35, 1.05, .65, .31][i] * Math.min(1.25, width / 1750 + .61)
    arc.strokeStyle = '#c8dcff4c'
    arc.lineWidth = 2.14 * pen
    arc.stroke(paths[i])
    arc.strokeStyle = '#fcffff'
    arc.lineWidth = pen
    arc.stroke(paths[i])
  }
  return { channel, image: arc.canvas }
}

export function lightning(ctx: CanvasRenderingContext2D): Paint {
  const clouds = sky(ctx, true)
  const shower = downpour(ctx, 430)
  let bolts: ReturnType<typeof strike>[] = []
  let geometry = ''
  return (age, frame) => {
    const { width, height, card } = frame
    const key = [width, height, card.width].join('/')
    if (key !== geometry) {
      bolts = [strike(frame, -1, 880), strike(frame, 1, 140)]
      geometry = key
    }
    const opacity = smooth(age / .13) * smooth((durations.lightning / 1000 - age) / .52)
    clouds(age, frame, opacity)
    if (!opacity) return
    // Two local pulses, with the second strike timed to the thunder.
    for (const [i, bolt] of bolts.entries()) {
      const t = age - (i ? .69 : .07)
      if (t < 0 || t > .97) continue
      const power = opacity * smooth(t / .088) * Math.exp(-3.25 * Math.max(0, t - .095))
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const reach = Math.min(1, t * 11)
      if (reach < 1) {
        const tip = bolt.channel.find(p => p.y >= height * reach)
        if (tip) glow(ctx, tip, Math.min(180, width * .28), power * .65)
      }
      ctx.globalAlpha = power ** .76 * smooth((.97 - t) / .32)
      const image = bolt.image
      if (reach > 0) ctx.drawImage(image, 0, 0, image.width, image.height * reach, 0, 0, width, height * reach)
      ctx.restore()
    }
    shower(age, frame, opacity * .6)
  }
}
