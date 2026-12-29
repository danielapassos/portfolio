'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Check, Copy, ImageIcon, X } from 'lucide-react'
import type { Post } from '@/lib/posts'
import styles from './article.module.css'

export function Cover({ cover }: { cover: Post['cover'] }) {
  const modal = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button className="small-link" onClick={() => modal.current?.showModal()}
        title="View the original cover" aria-label="View the original cover">
        <ImageIcon size={14} /> View cover
      </button>
      <dialog className={styles.modal} ref={modal} aria-label="Original cover"
        onClick={event => { if (event.target === event.currentTarget) modal.current?.close() }}>
        <div>
          <button aria-label="Close cover" onClick={() => modal.current?.close()}><X size={21}/></button>
          <Image {...cover} alt={cover.alt} sizes="(max-width: 900px) 92vw, 880px" />
        </div>
      </dialog>
    </>
  )
}

export function CopyLink() {
  const [state, setState] = useState<'ready' | 'copied' | 'manual'>('ready')
  useEffect(() => {
    if (state !== 'copied') return
    const handle = setTimeout(() => setState('ready'), 2300)
    return () => clearTimeout(handle)
  }, [state])

  async function copy() {
    try {
      await navigator.clipboard.writeText(location.origin + location.pathname)
      setState('copied')
    } catch {
      setState('manual')
    }
  }

  if (state === 'manual') {
    return <input className={styles.manual} aria-label="Select and copy the article address"
      readOnly autoFocus onFocus={event => event.target.select()} onBlur={() => setState('ready')}
      value={location.origin + location.pathname} />
  }

  return (
    <button className="small-link" onClick={copy} aria-live="polite">
      {state === 'copied' ? <><Check size={14}/> Copied</> : <><Copy size={14}/> Copy link</>}
    </button>
  )
}

export function Outline({ sections }: { sections: { anchor: string; heading: string }[] }) {
  const [active, setActive] = useState(-1)
  useEffect(() => {
    const items = sections.map(({ anchor }) => document.getElementById(anchor))
    function update() {
      const threshold = window.innerHeight / 3
      let index = -1
      items.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= threshold) index = i
      })
      setActive(index)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [sections])

  return (
    <nav className={styles.outline} aria-label="Article sections">
      {[{ anchor: 'id', heading: 'Introduction' }, ...sections].map(({ anchor, heading }, i) => (
        <Link key={anchor} href={'#' + anchor} prefetch={false}
          aria-label={heading} aria-current={active === i - 1 ? 'location' : undefined}>
          <span>{heading}</span>
        </Link>
      ))}
    </nav>
  )
}
