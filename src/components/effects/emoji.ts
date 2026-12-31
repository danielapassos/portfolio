import { seededNoise, smooth, surface, type Paint } from './scene'

// Each visit gets a fresh mix. Keep multi-codepoint emoji together.
const bag = ['🍒', '🐛', '✨', '🍋', '💌', '🌷', '🪩', '🌈', '👾', '🐸', '💗',
  '🍉', '🦋', '🛼', '🧃', '🍓', '🥐', '🐙', '🌼', '🍄', '🛸', '🫧', '🥝', '🪐']
const pops = [
  // Seconds, landscape x/y, portrait x/y
  [.025, .22, .27, .23, .22], [.16, .82, .63, .69, .75],
  [.38, .79, .21, .83, .2], [.48, .17, .71, .19, .78],
  [.74, .54, .82, .5, .76], [.9, .51, .16, .47, .18],
]
const tau = Math.PI * 2

function glyph(text: string) {
  const pen = surface(96)
  pen.font = '70px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillText(text, 48, 50, 88)
  return pen.canvas
}

export function emoji(ctx: CanvasRenderingContext2D, seed = Math.random() * 2 ** 32): Paint {
  const random = seededNoise(seed)
  const draws = [...bag]
  const bursts = pops.map(([at, x, y, px, py]) => {
    const sprites = Array.from({ length: 3 }, () => {
      const [item] = draws.splice(Math.floor(random() * draws.length), 1)
      return glyph(item)
    })
    const pieces = Array.from({ length: 23 }, (_, i) => {
      const angle = (i + random()) * tau / 23
      const speed = .4 + random() * .98
      return {
        image: sprites[i % sprites.length], dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
        size: 18 + random() ** 2 * 44, spin: (random() - .5) * 8, delay: .046 * random(),
      }
    })
    return { at, x, y, px, py, pieces }
  })

  return (age, { width, height, dark }) => {
    const narrow = width < 760 || height > width
    const radius = Math.min(narrow ? width * .37 : width * .21, height * .26, 310)
    for (const group of bursts) {
      const t = age - group.at
      if (t < 0 || t > .88) continue
      const x = width * (narrow ? group.px : group.x)
      const y = height * (narrow ? group.py : group.y)
      if (t < .24) {
        ctx.globalAlpha = 1 - t / .24
        ctx.strokeStyle = dark ? '#ffea99' : '#ff9e23'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(x, y, radius * .62 * (1 - Math.exp(-t * 10)), 0, tau)
        ctx.stroke()
      }
      for (const piece of group.pieces) {
        const u = t - piece.delay
        if (u < 0) continue
        const fade = smooth(Math.min(.82 - u, 1.7 - age) / .22)
        const s = piece.size * (narrow ? .8 : 1) * smooth(u / .065) * fade
        if (s < 1) continue
        const r = radius * (1 - Math.exp(-u * 5))
        ctx.save()
        ctx.translate(x + piece.dx * r, y + piece.dy * r + radius * (2.15 * u * u - .66 * u))
        ctx.rotate(piece.spin * (u + .08))
        ctx.globalAlpha = fade
        ctx.drawImage(piece.image, -s / 2, -s / 2, s, s)
        ctx.restore()
      }
    }
  }
}
