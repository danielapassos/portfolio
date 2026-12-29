export const editions = ['ltu', 'rg', 'cin', 'classic'] as const
export type CardEdition = typeof editions[number]
export type CardPreference = 'shuffle' | CardEdition
export const cardStorage = 'portfolio.card'

// Set to 'ltu', 'rg', 'cin' or 'classic' to start new visitors on a fixed front.
export const defaultCard: CardPreference = 'shuffle'

export function readPreference(): CardPreference {
  try {
    const saved = localStorage.getItem(cardStorage)
    if (saved === 'shuffle' || editions.some(id => id === saved)) return saved as CardPreference
  } catch { /* A privacy setting may block storage. */ }
  return defaultCard
}

// Run once before paint. Interpolate only the build-time choices. Treat a
// saved value as data and allow only known editions, even on a shared origin.
export const cardScript = `(() => {
  const options = ${JSON.stringify(editions)}
  let choice = ${JSON.stringify(defaultCard)}
  try {
    const saved = localStorage.getItem(${JSON.stringify(cardStorage)})
    if (saved === 'shuffle' || options.includes(saved)) choice = saved
  } catch {}
  document.documentElement.dataset.card = choice === 'shuffle'
    ? options[Math.floor(Math.random() * options.length)] : choice
})()`
