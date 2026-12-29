// Sample luminance on a staggered dot grid. A smooth fade at the edges
// blends the photo into the fibres without stamping a rectangle on the paper.
export function printPortrait(ctx: CanvasRenderingContext2D, photo: HTMLCanvasElement | HTMLImageElement) {
  const grid = document.createElement('canvas')
  const side = 218
  grid.width = grid.height = side
  const source = grid.getContext('2d')
  if (!source) return
  source.fillStyle = 'white'
  source.fillRect(0, 0, side, side)
  source.drawImage(photo, 0, 0, side, side)
  const pixels = source.getImageData(0, 0, side, side).data
  const step = 318 / side
  ctx.save()
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = '#1e1b23'
  ctx.beginPath()
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const k = (y * side + x) * 4
      const light = (.2126 * pixels[k] + .7152 * pixels[k + 1] + .0722 * pixels[k + 2]) / 255
      const distance = Math.hypot((x + .5) / side - .5, (y + .5) / side - .5)
      const edge = Math.min(1, Math.max(0, (.501 - distance) * 7.5))
      const cy = 207 + (y + .5) * step
      // Keep the title and totals readable, even over a very dark photograph.
      const contrast = .28 + .72 * Math.max(0, Math.min(1, (cy - 311) / 46, (485 - cy) / 42))
      const r = .63 * step * Math.sqrt((1 - light) * edge * contrast)
      if (r < .09) continue
      const cx = 41 + (x + .25 + (y % 2) * .5) * step
      ctx.moveTo(cx + r, cy)
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
    }
  }
  ctx.fill()
  ctx.restore()
}
