import { notFound } from 'next/navigation'
import dynamic from 'next/dynamic'
import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { Cover, CopyLink, Outline } from '@/components/writing/article-tools'
import { BillboardStory, essayFonts } from '@/components/writing/billboard-essay'
import { DeveloperFunnel } from '@/components/writing/developer-funnel'
import stages from '@/content/funnel.json'
import styles from '@/components/writing/article.module.css'
import essay from '@/components/writing/billboards.module.css'
import { posts, published } from '@/lib/posts'

const Checklist = dynamic(() => import('@/components/writing/checklist'))

type Params = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return posts.map(({ slug }) => ({ slug }))
}

async function current({ params }: Params) {
  const { slug } = await params
  const post = posts.find(issue => issue.slug === slug)
  if (!post) notFound()
  return post
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const post = await current(props)
  const { title, description, href, cover: { src, alt, width, height } } = post
  return {
    title,
    description,
    alternates: { canonical: href, types: { 'application/rss+xml': '/feed.xml' } },
    openGraph: {
      title, description, url: href, type: 'article',
      publishedTime: post.date,
      images: [{ url: src, width, height, alt }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [src] },
  }
}

function asText(line: string) {
  return line.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').trim()
}

export default async function Article(props: Params) {
  const post = await current(props)
  const billboards = post.motif === 'photo-essay'
  const layout = billboards ? essay : styles
  const next = posts[(posts.indexOf(post) + 1) % posts.length]
  const sections: { anchor: string; heading: string }[] = []
  // The checked-in copy contains only editorial tags and reviewed links.
  // Assign stable section anchors here so the page and its outline stay in sync.
  const blocks = post.blocks.map((block, index) => {
    if (block.image) {
      if (post.motif === 'funnel' && block.image.src === '/images/receipts/funnel.avif') {
        return <DeveloperFunnel key="funnel" />
      }
      const image = (
        <Image {...block.image} alt={block.image.alt}
          sizes={billboards ? '(max-width: 632px) calc(100vw - 32px), 600px' : '(max-width: 610px) 92vw, 568px'}
          unoptimized={/\.(webp|gif)$/.test(block.image.src)} />
      )
      return (
        <figure key={block.image.src} className={layout.figure}>
          {billboards
            ? <a href={block.image.src} title="View full size" aria-haspopup="dialog">{image}</a>
            : image}
          {'caption' in block && typeof block.caption === 'string' &&
            <figcaption dangerouslySetInnerHTML={{ __html: block.caption }} />}
        </figure>
      )
    }
    if (post.motif === 'calendar' && block.html[0] === '<h3>Days 1-30</h3>') {
      const groups = block.html.flatMap((line, i) => line.startsWith('<ul>') ? [{
        heading: asText(block.html[i - 1]),
        items: Array.from(line.matchAll(/<li><p>(.*?)<\/p><\/li>/g), match => match[1]),
      }] : [])
      return <Checklist key="plan" groups={groups} />
    }
    const html = block.html.map(line => {
      if (post.motif === 'funnel' && line.startsWith('<h3>')) {
        const stage = stages.find(item => item.heading === asText(line))
        if (stage) return line.replace('<h3>', '<h3 id="' + stage.id + '" tabindex="-1">')
      }
      if (!line.startsWith('<h2>')) return line
      const anchor = 'section-' + (sections.length + 1)
      sections.push({ anchor, heading: asText(line) })
      return line.replace('<h2>', '<h2 id="' + anchor + '">')
    }).join('')
    return <div key={index} className={layout.prose} dangerouslySetInnerHTML={{ __html: html }} />
  })

  return (
    <div id="id" className={billboards ? essay.issue + ' ' + essayFonts : styles.issue}>
      <SiteHeader reading localTheme={billboards ? 'dark' : undefined} />
      <main>
        <article>
          <header className={layout.masthead}>
            <h1>{post.title}</h1>
            <time dateTime={post.date}>{published(post.date, true)}</time>
            {billboards && <span className={essay.duration}>{post.minutes} min read</span>}
          </header>
          <div className={layout.page}>
            {billboards ? <BillboardStory post={post} blocks={blocks} /> : blocks}
            {sections.length > 1 && <Outline sections={sections} />}
            <div className={styles.signOff}>
              <Link href="/writing" className="small-link"><ArrowLeft size={15} /> All writing</Link>
              {!billboards && <span>{post.minutes} min read</span>}
              <Cover cover={post.cover} />
              <CopyLink />
            </div>
            <Link href={next.href} prefetch={false} className={styles.next}>
              <span><small>Read next</small>{next.title}</span>
              <ArrowRight size={19}/>
            </Link>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
