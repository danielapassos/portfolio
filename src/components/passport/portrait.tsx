import Image from 'next/image'
import styles from './id-front.module.css'

export function Portrait({ className = styles.photo }: { className?: string }) {
  return (
    <span className={`${className} ${styles.sample}`}>
      <Image src="/images/passport/stickers/computer.webp" width={259} height={260}
        priority unoptimized alt="" draggable={false} />
    </span>
  )
}
