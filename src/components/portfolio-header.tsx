'use client'

import { useState, type ReactNode } from 'react'
import { SiteHeader } from './site-header'
import { Passport } from './passport/passport'
import { About } from './about'
import type { Effect } from './effects/catalog'

export function PortfolioHeader({ children, opening }: { children: ReactNode, opening: Effect | null }) {
  const [snow, setSnow] = useState(false)

  return (
    <div id="id">
      <SiteHeader snow={snow} onSnow={() => setSnow(value => !value)} />
      <main>
        <Passport snow={snow} opening={opening} />
        <About />
        {children}
      </main>
    </div>
  )
}
