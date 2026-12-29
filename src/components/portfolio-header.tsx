'use client'

import { useState, type ReactNode } from 'react'
import { SiteHeader } from './site-header'
import { Passport } from './passport/passport'
import { About } from './about'

export function PortfolioHeader({ children }: { children: ReactNode }) {
  const [snow, setSnow] = useState(false)

  return (
    <div id="id">
      <SiteHeader snow={snow} onSnow={() => setSnow(value => !value)} />
      <main>
        <Passport snow={snow} />
        <About />
        {children}
      </main>
    </div>
  )
}
