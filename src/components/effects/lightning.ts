import { seededNoise, smooth, type Frame, type Paint } from './scene'

type Point = { x: number, y: number }

function fork(from: Point, to: Point, random: () => number, steps: number): Point[] {
  if (!steps) return [from]
  const dx = to.x - from.x, dy = to.y - from.y
  const k = (random() - .5) * .44
  const mid = { x: from.x + dx * .5 - dy * k, y: from.y + dy * .5 + dx * k }
  return fork(from, mid, random, steps - 1).concat(fork(mid, to, random, steps - 1))
}

function strike({ width, height, card }: Frame, side: number, seed: number) {
  const random = seededNoise(seed)
  const x = side < 0 ? card.left : card.left + card.width
  const origin = { x: width * (.5 + side * (card.left < 90 ? .16 : .37)), y: -8 }
  const end = { x: x - side * 12, y: card.top + Math.min(32, card.height * .14) }
  const trunk = new Path2D(), branches = new Path2D(), veins = new Path2D()
  function arc(path: Path2D, a: Point, b: Point, level: number) {
    const points = fork(a, b, random, 7 - 2 * level)
    path.moveTo(a.x, a.y)
    for (const pt of points) path.lineTo(pt.x, pt.y)
    path.lineTo(b.x, b.y)
    if (level === 2) return
    const length = Math.hypot(a.x - b.x, a.y - b.y)
    for (let i = 0; i < (level ? 4 : 13); i++) {
      const root = points[Math.floor(random() * points.length)]
      const amount = length * (.08 + .42 * random())
      const dx = (random() < .5 ? -1 : 1) * (.2 + .74 * random())
      arc(level ? veins : branches, root, {
        x: root.x + dx * amount, y: root.y + (.36 + random()) * amount,
      }, level + 1)
    }
  }
  arc(trunk, origin, end, 0)
  const exit = { x: end.x, y: card.top + card.height - 18 }
  arc(branches, exit, { x: width * (.5 + side * .28), y: height + 5 }, 1)
  return { trunk, branches, veins, origin, end, exit }
}

export function lightning(ctx: CanvasRenderingContext2D): Paint {
  let bolts: ReturnType<typeof strike>[] = []
  let geometry = ''
  return (age, frame) => {
    const { width, height, dark, card } = frame
    const key = [width, height, card.left, card.top, card.width].join('/')
    if (key !== geometry) {
      bolts = [strike(frame, -1, 880), strike(frame, 1, 140), strike(frame, -1, 234)]
      geometry = key
    }
    const tint = dark ? '#688aff' : '#6f65dd'
    const hot = dark ? '#edfcff' : '#3038ab'
    ctx.lineCap = ctx.lineJoin = 'round'
    function halo(point: Point, r: number, opacity: number) {
      const shade = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, r)
      shade.addColorStop(0, tint)
      shade.addColorStop(1, tint + '00')
      ctx.globalAlpha = opacity
      ctx.fillStyle = shade
      ctx.fillRect(point.x - r, point.y - r, 2 * r, 2 * r)
    }
    // The thunder follows the first channel and peaks with the second.
    // Keep the light near the forks so the entire page never strobes.
    for (const [i, bolt] of bolts.entries()) {
      const t = age - [0, .69, .83][i]
      if (t < 0) continue
      const power = (.24 + .76 * smooth(t / .065)) * Math.exp(-2.7 * t) * smooth((1.8 - age) / .34)
      const strength = power * (i === 2 ? .56 : 1)
      halo(bolt.origin, Math.min(540, height * .7), strength * .48)
      halo(bolt.end, 160, strength * .54)
      halo(bolt.exit, 142, strength * .34)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, width, height * Math.min(1, .26 + t * 10))
      ctx.clip()
      const line = (path: Path2D, width: number, opacity: number, color: string) => {
        ctx.globalAlpha = strength * opacity
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke(path)
      }
      line(bolt.trunk, 26, .09, tint)
      line(bolt.trunk, 10, .28, tint)
      line(bolt.branches, 4, .23, tint)
      line(bolt.veins, .7, .66, tint)
      line(bolt.branches, 1.05, .92, hot)
      line(bolt.trunk, 4.2, .86, dark ? '#86bfff' : tint)
      line(bolt.trunk, 2.15, 1, hot)
      line(bolt.trunk, 1, .98, '#fff')
      ctx.restore()
    }
  }
}
