import { ArrowUp, ArrowUpRight, Rss } from 'lucide-react'
import Link from 'next/link'
import { Wordmark } from './wordmark'

export function SiteFooter({ home = false }: { home?: boolean }) {
  return (
    <footer className="content-width site-footer">
      <Wordmark home={home}/>
      {!home && <a href="https://x.com/danizeres" className="small-link">@danizeres <ArrowUpRight size={14}/></a>}
      <a href="/feed.xml" className="small-link" aria-label="RSS feed"><Rss size={15}/></a>
      <Link href="#id" prefetch={false} className="small-link" aria-label="Back to top"><ArrowUp size={17}/></Link>
    </footer>
  )
}
