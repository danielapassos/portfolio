export type Calendar = {
  start: string
  counts: number[]
  levels: number[]
  snapshot?: boolean
}

const oneDay = 86_400_000

export function calendarEnd({ start, counts }: Calendar): number {
  return Date.parse(start) + (counts.length - 1) * oneDay
}

// Join each calendar cell to its accessible label. GitHub orders the DOM by
// weekday, not by date. Reject partial responses instead of displaying zeros.
export function parseCalendar(markup: string): Calendar | null {
  const totals = new Map<string, number>()
  const tips = /<tool-tip\b[^>]*\bfor="(contribution-day-[^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /gi
  for (const [, key, count] of markup.matchAll(tips)) {
    totals.set(key, count === 'No' ? 0 : Number(count.replaceAll(',', '')))
  }
  const days = []
  for (const [cell] of markup.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date = cell.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1]
    const key = cell.match(/\bid="([^"]+)"/)?.[1]
    const level = cell.match(/data-level="([0-4])"/)?.[1]
    const count = totals.get(key ?? '')
    if (!date || !level || count == null || !Number.isSafeInteger(count)) return null
    days.push({ date, level: Number(level), count })
  }
  if (days.length < 364 || days.length > 378) return null
  days.sort((a, b) => a.date.localeCompare(b.date))
  const start = days[0].date
  const first = Date.parse(start)
  if (new Date(first).getUTCDay() !== 0) return null
  if (days.some((d, i) => Date.parse(d.date) !== first + i * oneDay)) return null
  return { start, levels: days.map(d => d.level), counts: days.map(d => d.count) }
}
