// This function also runs directly in the initial HTML. It deliberately has
// no runtime imports or free variables from the bundle.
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
  const base = dark ? '#000' : '#fff'
  const stage = document.createElement('div')
  stage.dataset.effect = 'tunnel'
  stage.setAttribute('aria-hidden', 'true')
  stage.style.cssText = 'position:fixed;inset:0;overflow:hidden;z-index:100;pointer-events:none'
  const cover = document.createElement('div')
  cover.style.cssText = 'position:absolute;inset:0;background:' + base
  const diameter = Math.ceil(Math.hypot(innerWidth, innerHeight))
  // The same two greyscale surfaces, inverted in dark mode. The server
  // embeds them so that a cold cache never turns the tunnel into a cut.
  const planes = [0, 1].map(plane => {
    const layer = new Image()
    layer.alt = ''
    layer.style.cssText = 'position:absolute;top:50%;left:50%;max-width:none;width:' + diameter + 'px;height:' + diameter + 'px;margin:' + (-diameter / 2) + 'px'
    if (dark) layer.style.filter = 'invert(1)'
    layer.src = textures?.[plane] || '/images/passport/tunnel-' + plane + '.webp'
    stage.appendChild(layer)
    return layer
  })
  stage.appendChild(cover)
  host.appendChild(stage)
  const timing = { duration, fill: 'both' as const }
  // Start the cover, light, and actual ID together on the first paint.
  // During parsing, document.timeline.currentTime can still be zero.
  const flight = stage.animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, easing: 'steps(1, end)' })
  const approach = card?.animate([
    { offset: 0, transform: 'scale(.07)', opacity: 0 },
    { offset: .5, transform: 'scale(.07)', opacity: 0 },
    { offset: .62, transform: 'scale(.16)', opacity: .86 },
    { offset: .73, transform: 'scale(.34)', opacity: 1 },
    { offset: .81, transform: 'scale(.63)' },
    { offset: .89, transform: 'scale(.92)' },
    { offset: .95, transform: 'scale(.99)' },
    { offset: 1, transform: 'scale(1)' },
  ], timing)
  flight.onfinish = stop
  flight.oncancel = stop
  function stop() {
    if (!stage.parentNode) return
    window.removeEventListener('pagehide', stop)
    document.removeEventListener('visibilitychange', stop)
    document.removeEventListener('keydown', escape)
    motion.removeEventListener('change', stop)
    approach?.cancel()
    stage.remove()
    if (flight.playState === 'running') flight.cancel()
  }
  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape') stop()
  }
  motion.addEventListener('change', stop)
  document.addEventListener('keydown', escape)
  document.addEventListener('visibilitychange', stop)
  window.addEventListener('pagehide', stop)

  cover.animate([{ opacity: 1, offset: .5 }, { opacity: 0, offset: .575 }, { opacity: 0 }], timing)
  planes.forEach((layer, plane) => {
    layer.animate([1, 1.045, 1.13, 1.34, 1.71, 2.36, 3.61, 5.85, 9.6, 15, 22].map((scale, i) => ({
      offset: .5 + i / 20,
      transform: 'scale(' + Math.min(22, scale ** (1 + plane * .36)) + ') rotate(' + i * i * (plane ? .62 : -.29) + 'deg)',
      opacity: Math.min(1, (10 - i) / (plane ? 5 : 2)),
    })), timing)
  })
  return flight
}
