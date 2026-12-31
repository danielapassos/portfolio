import { seededNoise, smooth, type Paint } from './scene'

export function rain(ctx: CanvasRenderingContext2D): Paint {
  const random = seededNoise(852)
  const drops = Array.from({ length: 640 }, () => ({
    x: random(), ground: .78 + .23 * random(), cycle: .52 + .63 * random(),
    phase: random(), length: 8 + 24 * random(), wind: .09 + .06 * random(),
    width: .55 + .93 * random(), spread: 4 + random() * 15, depth: random(),
  }))

  return (age, { width, height, card, dark }) => {
    const opacity = smooth(age / .14) * smooth((2.8 - age) / .47)
    const count = Math.min(drops.length, Math.ceil(width * height / 2030) + 125)
    const ink = dark ? '#95d8ff' : '#216c9d'
    const air = ctx.createLinearGradient(0, 0, 0, height)
    air.addColorStop(0, dark ? '#255d87' : '#7fc2ec')
    air.addColorStop(.8, dark ? '#224b7c00' : '#daedff00')
    air.addColorStop(1, dark ? '#316798' : '#83c9d8')
    ctx.globalAlpha = opacity * .34
    ctx.fillStyle = air
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = ctx.fillStyle = ink
    ctx.lineCap = 'round'

    for (let i = 0; i < count; i++) {
      const d = drops[i]
      const slope = d.wind
      const start = d.x * (width + height * slope)
      const onCard = start - slope * card.top
      const hit = d.depth > .28 && onCard >= card.left + 6 && onCard < card.left + card.width - 6
      const floor = hit ? card.top : d.ground * height
      const time = (age + d.phase * d.cycle) % d.cycle
      const contact = (floor + d.length) / height * (d.cycle - .26)
      ctx.globalAlpha = opacity * (.22 + d.depth * .62)
      ctx.lineWidth = d.width
      if (time < contact) {
        const y = (floor + d.length) * time / contact - d.length
        const x = start - slope * y
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + slope * d.length, y - d.length)
        ctx.stroke()
        continue
      }
      const t = (time - contact) / .26
      if (t >= 1) continue
      const x = start - slope * floor
      ctx.globalAlpha *= 1 - t * t
      if (hit) {
        // Split on the actual upper edge of the ID and fall back under gravity.
        for (const dir of [-1, 1]) {
          const hop = (dir === 1 ? 2.8 : 4) * d.spread * t * (1 - t)
          ctx.beginPath()
          ctx.arc(x + dir * t * d.spread, floor - hop, 1.5 * d.width, 0, 2 * Math.PI)
          ctx.fill()
        }
      } else {
        ctx.beginPath()
        ctx.ellipse(x, floor, t * d.spread, .24 * t * d.spread, 0, 0, Math.PI * 2)
        ctx.stroke()
        if (t > .45) {
          ctx.globalAlpha *= .65
          ctx.beginPath()
          ctx.ellipse(x, floor, (t - .45) * d.spread, .24 * (t - .45) * d.spread, 0, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
    }
  }
}
