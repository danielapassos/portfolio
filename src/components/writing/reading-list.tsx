import Link from 'next/link'
import { posts, published } from '@/lib/posts'
import styles from './reading-list.module.css'

export function ReadingList({ showDates = true }: { showDates?: boolean }) {
  return (
    <ol className={styles.list}>
      {posts.map(post => (
        <li key={post.slug}>
          <Link href={post.href} prefetch={false}>
            <span>{post.title}</span>
            {showDates && <time dateTime={post.date}>{published(post.date)}</time>}
          </Link>
        </li>
      ))}
    </ol>
  )
}

export function Writing() {
  return (
    <section className={'content-width index-group ' + styles.home} id="writing" aria-labelledby="writing-title">
      <h2 id="writing-title"><Link href="/writing">Writing</Link></h2>
      <ReadingList showDates={false} />
    </section>
  )
}
