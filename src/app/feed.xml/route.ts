import { posts } from '@/lib/posts'
import { site } from '@/lib/site'

export const dynamic = 'force-static'

function xml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

export function GET() {
  const entries = posts.map(post => {
    const link = xml(site + post.href)
    return `<item>
      <title>${xml(post.title)}</title>
      <link>${link}</link>
      <guid>${link}</guid>
      <description>${xml(post.description)}</description>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
    </item>`
  })
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Dani Bauer · Writing</title>
    <description>Developer relations, communities and building for developers.</description>
    <language>en</language>
    <link>${site}/writing</link>
    <atom:link href="${site}/feed.xml" rel="self" type="application/rss+xml"/>
    ${entries.join('\n    ')}
  </channel>
</rss>`
  return new Response(feed, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  })
}
