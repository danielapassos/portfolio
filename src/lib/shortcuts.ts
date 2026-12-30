export const portfolioRepo = 'https://github.com/danielapassos/portfolio'

export const profiles = {
  GitHub: 'https://github.com/danielapassos',
  X: 'https://x.com/danizeres',
  LinkedIn: 'https://linkedin.com/in/danipassos',
}

const destinations = [
  { label: 'About', icon: 'flower', href: '#about' },
  { label: 'Building', icon: 'code', href: '#building' },
  { label: 'Writing', icon: 'pencil', href: '#writing' },
  { label: 'GitHub', icon: 'github', href: profiles.GitHub },
  { label: 'X', icon: 'x', href: profiles.X },
  { label: 'LinkedIn', icon: 'linkedin', href: profiles.LinkedIn },
]

// Pick without replacement on both axes. CSS keeps each spot clear of the
// lettering and ski run as the heading wraps or the phone turns sideways.
export function pickSnowLinks(random = Math.random) {
  if (random() >= .25) return []
  const links = [...destinations]
  const spots = ['upper-left', 'top', 'upper-right', 'lower-left', 'lower-right']
  const take = <T>(pool: T[]) => pool.splice(Math.floor(random() * pool.length), 1)[0]
  const offset = (limit: number) => Math.round((2 * random() - 1) * limit)
  const count = 1 + Math.floor(random() * 3)
  return Array.from({ length: count }, () => ({
    ...take(links), spot: take(spots), x: offset(4), y: offset(9), tilt: offset(13),
  }))
}
