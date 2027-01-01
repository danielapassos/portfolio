import type { Metadata } from 'next'
import { existsSync } from 'node:fs'
import { site } from '@/lib/site'
import dynamic from 'next/dynamic'
import { Writing } from '@/components/writing/reading-list'
import { PortfolioHeader } from '@/components/portfolio-header'
import { TunnelArrival } from '@/components/effects/arrival'
import { weatherArt } from '@/components/effects/catalog'
import projects from '@/content/work-projects.json'
import { Building } from '@/components/building'
import { HomeEditions } from '@/components/editions/home'
import { homeMode, opening } from '@/components/editions/config'
import { experience, Work } from '@/components/work'
import { SiteFooter } from '@/components/site-footer'
import { ReceiptRoll } from '@/components/receipt/receipt-roll'
import { ticket } from '@/components/receipt/ticket'
import { getContributions, githubProfile } from '@/lib/github'
import { posts, readingReceipt } from '@/lib/posts'

const Making = dynamic(() => import('@/components/making'))

const description = 'Dani Bauer leads Developer and Builder Engagement at OpenAI. Find her writing on developer relations, communities and building for developers.'
// Next resolves the poster against metadataBase, but passes video URLs through as supplied.
const preview = site + '/videos/pearl-id.mp4'

export const metadata: Metadata = {
  description,
  openGraph: {
    title: 'Dani Bauer',
    siteName: 'danizer.es',
    description,
    locale: 'en_US',
    type: 'website',
    url: '/',
    images: [{ url: '/images/postcards/social.jpg', width: 1200, height: 630, alt: 'A postcard with travel stamps' }],
    videos: existsSync('public/videos/pearl-id.mp4')
      ? [{ url: preview, type: 'video/mp4', width: 1200, height: 630 }]
      : undefined,
  },
  alternates: { canonical: '/', types: { 'application/rss+xml': '/feed.xml' } },
}

export const revalidate = 3600

export default async function Home() {
  const contributions = await getContributions()
  const making = projects.length > 0 && <Making projects={projects} />
  const calendar = { data: contributions, profile: githubProfile(contributions) }
  const building = <Building {...calendar} />
  const sections = (
    <>
      {building}
      <Writing />
    </>
  )
  const footer = (
    <ReceiptRoll items={readingReceipt} fallback={ticket(readingReceipt)}>
      <SiteFooter home />
    </ReceiptRoll>
  )
  const original = (
    <>
      {(opening === 'lightning' || opening === 'rain') &&
        <link rel="preload" as="image" href={weatherArt.storm} media="(prefers-reduced-motion: no-preference)" />}
      {opening === 'rain' &&
        <link rel="preload" as="image" href={weatherArt.beads} media="(prefers-reduced-motion: no-preference)" />}
      {opening === 'tunnel' && <TunnelArrival />}
      <PortfolioHeader opening={opening}>
        {making}
        {sections}
        <Work />
      </PortfolioHeader>
      {footer}
    </>
  )
  if (homeMode === 'original') return original
  const stories = posts.map(({ title, href }) => ({ title, href }))
  return (
    <HomeEditions
      mode={homeMode}
      profile={{ name: 'Dani Bauer', roles: experience, stories }}
      activity={<Building {...calendar} terminal />}
    >
      {original}
    </HomeEditions>
  )
}
