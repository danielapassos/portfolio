import { configuredEffect } from '../effects/catalog'
import { modeForBuild } from './selection'

// The optional entrances are composed around the ID. Keep this build on
// that homepage so an entrance is never played over a different layout.
export const opening = configuredEffect(process.env.PORTFOLIO_OPENING_EFFECT)
export const homeMode = opening ? 'original' : modeForBuild(process.env.PORTFOLIO_EDITION)
