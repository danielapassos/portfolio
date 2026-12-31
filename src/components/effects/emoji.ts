import { durations } from './catalog'
import { seededNoise, smooth, surface, type Paint } from './scene'

// Preserve multi-codepoint emoji and let the platform draw its own artwork.
const bag = ['🍒', '🐛', '✨', '🍋', '💌', '🌷', '🪩', '🌈', '👾', '🐸', '💗', '🍉',
  '🦋', '🛼', '🧃', '🍓', '🥐', '🐙', '🌼', '🍄', '🛸', '🫧', '🥝', '🪐', '🍣', '🌻',
  '🐥', '🧸', '💖', '💎', '🌎', '⭐', '🐬', '🍩', '🔥', '🎈', '🍑', '🐳', '🌶️', '🌸']

// Seconds and launch points in the stage, including volleys across the ID.
const pops = [
  [.02, .46, .44], [.12, .83, .7], [.23, .16, .28], [.39, .8, .23],
  [.47, .26, .77], [.55, .61, .56], [.64, .35, .34], [.73, .91, .53],
  [.92, .12, .61], [1, .67, .25], [1.1, .38, .82], [1.2, .22, .46],
  [1.29, .76, .67], [1.39, .51, .32], [1.52, .18, .26], [1.61, .85, .37],
  [1.77, .56, .79], [1.87, .49, .53],
]

// Bake all the glyphs into one texture before the first burst.
const tile = 160
function atlas() {
  const pen = surface(8 * tile, Math.ceil(bag.length / 8) * tile)
  pen.font = '114px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.shadowColor = '#280b383b'
  pen.shadowOffsetY = 5
  pen.shadowBlur = 6
  bag.forEach((text, i) => pen.fillText(text, i % 8 * tile + 80, Math.floor(i / 8) * tile + 82, 140))
  return pen.canvas
}

export function emoji(ctx: CanvasRenderingContext2D, seed = Math.random() * 2 ** 32): Paint {
  const random = seededNoise(seed)
  const sheet = atlas()
  const choices = bag.map((_, i) => i)
  const sprites = bag.map(() => choices.splice(Math.floor(random() * choices.length), 1)[0])
  const particles = pops.flatMap(([at, x, y], burst) => {
    const phase = random() * Math.PI * 2
    const swirl = random() < .5 ? -1 : 1
    const originX = x + (random() - .5) * .14
    const originY = y + (random() - .5) * .14
    return Array.from({ length: 64 }, (_, i) => {
      const angle = phase + 2.4 * i + .4 * random()
      const depth = random()
      const speed = (.14 + random() ** .78) * (1 + depth * .32)
      const sprite = sprites[(burst * 2 + i % 6) % sprites.length]
      return {
        at: at + .082 * random(), originX, originY, depth, angle,
        sx: sprite % 8 * tile, sy: Math.floor(sprite / 8) * tile,
        life: .62 + random() * .58, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        spin: (random() - .5) * 17, curve: swirl * (.09 + .55 * random()),
        size: (16 + depth ** 3 * 80) * (.65 + .58 * random()),
      }
    })
  }).sort((a, b) => a.depth - b.depth)

  return (age, { width, height }) => {
    const unit = Math.min(1.6, Math.sqrt(width * height / 670000))
    const reach = Math.min(width * .61, height * .56, 680)
    const tail = smooth((durations.emoji / 1000 - age) / .32)
    for (const p of particles) {
      const t = age - p.at
      if (t <= 0 || t >= p.life) continue

      // Air drag slows the radial kick. The nearest pieces keep growing
      // as they pass the viewer, while the smaller ones curl back down.
      const kick = 1 - Math.exp(-5.2 * t)
      const turn = kick * p.curve
      const zoom = 1 / (1 - .78 * p.depth ** 9 * smooth(t / .66))
      const radius = reach * kick * zoom
      let x = width * p.originX + radius * (p.vx - p.vy * turn)
      const y = height * p.originY + radius * (p.vy + p.vx * turn) + height * t * (1.45 * t - .45)
      if (p.depth < .76) {
        if (x < 0) x *= -.64
        if (x > width) x = width - (x - width) * .64
      }
      const fade = Math.min(tail, smooth((p.life - t) / .26))
      const size = unit * p.size * zoom * smooth(t / .085) * fade
      if (size < 1 || x < -size || x > width + size || y < -size || y > height + size) continue
      ctx.save()
      ctx.globalAlpha = fade
      ctx.translate(x, y)
      ctx.rotate(p.angle * .13 + p.spin * (t + .05))
      ctx.drawImage(sheet, p.sx, p.sy, tile, tile, -size / 2, -size / 2, size, size)
      ctx.restore()
    }
  }
}
