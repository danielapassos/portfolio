export const durations = {
  fireworks: 2500,
  lightning: 1800,
  rain: 2800,
  emoji: 2500,
  tunnel: 3400,
  postmarks: 2200,
} as const
export type Effect = keyof typeof durations

export const weatherArt = {
  storm: '/images/passport/storm.webp',
  beads: '/images/passport/beads.webp',
}

// Read by the server when generating the homepage.
export function configuredEffect(value?: string): Effect | null {
  const name = value?.trim()
  if (!name || name === 'none') return null
  if (Object.hasOwn(durations, name)) return name as Effect
  throw new Error('PORTFOLIO_OPENING_EFFECT must be none or one of ' + Object.keys(durations).join(', '))
}

// Seconds of contact, shared by the paper animation and the stamp sample.
export const impressions = [.11, .36, .58, .87, 1.08, 1.36]
