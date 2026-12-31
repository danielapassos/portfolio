import { impressions } from './catalog'
import { seededNoise, smooth, surface, type Paint } from './scene'

const cities = [
  ['rio', 'GIG', -.24], ['vilnius', 'VNO', .18],
  ['tokyo', 'HND', -.13], ['lisboa', 'LIS', .29],
  ['new-york', 'JFK', .11], ['san-francisco', 'SFO', -.2],
] as const

function cancellation(code: string, i: number, dark: boolean) {
  const pen = surface(520, 220)
  const noise = seededNoise(i + 92)
  pen.translate(115, 110)
  pen.strokeStyle = pen.fillStyle = i % 3 === 1
    ? (dark ? '#ff6570' : '#cb3240') : (dark ? '#719aef' : '#2551a0')
  for (const r of [94, 82]) {
    pen.lineWidth = r === 94 ? 8 : 3
    pen.beginPath()
    pen.arc(0, 0, r, 0, 2 * Math.PI)
    pen.stroke()
  }
  pen.textAlign = 'center'
  pen.font = 'bold 52px monospace'
  pen.fillText(code, 0, 17)
  pen.font = 'bold 22px monospace'
  pen.fillText('AIR', 0, -37)
  pen.fillText('MAIL', 0, 54)
  pen.lineWidth = 6
  for (let y = -57; y < 58; y += 28) {
    pen.beginPath()
    pen.moveTo(110, y)
    for (let x = 110; x < 360; x += 86) {
      pen.bezierCurveTo(x + 31, y - 26, x + 55, y + 26, x + 86, y)
    }
    pen.stroke()
  }
  // Break up the ink once, before the impression lands.
  for (let k = 0; k < 4400; k++) {
    pen.clearRect(noise() * 520 - 110, noise() * 220 - 110, noise() * 5, noise() * 4)
  }
  return pen.canvas
}

export function postmarks(ctx: CanvasRenderingContext2D): Paint {
  const marks = cities.map(([city, code, rotation], i) => {
    const art = new Image()
    art.src = '/stamps/' + city + '.webp'
    return { art, code, rotation, at: impressions[i], ink: new Map<boolean, HTMLCanvasElement>() }
  })
  return (age, { width, height, card, dark }) => {
    const stacked = card.left < 155 || height > width
    const band = stacked ? Math.min(card.top, height - card.top - card.height) : card.left
    const size = stacked
      ? Math.min(width * .21, band * .48, 142)
      : Math.min(height * .18, band * .46, 170)
    const fade = smooth((2.2 - age) / .39)
    for (const [i, { art, ink, code, rotation, at }] of marks.entries()) {
      const t = age - at
      if (t < -.1) continue
      const lane = i % 2
      const slot = Math.floor(i / 2)
      const x = stacked ? width * (.218 + .296 * slot) : lane
        ? width - band * (slot === 1 ? .4 : .54) : band * (slot === 1 ? .46 : .63)
      const y = stacked ? (lane ? height - band * .51 : band * .5) : height * (.21 + slot * .29)
      const press = smooth(1 + t / .1)
      const recoil = t < 0 ? 0 : Math.sin(t * 34) * Math.exp(-t * 19)
      const scale = size * (1 + .42 * (1 - press) - .11 * recoil)
      ctx.save()
      ctx.translate(x, y - 15 * (1 - press))
      ctx.rotate(rotation * (1.7 - .7 * press))
      ctx.globalAlpha = press * fade
      if (art.complete && art.naturalWidth) {
        ctx.shadowColor = '#19102750'
        ctx.shadowOffsetY = 3 + 11 * (1 - press)
        ctx.shadowBlur = 7 + 18 * (1 - press)
        ctx.fillStyle = '#fff6d7'
        ctx.beginPath()
        ctx.arc(0, 0, scale * .514, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowColor = 'transparent'
        ctx.drawImage(art, -scale / 2, -scale / 2, scale, scale)
      }
      if (t >= 0) {
        if (!ink.has(dark)) ink.set(dark, cancellation(code, i, dark))
        ctx.translate(-size * .62, size * .3)
        ctx.rotate(-.28 - rotation * .6)
        ctx.globalCompositeOperation = dark ? 'screen' : 'multiply'
        ctx.globalAlpha = fade * .93
        ctx.drawImage(ink.get(dark)!, -size * .31, -size * .29, size * 1.44, size * .61)
      }
      ctx.restore()
    }
  }
}
