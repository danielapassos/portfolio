import snapshot from '@/content/contributions.json'
import { calendarEnd, parseCalendar, type Calendar } from './parse-calendar'

const username = process.env.PORTFOLIO_GITHUB_USER?.trim()
const useLive = !!username && /^[a-z0-9][a-z0-9-]{0,38}$/i.test(username)
export const githubProfile = (data: Calendar) =>
  'https://github.com/' + (useLive && !data.snapshot ? username : 'danielapassos')

/** Only public daily totals are read. Never expose a token or any repository names. */
export async function getContributions(): Promise<Calendar> {
  if (!useLive) return { ...snapshot, snapshot: true }
  try {
    const response = await fetch(`https://github.com/users/${username}/contributions`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
      headers: { Accept: 'text/html' },
    })
    if (response.ok) {
      const calendar = parseCalendar(await response.text())
      if (calendar && (username !== 'danielapassos' || calendarEnd(calendar) >= calendarEnd(snapshot))) return calendar
    }
  } catch {
    // The dated snapshot also covers offline builds and transient GitHub outages.
  }
  return { ...snapshot, snapshot: true }
}
