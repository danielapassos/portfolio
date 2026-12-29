import { sheetRatio } from './ribbon'
import { ticket, type Reading } from './ticket'

export const width = 400
export const height = Math.round(width * sheetRatio)
export const rowTop = 267
export const rowBottom = 375
export const margin = 39
const posted = 283

// Print once in the coordinates of the worn sheet. Keep the letters on
// the same fixed pitch in the title, posting date and reading time columns.
export async function print(holder: HTMLElement, items: Reading[]) {
  const paper = holder.querySelector('img')
  if (!paper) return
  paper.loading = 'eager'
  const mono = getComputedStyle(holder).fontFamily
  await Promise.all([paper.decode(), document.fonts.load('400 19px ' + mono.split(',')[0])])

  const canvas = document.createElement('canvas')
  const scale = 3
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(scale, scale)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(paper, 20, 8, 923, 1620, 0, 0, width, height)
  ctx.fillStyle = ctx.strokeStyle = '#202022'
  ctx.lineWidth = 1.15
  ctx.setLineDash([6, 2.2])

  const text = (value: string, x: number, y: number, align: CanvasTextAlign = 'left', size = 18.8, pitch = 9.5) => {
    ctx.save()
    ctx.font = '400 ' + size + 'px ' + mono
    ctx.textAlign = align
    ctx.translate(x, y + ctx.measureText('H').actualBoundingBoxAscent / 2)
    ctx.scale(pitch / ctx.measureText('M').width, 1)
    ctx.fillText(value, 0, 0)
    ctx.restore()
    return value.length * pitch / width
  }
  const end = width - margin
  const rule = (y: number) => {
    ctx.beginPath()
    ctx.moveTo(margin, y)
    ctx.lineTo(end, y)
    ctx.stroke()
  }

  const { order, stamp, total, serial, bars } = ticket(items)
  rule(158)
  text('RECEIPT   #' + order, margin, 179)
  text(stamp, margin, 199)
  rule(220)
  text('ARTICLE', margin, 241)
  text('POSTED', posted, 241, 'center')
  text('MIN', end, 241, 'right')
  rule(262)

  const underlines = items.map((item, i) => {
    const y = rowTop + (i + .5) * (rowBottom - rowTop) / items.length
    text(item.posted, posted, y, 'center')
    text(String(item.minutes), end, y, 'right')
    return text(item.short.toUpperCase(), margin, y)
  })

  rule(382)
  text('ARTICLES', margin, 403)
  text(String(items.length), end, 403, 'right')
  text('TOTAL TIME', margin, 426)
  text(total + ' MIN', end, 426, 'right')
  rule(448)
  text('DANI BAUER', margin, 470)
  text('SAN FRANCISCO, CA', margin, 491)
  text('THANK YOU FOR READING.', margin, 525)
  text('SEE YOU NEXT TIME!', margin, 546)
  rule(567)
  text('danizer.es', width / 2, 587, 'center', 18.5)
  ctx.fillStyle = '#171717'
  // Snap runs to device pixels so each bar stays solid when scaled down.
  for (const run of bars.matchAll(/1+/g)) {
    const x = Math.round(run.index * 208 * scale / bars.length)
    const right = Math.round((run.index + run[0].length) * 208 * scale / bars.length)
    ctx.fillRect(96 + x / scale, 602, (right - x) / scale, 34)
  }
  text(serial, width / 2, 651, 'center', 15.8, 8.2)
  return { canvas, underlines }
}
