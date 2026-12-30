import { ArrowUp, ArrowUpRight, Rss } from 'lucide-react'
import Link from 'next/link'
import { portfolioRepo } from '@/lib/shortcuts'
import { SoundToggle } from './sound-toggle'
import { Wordmark } from './wordmark'

export function SiteFooter({ home = false }: { home?: boolean }) {
  return (
    <footer className="content-width site-footer">
      <Wordmark home={home}/>
      {home && <a href="/kit/index.html" className="small-link">Asset kit <ArrowUpRight size={14} /></a>}
      {!home && <a href="https://x.com/danizeres" className="small-link">@danizeres <ArrowUpRight size={14}/></a>}
      {home && <SoundToggle />}
      <a href="/feed.xml" className="small-link" aria-label="RSS feed"><Rss size={15}/></a>
      <Link href="#id" prefetch={false} className="small-link" aria-label="Back to top"><ArrowUp size={17}/></Link>
      {home && (
        <div className="footer-source">
          <a href={portfolioRepo} target="_blank" rel="noopener noreferrer" className="small-link">
            Fork portfolio <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      )}
    </footer>
  )
}
