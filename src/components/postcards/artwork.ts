import { findStamp, type Postmark } from '@/lib/stamp-collection'
import { type Card, height, radians, ratio, width } from './card'

type Context = CanvasRenderingContext2D

function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}

async function load(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

// Punch the edges out of each paper shape once. The tray, movable stamps and
// PNG all use the very same cutouts from the passport's full-resolution plates.
function cutout(sheet: HTMLImageElement, mark: Extract<Postmark, { crop: number[] }>) {
  const round = mark.shape === 'round'
  const w = 540
  const h = Math.round(w / ratio(mark.code))
  const ctx = surface(w, h)
  const paper = ctx.createLinearGradient(0, 0, w, h)
  paper.addColorStop(0, '#fff8e8')
  paper.addColorStop(1, '#f2dfb9')
  ctx.fillStyle = paper
  if (round) {
    ctx.arc(w / 2, h / 2, w / 2, 0, 2 * Math.PI)
    ctx.fill()
  } else {
    ctx.fillRect(0, 0, w, h)
  }
  const [sx, sy, sw, sh] = mark.crop
  const border = round ? 13 : 21
  ctx.save()
  if (round) {
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, w / 2 - border, 0, 2 * Math.PI)
    ctx.clip()
  }
  ctx.drawImage(sheet, sx, sy, sw, sh, border, border, w - 2 * border, h - 2 * border)
  ctx.restore()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  function punch(x: number, y: number) {
    ctx.moveTo(x + 8, y)
    ctx.arc(x, y, 8, 0, 2 * Math.PI)
  }
  if (round) {
    for (let i = 0; i < 67; i++) {
      const t = i * Math.PI * 2 / 67
      punch(w / 2 + 273 * Math.cos(t), h / 2 + 273 * Math.sin(t))
    }
  } else {
    for (const [length, vertical] of [[w, false], [h, true]] as const) {
      const count = Math.round(length / 26)
      for (let i = 0; i < count; i++) {
        const at = (i + .5) * length / count
        if (vertical) { punch(0, at); punch(w, at) }
        else { punch(at, 0); punch(at, h) }
      }
    }
  }
  ctx.fill()
  return ctx.canvas
}

export async function prepare(element: HTMLElement) {
  const hand = getComputedStyle(element).getPropertyValue('--hand')
  const [paper, sheets] = await Promise.all([
    load('/images/postcards/airmail.webp'),
    Promise.all([1, 2, 3, 4].map(i => load(`/images/passport/postmarks-${i}.avif`))),
    document.fonts.load('400 120px ' + hand).catch(() => undefined),
  ])
  // A placed stamp must always be ready for a synchronous PNG export. Load
  // optional collections one tray at a time and keep placed cutouts cached.
  const cache = new Map<string, HTMLCanvasElement | HTMLImageElement>()
  async function preload(codes: string[]) {
    await Promise.all(codes.map(async code => {
      const mark = findStamp(code)
      if (!mark || cache.has(code) || !('src' in mark)) return
      cache.set(code, await load(mark.src))
    }))
  }
  function stamp(code: string) {
    const cached = cache.get(code)
    if (cached) return cached
    const mark = findStamp(code)
    if (!mark || !('crop' in mark)) throw new Error('Stamp unavailable')
    const cut = cutout(sheets[mark.sheet - 1], mark)
    cache.set(code, cut)
    return cut
  }
  return { hand, paper, stamp, preload }
}

export type Artwork = Awaited<ReturnType<typeof prepare>>

function lines(ctx: Context, text: string, limit: number) {
  const out: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.trim().split(/\s+/)) {
      if (line && ctx.measureText(line + ' ' + word).width > limit) {
        out.push(line)
        line = ''
      }
      if (line) line += ' '
      for (const letter of word) {
        if (ctx.measureText(line + letter).width > limit) {
          out.push(line)
          line = ''
        }
        line += letter
      }
    }
    out.push(line)
  }
  return out
}

export function write(ctx: Context, art: Artwork, message: string, recipient: string) {
  ctx.drawImage(art.paper, 0, 0, width, height)
  ctx.save()
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = '#112f7d'
  ctx.save()
  ctx.translate(130, 323)
  ctx.rotate(radians(-6))
  let size = 137
  let note: string[]
  do {
    ctx.font = `${size}px ${art.hand}`
    note = lines(ctx, message, 622)
    if (size * note.length * .92 <= 337) break
    size -= 2
  } while (size >= 26)
  const step = size * .94
  note.forEach((line, i) => {
    const inset = note.length === 2 && i ? Math.min(88, 640 - ctx.measureText(line).width) : 0
    ctx.fillText(line, inset, 48 + step * (i - (note.length - 1) / 2))
  })
  ctx.restore()
  for (const [i, line] of recipient.split('\n').entries()) {
    let px = 87
    do {
      ctx.font = `${px}px ${art.hand}`
      if (ctx.measureText(line).width <= 617) break
      px -= 2
    } while (px >= 26)
    ctx.save()
    ctx.translate(942, 521 + i * 91)
    ctx.rotate(radians(-1.5))
    ctx.fillText(line, 0, 0, 617)
    ctx.restore()
  }
  ctx.restore()
}

export function saveCard(art: Artwork, card: Card) {
  const ctx = surface(width, height)
  write(ctx, art, card.message, card.recipient)
  ctx.shadowBlur = 12
  ctx.shadowColor = '#411e0a61'
  ctx.shadowOffsetY = 7
  for (const stamp of card.stamps) {
    const { x, y, angle, size, code } = stamp
    const h = size / ratio(code)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(radians(angle))
    ctx.drawImage(art.stamp(code), -size / 2, -h / 2, size, h)
    ctx.restore()
  }
  const link = document.createElement('a')
  link.href = ctx.canvas.toDataURL('image/png')
  link.download = 'postcard.png'
  link.click()
}
