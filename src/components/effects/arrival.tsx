import { readFileSync } from 'node:fs'
import { durations } from './catalog'
import { lightTunnel } from './tunnel'

// Start as soon as the ID is in the HTML, even if React is still downloading.
// Only a tunnel build includes these two textures and the startup code.
export function TunnelArrival() {
  const textures = [
    readFileSync('public/images/passport/tunnel-0.webp'),
    readFileSync('public/images/passport/tunnel-1.webp'),
  ].map(file => 'data:image/webp;base64,' + file.toString('base64'))
  const boot = `(() => {
    if (location.hash && location.hash !== '#id') return
    document.currentScript.dataset.played = 'true'
    const run = ${lightTunnel.toString()}
    const ready = new MutationObserver(() => {
      const card = document.querySelector('#visas > div')
      if (!card) return
      ready.disconnect()
      run(${durations.tunnel}, card, document.getElementById('tunnel-host'), ${JSON.stringify(textures)})
    })
    ready.observe(document.body, { childList: true, subtree: true })
    document.addEventListener('DOMContentLoaded', () => ready.disconnect(), { once: true })
  })()`

  return (
    <>
      {/* Keep the temporary layers intact if React hydrates mid-flight. */}
      <div id="tunnel-host" aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: '' }} />
      <script id="tunnel-arrival" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: boot }} />
    </>
  )
}
