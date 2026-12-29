import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { SiteHeader } from '@/components/site-header'
import { PostcardStudio } from '@/components/postcards/postcard-studio'

const hand = localFont({ src: '../../fonts/OoohBaby.woff2', variable: '--hand', adjustFontFallback: false })
const description = 'Make a postcard with Dani’s collection of travel stamps, club badges and vintage coasters. Write a note and save it to send to a friend.'
const url = '/projects/postcard-studio'

export const metadata: Metadata = {
  title: 'Postcard Studio',
  description,
  alternates: { canonical: url },
  openGraph: {
    type: 'website', url, title: 'Postcard Studio · Dani Bauer', description, siteName: 'danizer.es',
    images: [{ url: '/images/postcards/social.jpg', width: 1200, height: 630, alt: 'A handwritten postcard with travel stamps' }],
  },
}

export default function Postcards() {
  return (
    <div className={hand.variable}>
      <SiteHeader />
      <PostcardStudio />
    </div>
  )
}
