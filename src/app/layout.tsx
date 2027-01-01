import './globals.css'
import { homeScript } from '@/components/editions/selection'
import { homeMode } from '@/components/editions/config'
import { site } from '@/lib/site'
import { cardScript } from '@/components/passport/card-edition'
import localFont from 'next/font/local'
import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/react'

const geist = localFont({ src: './fonts/GeistVF.woff', variable: '--sans', weight: '100 900' })
const mono = localFont({ src: './fonts/GeistMonoVF.woff', variable: '--mono', weight: '100 900', preload: false })
const pencil = localFont({ src: './fonts/Caveat.woff2', variable: '--pencil', weight: '400 700', preload: false })
const terminal = localFont({ src: './fonts/DepartureMono.woff2', variable: '--terminal', weight: '400', preload: false })

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'Dani Bauer', template: '%s · Dani Bauer' },
  twitter: { card: 'summary_large_image', creator: '@danizeres' },
  alternates: { types: { 'application/rss+xml': '/feed.xml' } },
  icons: { icon: '/flower.svg' },
  robots: { index: false, follow: false },
}

// Set the color preference before the first paint. Reading also works with storage disabled.
const themeScript = `(() => {
  let mode
  try { mode = localStorage.getItem('danizer-theme') } catch {}
  if (mode === 'light' || mode === 'dark') document.documentElement.dataset.theme = mode
  else if (matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.theme = 'dark'
})()`

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: homeScript(homeMode) + cardScript + ';' + themeScript }} /></head>
      <body className={[geist.variable, mono.variable, terminal.variable, pencil.variable, 'antialiased'].join(' ')}>
        {children}
        {process.env.VERCEL && process.env.ENABLE_VERCEL_ANALYTICS === 'true' && <Analytics />}
      </body>
    </html>
  )
}
