import { existsSync } from 'node:fs'
import type { ReactNode } from 'react'
import localFont from 'next/font/local'
import type { Post } from '@/lib/posts'
import { CityTeasers } from './city-teasers'
import { PhotoViewer } from './photo-viewer'
import styles from './billboards.module.css'

const display = localFont({
  src: [
    { path: '../../app/fonts/InstrumentSerif.woff2', weight: '400', style: 'normal' },
    { path: '../../app/fonts/InstrumentSerif-Italic.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--headline',
  preload: false,
})
const hand = localFont({
  src: '../../app/fonts/Kalam.woff2',
  weight: '400',
  variable: '--hand',
  preload: false,
})

export const essayFonts = [display.variable, hand.variable].join(' ')

export function BillboardStory({ post, blocks }: { post: Post; blocks: ReactNode[] }) {
  const photos = post.blocks.flatMap(block => block.image ? [block.image] : [])
  const story = []
  // Consecutive photos are a single spread. Keep the document order on narrow screens.
  for (let i = 0; i < blocks.length; i++) {
    const start = i
    if (post.blocks[i].image) {
      while (post.blocks[i + 1]?.image) i++
    }
    if (i === start) {
      story.push(blocks[i])
    } else {
      story.push(<div className={styles.spread} key={'spread-' + start}>{blocks.slice(start, i + 1)}</div>)
    }
  }
  return (
    <>
      {['billboards-cities.mp4', 'billboards-poster.jpg', 'billboards-credits.txt']
        .every(name => existsSync('public/videos/' + name)) && <CityTeasers />}
      <PhotoViewer photos={photos}>{story}</PhotoViewer>
    </>
  )
}
