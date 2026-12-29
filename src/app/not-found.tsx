import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="content-width pt-32">
        <span className="text-sm">404</span>
        <h1 className="mt-2 mb-8 text-4xl tracking-tight">This page is missing.</h1>
        <Link href="/writing" className="small-link"><ArrowLeft size={16} /> Browse the writing archive</Link>
      </main>
    </>
  )
}
