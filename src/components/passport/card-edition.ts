export const editions = ['ltu', 'rg', 'cin'] as const
export type CardEdition = typeof editions[number]

// Run once per document before paint. The cached HTML and React render the
// same markup, even when storage is blocked or a visitor comes back from a post.
export const cardScript = `document.documentElement.dataset.card = ${JSON.stringify(editions)}[Math.floor(Math.random() * ${editions.length})]`
