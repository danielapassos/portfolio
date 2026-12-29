import type { CaptureResult, PostHog } from 'posthog-js'

const site = 'danizer.es'
const onSite = (hostname: string) => hostname === site || hostname === 'www.' + site

export function canMeasure(hostname: string, dnt?: string | null, gpc?: boolean) {
  return onSite(hostname) && dnt !== '1' && dnt !== 'yes' && !gpc
}

// Keep the public destination and its location on the page. Never send the
// label, query string, arbitrary fragment, or a postcard download's data URL.
export function linkDetails(url: URL) {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return
  const internal = onSite(url.hostname)
  const anchor = internal && /^#(id|about|visas|snow|building|writing|work|elsewhere|receipt|funnel|awareness|acquisition|onboarding|advocacy|retention|section-\d+)$/.test(url.hash)
  return {
    link_type: !internal ? 'external' : anchor ? 'section' : 'internal',
    link_destination: internal ? url.pathname + (anchor ? url.hash : '') : url.origin + url.pathname,
  }
}

// Web Vitals nests both navigationURL and $current_url inside each metric.
function cleanProperties(props: Record<string, unknown>) {
  for (const [key, value] of Object.entries(props)) {
    if (key === '$set' || key === '$set_once' || /(^|[$_])(utm_|gclid|fbclid|msclkid|search_keyword)/i.test(key)) {
      delete props[key]
    } else if (value && typeof value === 'object' && key.startsWith('$web_vitals_')) {
      cleanProperties(value as Record<string, unknown>)
    } else if (typeof value === 'string' && /(url|referrer)$/i.test(key)) {
      try {
        const url = new URL(value)
        if (url.protocol !== 'https:' && url.protocol !== 'http:') delete props[key]
        else props[key] = key.endsWith('referrer') ? url.origin : url.origin + url.pathname
      } catch { delete props[key] }
    }
  }
}

export function cleanEvent(event: CaptureResult | null) {
  if (!event) return null
  delete event.$set
  delete event.$set_once
  cleanProperties(event.properties)
  event.properties.site = site
  return event
}

let client: PostHog | undefined
export function track(event: 'id_flipped' | 'snow_cleared' | 'receipt_printed' | 'receipt_pulled') {
  client?.capture(event)
}

function linkClick(event: MouseEvent) {
  if (event.button > 1 || !(event.target instanceof Element)) return
  const link = event.target.closest('a[href]')
  // Next Link handles routing with preventDefault. Only ignore cancelled
  // gestures on the plain anchors under the snow and the draggable paper.
  if (!(link instanceof HTMLAnchorElement) || (event.defaultPrevented && link.closest('#receipt, #snow'))) return
  const details = linkDetails(new URL(link.href))
  if (!details) return
  const area = link.closest('section[id], #receipt, header, footer, article')
  client?.capture('link_clicked', {
    ...details, link_section: area?.id || area?.localName || 'page',
  })
}

// A visit can span several foreground intervals. Sum active_seconds by
// view_id to get time per pageview, even after switching tabs or going Back.
export function measurePages(instance: PostHog) {
  client = instance
  let view: { id: string; path: string } | undefined
  let start: number | undefined

  function pause() {
    if (!view || start === undefined) return
    const elapsed = performance.now() - start
    start = undefined
    instance.capture('page_engagement', {
      view_id: view.id, $pageview_id: view.id, active_seconds: Math.round(elapsed) / 1000,
      $pathname: view.path, $current_url: location.origin + view.path,
    }, { send_instantly: true })
  }
  function resume() {
    if (!document.hidden && start === undefined) start = performance.now()
  }
  instance.on('eventCaptured', (event: CaptureResult) => {
    if (event.event !== '$pageview') return
    pause()
    view = { id: event.uuid, path: event.properties.$pathname }
    resume()
  })
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume())
  window.addEventListener('pagehide', pause)
  window.addEventListener('pageshow', resume)
  document.addEventListener('click', linkClick)
  document.addEventListener('auxclick', linkClick)
}
