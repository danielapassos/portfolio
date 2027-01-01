export const editions = ['ltu', 'rg', 'cin', 'classic'] as const
export type CardEdition = typeof editions[number]
export type CardPreference = 'shuffle' | CardEdition
export const cardStorage = 'portfolio.card'
export const roundStorage = 'portfolio.card-round-v1'

// Set to 'ltu', 'rg', 'cin' or 'classic' to start new visitors on a fixed front.
export const defaultCard: CardPreference = 'shuffle'

export function readPreference(): CardPreference {
  try {
    const saved = localStorage.getItem(cardStorage)
    if (saved === 'shuffle' || editions.some(id => id === saved)) return saved as CardPreference
  } catch { /* A privacy setting may block storage. */ }
  return defaultCard
}

// The head script and client-side home visits share one draw. The only
// saved data is the list of designs already shown in the current round.
export const cardVisit = 'portfolio:home'
export const cardScript = `(() => {
  const cards = ${JSON.stringify(editions)}
  const key = ${JSON.stringify(roundStorage)}
  let memory = []

  function deal(seen, roll) {
    if (!Array.isArray(seen) || seen.length > cards.length ||
        !seen.every(id => cards.includes(id)) || new Set(seen).size !== seen.length) seen = []
    const complete = seen.length === cards.length
    const available = complete
      ? cards.filter(id => id !== seen[seen.length - 1])
      : cards.filter(id => !seen.includes(id))
    return (complete ? [] : seen).concat(available[Math.floor(roll * available.length)])
  }

  function nextRound() {
    const roll = Math.random()
    for (const name of ['localStorage', 'sessionStorage']) {
      try {
        const store = window[name]
        const raw = store.getItem(key)
        let seen
        try { seen = JSON.parse(raw || '[]') } catch {}
        const round = deal(seen, roll)
        store.setItem(key, JSON.stringify(round))
        return round
      } catch {}
    }
    return deal(memory, roll)
  }

  function draw() {
    let choice = ${JSON.stringify(defaultCard)}
    try {
      const saved = window.localStorage.getItem(${JSON.stringify(cardStorage)})
      if (saved === 'shuffle' || cards.includes(saved)) choice = saved
    } catch {}
    if (choice !== 'shuffle') {
      document.documentElement.dataset.card = choice
      return
    }
    memory = nextRound()
    document.documentElement.dataset.card = memory[memory.length - 1]
  }

  // Paint the first ID immediately. Hydration must not spend another draw.
  function onCardPage() {
    const mode = document.documentElement.dataset.edition
    return location.pathname === '/' && (!mode || mode === 'original')
  }
  let preselected = onCardPage()
  if (preselected) draw()
  window.addEventListener(${JSON.stringify(cardVisit)}, () => {
    if (!preselected) draw()
    preselected = false
  })
  window.addEventListener('pageshow', event => {
    if (event.persisted && onCardPage()) draw()
  })
})()`
