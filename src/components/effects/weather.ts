import { weatherArt } from './catalog'
import { seededNoise, surface, type Frame } from './scene'

export function weatherImage(name: keyof typeof weatherArt) {
  const image = new Image()
  image.src = weatherArt[name]
  return image
}

// Bake the moving strip once. Only the slice of cloud behind the ID and a
// little extra room upwind need to be shaded, even on a tall phone.
function expose(image: HTMLImageElement, { width, height, dark }: Frame, storm: boolean, span: number) {
  const extent = Math.ceil(width + span * .05)
  const scale = Math.min(1, Math.sqrt(540000 / (extent * height)))
  const ctx = surface(Math.ceil(extent * scale), Math.ceil(height * scale))
  ctx.scale(ctx.canvas.width / extent, ctx.canvas.height / height)
  const fog = ctx.createLinearGradient(0, 0, 0, height)
  const color = storm ? '#0d162b' : dark ? '#607991' : '#506b7c'
  fog.addColorStop(0, color)
  fog.addColorStop(.5, color + '85')
  fog.addColorStop(1, color + 'cf')
  ctx.fillStyle = fog
  ctx.globalAlpha = storm ? .73 : .47
  ctx.fillRect(0, 0, extent, height)
  if (image.naturalWidth) {
    ctx.globalAlpha = storm ? .9 : .44
    ctx.drawImage(image, (width - span) / 2, 0, span, height)
  }
  const veil = ctx.createLinearGradient(0, 0, 0, height)
  veil.addColorStop(0, '#000')
  veil.addColorStop(.18, '#000000e6')
  veil.addColorStop(.48, storm ? '#00000078' : '#00000050')
  veil.addColorStop(.85, '#000000c2')
  veil.addColorStop(1, '#00000045')
  ctx.globalCompositeOperation = 'destination-in'
  ctx.globalAlpha = 1
  ctx.fillStyle = veil
  ctx.fillRect(0, 0, extent, height)
  return { canvas: ctx.canvas, extent }
}

export function sky(ctx: CanvasRenderingContext2D, storm: boolean) {
  const image = weatherImage('storm')
  let strip: ReturnType<typeof expose>
  let geometry = ''
  return (age: number, frame: Frame, opacity: number) => {
    const { width, height, dark } = frame
    const span = Math.max(width * 1.13, height * 1.35)
    const key = [width, height, dark, image.naturalWidth].join('/')
    if (geometry !== key) {
      strip = expose(image, frame, storm, span)
      geometry = key
    }
    if (!opacity) return
    ctx.globalAlpha = opacity
    ctx.drawImage(strip.canvas, -span * age * .017, 0, strip.extent, height)
    ctx.globalAlpha = 1
  }
}

// A long exposure gives a streak a bright leading edge and a fading tail.
// Draw the soft edges once, including the shadow on the unlit side.
function streak() {
  const pen = surface(32, 128)
  const along = pen.createLinearGradient(0, 0, 0, 128)
  along.addColorStop(0, '#e2efff00')
  along.addColorStop(.67, '#cbe3ffc4')
  along.addColorStop(.94, '#fff')
  along.addColorStop(1, '#ffffff00')
  pen.fillStyle = along
  pen.fillRect(0, 0, 32, 128)
  const across = pen.createLinearGradient(0, 0, 32, 0)
  across.addColorStop(0, '#0000')
  across.addColorStop(.36, '#0003')
  across.addColorStop(.48, '#000')
  across.addColorStop(.59, '#0004')
  across.addColorStop(1, '#0000')
  pen.fillStyle = across
  pen.globalCompositeOperation = 'destination-in'
  pen.fillRect(0, 0, 32, 128)
  pen.globalCompositeOperation = 'destination-over'
  const shadow = pen.createLinearGradient(0, 0, 0, 128)
  shadow.addColorStop(0, '#0d243100')
  shadow.addColorStop(.88, '#0d243155')
  shadow.addColorStop(1, '#0d243100')
  pen.fillStyle = shadow
  pen.fillRect(18, 0, 6, 128)
  return pen.canvas
}

export function downpour(ctx: CanvasRenderingContext2D, count: number) {
  const random = seededNoise(24)
  const line = streak()
  const drops = Array.from({ length: count }, () => {
    const z = random() ** 2
    return {
      x: random(), phase: random(), depth: z, width: 1.4 + z ** 2 * 10,
      speed: (.66 + z * 2.05) * (.8 + random() * .45),
      light: (.23 + random() * .55) * (.6 + z * .4),
    }
  })
  return (age: number, { width, height }: Frame, opacity: number) => {
    const limit = Math.min(count, count * (.29 + width * height / 1200000))
    const slope = .14 + .023 * Math.sin(age * 4)
    ctx.save()
    ctx.transform(1, 0, -slope, 1, 0, 0)
    for (let i = 0; i < limit; i++) {
      const d = drops[i]
      const length = (8 + d.depth * 22) * d.speed
      const y = ((d.phase + age * d.speed) % 1) * (height + length)
      const x = d.x * (width + slope * height)
      ctx.globalAlpha = d.light * opacity
      ctx.drawImage(line, x, y - length, d.width, length)
    }
    ctx.restore()
  }
}
