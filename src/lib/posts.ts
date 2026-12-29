import issues from '@/content/lead-devrel.json'
import writing from '@/content/writing.json'

const archive = issues.map(post => ({
  ...post,
  cover: { ...post.cover, alt: 'Cover for ' + post.title },
}))

export const posts = [...writing, ...archive].map(post => ({
  ...post,
  href: '/writing/' + post.slug,
}))

export type Post = typeof posts[number]

// Keep the paper's three editorial picks independent of archive order.
const labels: Record<string, string> = {
  funnel: 'Developer funnels',
  megaphone: 'Is DevRel marketing?',
  calendar: 'Your first 90 days',
}

export const readingReceipt = posts.flatMap(({ title, motif, href, minutes, date }) => {
  const short = labels[motif]
  if (!short) return []
  const posted = new Date(date).toLocaleDateString('en-GB', {
    timeZone: 'UTC', day: '2-digit', month: 'short',
  }).toUpperCase()
  return [{ title, href, minutes, short, posted }]
}).slice(0, 3)

export function published(date: string, includeDay = false) {
  return new Date(date).toLocaleDateString('en-US', {
    month: includeDay ? 'short' : 'long', day: includeDay ? 'numeric' : undefined, year: 'numeric', timeZone: 'UTC',
  })
}
