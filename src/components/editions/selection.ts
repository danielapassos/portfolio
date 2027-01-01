export const editions = ['original', 'terminal'] as const
export type Edition = typeof editions[number]
export type Mode = Edition | 'rotate'

export function modeForBuild(value?: string): Mode {
  const mode = value?.trim() || 'rotate'
  if (mode === 'rotate' || editions.some(id => id === mode)) return mode as Mode
  throw new Error('PORTFOLIO_EDITION must be rotate or one of ' + editions.join(', '))
}

// Called in the head, before the ID draw, and on a client-side return from
// an article. All runtime dependencies must be supplied as arguments.
export function chooseHome(mode: Mode, layouts: readonly Edition[]) {
  if (location.pathname !== '/') return
  const { dataset } = document.documentElement
  const forced = /^#(snow|stickers|visas|id|building|writing|about|work|elsewhere|receipt)$/.test(location.hash)

  // Deal the two homepages once each, reusing the same pick during hydration.
  function draw<T extends string>(key: string, pool: readonly T[], current?: string): T {
    if (pool.includes(current as T)) return current as T
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (navigation?.type === 'back_forward') {
      try {
        const last = sessionStorage.getItem(key + '.tab')
        if (pool.includes(last as T)) return last as T
      } catch { /* Storage is optional. */ }
    }
    const roll = Math.random()
    function deal(raw: string | null) {
      const previous = (raw || '').split(',') as T[]
      const seen = [...new Set(previous.filter(id => pool.includes(id)))]
      const reset = seen.length === pool.length
      const exclude = reset ? seen.slice(-1) : seen
      const choices = pool.filter(id => !exclude.includes(id))
      const pick = choices[Math.floor(roll * choices.length)]
      return reset ? [pick] : [...seen, pick]
    }
    let result: T[] | undefined
    for (const store of ['localStorage', 'sessionStorage'] as const) {
      try {
        const storage = window[store]
        const round = deal(storage.getItem(key))
        storage.setItem(key, round.join(','))
        result = round
        break
      } catch { /* Try the next store with the same random draw. */ }
    }
    // If both stores are blocked, keep this tab's round on the history entry.
    if (!result) {
      try {
        result = deal(history.state?.[key])
        history.replaceState({ ...history.state, [key]: result.join(',') }, '')
      } catch { result ??= deal(null) }
    }
    const chosen = result[result.length - 1]
    try { sessionStorage.setItem(key + '.tab', chosen) } catch {}
    return chosen
  }

  const edition = forced ? 'original' : mode === 'rotate'
    ? draw('portfolio.editions.v1', layouts, dataset.edition)
    : mode
  dataset.edition = edition
  return { edition }
}

export function homeScript(mode: Mode) {
  const args = [mode, editions].map(value => JSON.stringify(value)).join(',')
  const draw = '(' + chooseHome.toString() + ')(' + args + ');'
  // Fetch only the selected surface while React and the page fonts load.
  return draw + `(() => {
    if (document.documentElement.dataset.edition !== 'terminal') return
    const portrait = matchMedia('(max-aspect-ratio: 4/5)').matches
    const image = new Image()
    image.fetchPriority = 'high'
    image.src = '/images/editions/terminal' + (portrait ? '-portrait' : '') + '.webp'
  })();`
}
