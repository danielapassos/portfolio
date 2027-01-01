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
  // At a nonzero scale WebKit can paint the card's engravings even at
  // zero opacity. Start scaling up just before the card comes into view.
  const approach = card?.animate([
    { offset: 0, transform: 'scale(0)', opacity: 0 },
    { offset: .77, transform: 'scale(0)', opacity: 0 },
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
  // hydration. Travel is measured in waves, with a faster pass at each crest.
  let frame = 0
  function draw() {
    if (!stage.isConnected || !ctx) return stop()
    const { width, height } = stage
    const p = Math.min(1, Math.max(0, (Number(flight.currentTime) - 200) / (duration - 200)))
    const travel = p * (3.7 + p * (6.6 + 8.65 * p))
    const roll = p * (2.47 + 3.3 * p) + .38 * Math.sin(9 * p)
    const diameter = Math.hypot(width, height)
    // Bank into the turns, then level out over the real ID.
    const bank = Math.min(1, (1 - p) * 5)
    const bend = Math.min(width, height) * .127 * Math.sin(Math.PI * p) ** 2
    const x = width / 2 + bend * Math.sin(roll * 1.7 + .7)
    const y = height / 2 + bend * Math.cos(roll * 1.59 + .2)
    // Keep the page out of the distant opening until the approach.
    const backdrop = Math.min(1, (.8 - p) * 12)
    if (backdrop < 1) ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = 'white'
    if (backdrop > 0) {
      ctx.globalAlpha = backdrop
      ctx.fillRect(0, 0, width, height)
    }
    if (p > 0) {
      // Composite back to front. Exponential scale gives each wave the
      // same perspective and lets us skip ones that have passed the lens.
      for (let depth = 15; depth >= 0; depth--) {
        const scale = 1.16 * Math.exp((travel - depth) * .438)
        const size = diameter * scale
        const image = planes[depth % 2]
        if (size < 2.5 || scale > 10.5 || !image.naturalWidth) continue
        const phase = depth * .61 - roll * .8
        const twist = roll + depth * .425 + .38 * Math.sin(phase + 3.5 * p)
        const lean = 1 - bank * (.11 + .104 * Math.sin(depth * .68 + p * 10.6))
        ctx.save()
        // Offset the peaks so a fully opaque crest passes over a softer one.
        const pulse = .5 + .5 * Math.cos(2.05 * depth - p * 9.7)
        ctx.globalAlpha = .93 + .07 * pulse
        ctx.translate(x + bank * size * .026 * Math.cos(phase), y + bank * size * .021 * Math.sin(phase))
        ctx.rotate(twist)
        ctx.scale(1, lean)
        ctx.drawImage(image, -size / 2, -size / 2, size, size)
        ctx.restore()
      }
    }
    if (p > 0 && p < .055) {
      ctx.globalAlpha = 1 - p / .055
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
