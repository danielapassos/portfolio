import { designs, portraitLayerSrc, width, type Design } from './designs'
import { printPortrait } from './portrait'
import { ticket, type Reading } from './ticket'

// Print once in paper coordinates. The WebGL texture and the exported PNG
// use this same canvas, including the builder’s local preview.
export async function print(
  holder: HTMLElement, items: Reading[], design: Design = 'pocket', photo?: HTMLCanvasElement,
) {
  const { height, rowTop, rowBottom, margin } = designs[design]
  const mono = getComputedStyle(holder).fontFamily
  const stock = holder.querySelector('img')
  const fonts = document.fonts.load('400 19px ' + mono.split(',')[0])
  if (stock && design !== 'violet') {
    stock.loading = 'eager'
    await stock.decode()
  }
  await fonts

  const canvas = document.createElement('canvas')
  const scale = 3
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(scale, scale)
  ctx.imageSmoothingQuality = 'high'
  if (design === 'violet') {
    const white = ctx.createLinearGradient(0, 0, width, height)
    white.addColorStop(0, '#fffefc')
    white.addColorStop(.54, '#fffefd')
    white.addColorStop(1, '#faf9f7')
    ctx.fillStyle = white
    ctx.fillRect(0, 0, width, height)
  } else {
    if (!stock) return
    ctx.drawImage(stock, 20, 8, 923, 1620, 0, 0, width, height)
    if (design === 'portrait') {
      ctx.globalCompositeOperation = 'source-atop'
      ctx.fillStyle = '#fffefa66'
      ctx.fillRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'source-over'
      if (photo) {
        printPortrait(ctx, photo)
      } else {
        const sample = new Image()
        sample.src = portraitLayerSrc ?? '/images/passport/stickers/computer.webp'
        try {
          await sample.decode()
          if (portraitLayerSrc) {
            ctx.save()
            ctx.globalCompositeOperation = 'multiply'
            ctx.drawImage(sample, 0, 0, width, height)
            ctx.restore()
          } else printPortrait(ctx, sample)
        } catch { /* The reading list still prints without an optional image. */ }
      }
    }
  }

  const end = width - margin
  const violet = design === 'violet'
  const portrait = design === 'portrait'
  const cell = violet ? (end - margin) / 32 : portrait ? 9.85 : 9.5
  ctx.fillStyle = ctx.strokeStyle = violet ? '#625e9e' : '#202022'
  ctx.lineWidth = 1.15
  ctx.setLineDash([6, 2.2])
  const text = (
    value: string, x: number, y: number, align: CanvasTextAlign = 'left',
    size = portrait ? 20.3 : 18.8, pitch = cell, weight = portrait ? 485 : 400,
  ) => {
    ctx.save()
    ctx.font = weight + ' ' + size + 'px ' + mono
    const advance = ctx.measureText('M').width
    const offset = align === 'left' ? 0 : value.length * pitch / (align === 'right' ? 1 : 2)
    ctx.translate(x - offset, y + ctx.measureText('H').actualBoundingBoxAscent / 2)
    ctx.scale(pitch / advance, 1)
    if (violet) {
      ctx.scale(.89, 1)
      Array.from(value).forEach((letter, i) => ctx.fillText(letter, (i + .055) * advance / .89, 0))
    } else {
      ctx.fillText(value, 0, 0)
    }
    ctx.restore()
    return value.length * pitch / width
  }
  const rule = (y: number, left: number = margin, right = end) => {
    ctx.beginPath()
    ctx.moveTo(left, y)
    ctx.lineTo(right, y)
    ctx.stroke()
  }
  const { order, stamp, shortDate, total, serial, bars } = ticket(items)
  const row = (i: number) => rowTop + (i + .5) * (rowBottom - rowTop) / items.length

  if (violet) {
    text('***', margin, 87, 'left', 22)
    text('='.repeat(32), margin, 138)
    text('"READING RECEIPT"', margin, 164)
    const underlines = items.map((item, i) => {
      text(item.minutes + ' MIN', end - cell, row(i), 'right')
      return text(item.short.toUpperCase(), margin + 2 * cell, row(i))
    })
    text(items.length + ' ARTICLES', margin, 342)
    text(total + ' MIN', end, 342, 'right')
    text('DANIZER.ES', margin, 369)
    text('***', end, 369, 'right', 22)
    text(shortDate, margin, 396)
    text('***** THANK YOU *****', width / 2, 491, 'center')
    text('FOR STOPPING BY', width / 2, 519, 'center')
    return { canvas, underlines, indent: 2 * cell }
  }

  if (portrait) {
    text('RECEIPT  #' + order, margin, 100)
    text(stamp, margin, 121)
    rule(144)
    text('ARTICLE', margin, 164)
    text('TIME', end, 164, 'right')
    rule(184)
    const underlines = items.map((item, i) => {
      text(item.minutes + ' min', end, row(i), 'right', 20.5, 10.2, 570)
      rule(row(i) + 23)
      return text(item.short, margin, row(i), 'left', 20.5, 10.2, 570)
    })
    ctx.save()
    ctx.fillStyle = '#fbfaf889'
    ctx.fillRect(margin, 458, end - margin, 83)
    ctx.setLineDash([])
    ctx.strokeRect(margin, 458, end - margin, 83)
    ctx.restore()
    text('ARTICLES', margin + 10, 479)
    text(String(items.length).padStart(2, '0'), end - 10, 479, 'right')
    rule(498, margin + 10, end - 10)
    text('TOTAL READ TIME', margin + 10, 519)
    text(total + ' MIN', end - 10, 519, 'right')
    text('DANI BAUER', margin, 580)
    text('SAN FRANCISCO, CA', margin, 601)
    rule(625)
    text('danizer.es', margin, 647)
    return { canvas, underlines, indent: 0 }
  }

  const posted = 283
  rule(158)
  text('RECEIPT   #' + order, margin, 179)
  text(stamp, margin, 199)
  rule(220)
  text('ARTICLE', margin, 241)
  text('POSTED', posted, 241, 'center')
  text('MIN', end, 241, 'right')
  rule(262)

  const underlines = items.map((item, i) => {
    const y = row(i)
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
  for (const run of bars.matchAll(/1+/g)) {
    const x = Math.round(run.index * 208 * scale / bars.length)
    const right = Math.round((run.index + run[0].length) * 208 * scale / bars.length)
    ctx.fillRect(96 + x / scale, 602, (right - x) / scale, 34)
  }
  text(serial, width / 2, 651, 'center', 15.8, 8.2)
  return { canvas, underlines, indent: 0 }
}
