import type { Metadata } from 'next'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { ReadingList } from '@/components/writing/reading-list'
import styles from '@/components/writing/reading-list.module.css'

const description = 'Essays and interactive guides on developer relations, developer experience, and community building.'

export const metadata: Metadata = {
  title: 'Writing',
  description,
  openGraph: {
    type: 'website', url: '/writing', title: 'Writing · Dani Bauer', description, siteName: 'danizer.es',
    images: [{ url: '/images/postcards/social.jpg', width: 1200, height: 630, alt: 'A postcard with travel stamps' }],
  },
  alternates: { canonical: '/writing', types: { 'application/rss+xml': '/feed.xml' } },
}

export default function Archive() {
  return (
    <div id="id">
      <SiteHeader reading />
      <main className={'content-width ' + styles.archive}>
        <h1>Writing</h1>
        <ReadingList />
      </main>
      <SiteFooter />
    </div>
  )
}
