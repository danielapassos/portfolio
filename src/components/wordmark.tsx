import Image from 'next/image'
import Link from 'next/link'

export function Flower({ size = 20 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" fill="currentColor">
      <path fillRule="evenodd" d="M24 16C6-9-9 6 16 24-9 42 6 57 24 32 42 57 57 42 32 24 57 6 42-9 24 16ZM24 20a4 4 0 1 1 0 8 4 4 0 1 1 0-8Z" />
    </svg>
  )
}

export function Wordmark({ home = false }: { home?: boolean }) {
  return (
    <Link href={home ? '#id' : '/'} prefetch={false} aria-label="Dani Bauer, home" className="wordmark">
      <Image src="/images/passport/stickers/computer.webp" alt="" width={48} height={48} unoptimized />
      <span>Dani Bauer</span>
    </Link>
  )
}
