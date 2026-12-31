// Also runs in the initial HTML. Keep this function free of runtime imports.
export function lightTunnel(
  duration: number,
  card?: HTMLElement,
  host = document.body,
  textures?: string[],
) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  if (motion.matches || document.hidden || !Element.prototype.animate) return
  const theme = document.documentElement.dataset.theme
  const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  const stage = document.createElement('canvas')
  const ctx = stage.getContext('2d')
  if (!ctx) return
  stage.dataset.effect = 'tunnel'
  stage.setAttribute('aria-hidden', 'true')
  stage.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:100;pointer-events:none'
  const planes = [0, 1].map(plane => {
    const image = new Image()
    image.src = textures?.[plane] || '/images/passport/tunnel-' + plane + '.webp'
    return image
  })
  // The soft greyscale walls need much less resolution than the real ID
  // behind them. Keep one fixed-size surface even as a fold passes the lens.
  function resize() {
    const ratio = Math.min(1, Math.sqrt(480000 / (innerWidth * innerHeight)))
    stage.width = Math.ceil(innerWidth * ratio)
    stage.height = Math.ceil(innerHeight * ratio)
  }
  resize()
  host.appendChild(stage)

  const timing = { duration, fill: 'both' as const }
  const flight = stage.animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, easing: 'steps(1, end)' })
  const approach = card?.animate([
    { offset: 0, transform: 'scale(.015)', opacity: 0 },
    { offset: .78, transform: 'scale(.015)', opacity: 0 },
    { offset: .835, transform: 'scale(.044)', opacity: .95 },
    { offset: .868, transform: 'scale(.085)', opacity: 1 },
    { offset: .90, transform: 'scale(.173)' },
    { offset: .93, transform: 'scale(.37)' },
    { offset: .95, transform: 'scale(.605)' },
    { offset: .97, transform: 'scale(.88)' },
    { offset: .985, transform: 'scale(.979)' },
    { offset: 1, transform: 'scale(1)' },
  ], timing)

  // The camera and the ID share the document timeline, including before
  // hydration. Each copy hides the outer seam of the next, smaller copy.
  let frame = 0
  function draw() {
    if (!stage.isConnected || !ctx) return stop()
    const { width, height } = stage
    const p = Math.max(0, (Number(flight.currentTime) - 200) / (duration - 200))
    const travel = p * (3.3 + p * (4.4 + 5.28 * p))
    const diameter = Math.hypot(width, height)
    const bend = diameter * .047 * Math.sin(Math.PI * p) ** 2
    const x = width / 2 + bend * Math.sin(travel * .87)
    const y = height / 2 + bend * Math.cos(travel * .71) * .61
    ctx.clearRect(0, 0, width, height)
    if (p > 0) {
      for (let depth = 6; depth >= 0; depth--) {
        const scale = 1.12 * Math.exp(travel - depth * 1.64)
        const size = diameter * scale
        if (size < 2 || scale > 21) continue
        ctx.globalAlpha = Math.min(1, (21 - scale) / 10)
        for (const [light, image] of planes.entries()) {
          if (!image.naturalWidth) continue
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate((depth * 127 + travel * (light ? 43 : -29)) * Math.PI / 180)
          ctx.drawImage(image, -size / 2, -size / 2, size, size)
          ctx.restore()
        }
      }
    }
    if (p < .06) {
      ctx.globalAlpha = 1 - p / .06
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, width, height)
    }
    frame = requestAnimationFrame(draw)
  }
  if (dark) stage.style.filter = 'invert(1)'
  flight.onfinish = stop
  flight.oncancel = stop
  function stop() {
    if (!stage.parentNode) return
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', resize)
    window.removeEventListener('pagehide', stop)
    window.removeEventListener('pointerdown', stop)
    window.removeEventListener('scroll', stop)
    document.removeEventListener('visibilitychange', stop)
    document.removeEventListener('keydown', escape)
    motion.removeEventListener('change', stop)
    approach?.cancel()
    stage.remove()
    if (flight.playState === 'running') flight.cancel()
  }
  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape' || event.key === 'Tab') stop()
  }
  motion.addEventListener('change', stop)
  document.addEventListener('keydown', escape)
  document.addEventListener('visibilitychange', stop)
  window.addEventListener('pagehide', stop)
  window.addEventListener('pointerdown', stop)
  window.addEventListener('scroll', stop)
  window.addEventListener('resize', resize)
  draw()
  return flight
}
