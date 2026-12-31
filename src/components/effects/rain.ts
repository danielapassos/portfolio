import { durations } from './catalog'
import { seededNoise, smooth, type Paint } from './scene'
import { downpour, sky, weatherImage } from './weather'

export function rain(ctx: CanvasRenderingContext2D): Paint {
  const random = seededNoise(852)
  const clouds = sky(ctx, false)
  const beads = weatherImage('beads')
  const shower = downpour(ctx, 1250)
  const glass = Array.from({ length: 1860 }, (_, i) => ({
    x: random(), y: random(), at: random() * 2.35 - .95, size: 1.7 + random() ** 7 * 14,
    light: .44 + random() * .56, shape: i % 4,
  }))
  const rivulets = Array.from({ length: 23 }, (_, i) => ({
    x: (i + random()) / 23, y: random() * .81 - .08, at: -.29 + random() * 2.28,
    size: 10 + random() ** 1.5 * 20, speed: .36 + random() * .62, shape: i % 4 + 4,
  }))
  const impacts = Array.from({ length: 95 }, () => ({
    x: random(), at: random() * 2.3, force: .4 + random() * .66,
  }))

  function bead(shape: number, x: number, y: number, w: number, h: number) {
    ctx.drawImage(beads, shape * 72, 0, 72, 72, x - w / 2, y - h / 2, w, h)
  }
  return (age, frame) => {
    const { width, height, card } = frame
    const opacity = smooth(age / .16) * smooth((durations.rain / 1000 - age) / .48)
    clouds(age, frame, opacity)
    if (!opacity) return
    const unit = Math.min(1.25, Math.sqrt(width * height / 490000))
    shower(age, frame, opacity)
    if (!beads.naturalWidth) return

    // Larger drops that hit the top edge break up into a fan of spray.
    for (const drop of impacts) {
      const t = age - drop.at
      if (t < 0 || t > .28) continue
      const x = card.left + 12 + drop.x * (card.width - 24)
      ctx.globalAlpha = opacity * (1 - t / .28)
      for (let i = -2; i <= 2; i++) {
        const v = (163 - Math.abs(i) * 26) * drop.force
        const y = card.top + t * (725 * t - v)
        if (y < card.top + 2) bead(2 + i, x + i * 49 * t, y, 2 + Math.abs(i), 4)
      }
    }

    // The glass stays in focus while the storm moves past it.
    const count = Math.min(glass.length, Math.ceil(330 + width * height / 610))
    for (let i = 0; i < count; i++) {
      const d = glass[i]
      const t = age - d.at
      if (t < 0) continue
      const size = d.size * unit * smooth(t / .066)
      ctx.globalAlpha = opacity * d.light
      bead(d.shape, width * d.x, height * d.y + size ** 2 * .012 * t, size, size * (1 + size * .014))
    }

    // A bead gathers water, breaks free and accelerates towards its terminal
    // speed. Sample the same curved path behind it for the wet track.
    for (const d of rivulets) {
      const t = age - d.at
      if (t < 0) continue
      const slide = Math.max(0, t - .18)
      const travel = height * d.speed * slide * slide / (slide + .53)
      const bottom = height * d.y + travel
      const length = Math.min(travel, d.size * 8)
      if (bottom - length > height || bottom < -40) continue
      const size = d.size * unit * (.56 + .44 * smooth(t / .29))
      const path = (y: number) => width * d.x + Math.sin(y / 37 + d.at) * 2.6 + Math.sin(y / 11 + d.size) * .72
      if (length > 0) {
        const trail = new Path2D()
        for (let i = 0; i <= 18; i++) {
          const y = bottom - length * i / 18
          trail.lineTo(path(y), y)
        }
        ctx.globalAlpha = opacity
        ctx.lineCap = 'round'
        for (const [index, ink] of ['#0b203c', '#f3faff'].entries()) {
          const fade = ctx.createLinearGradient(0, bottom - length, 0, bottom)
          fade.addColorStop(0, ink + '00')
          fade.addColorStop(.69, ink + '20')
          fade.addColorStop(1, ink + '64')
          ctx.strokeStyle = fade
          ctx.lineWidth = size * (index ? .24 : .36)
          ctx.stroke(trail)
        }
        // Anchor these beads to the glass, so they stay put as the head moves.
        const interval = d.size * .43
        for (let i = Math.ceil((bottom - length) / interval); i * interval < bottom; i++) {
          const y = i * interval
          const w = size * (.12 + .08 * Math.sin(d.at * i))
          ctx.globalAlpha = opacity * .71 * (1 - (bottom - y) / length)
          bead(Math.abs(i) % 4, path(y) + Math.sin(i * 5) * size * .19, y, w, w * 1.62)
        }
      }
      ctx.globalAlpha = opacity * smooth(t / .082)
      bead(d.shape, path(bottom), bottom, size, size * (1.04 + d.speed * smooth(slide / .26)))
    }
  }
}
