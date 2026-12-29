'use client'

import Image from 'next/image'
import { useRef, useState, type MouseEvent, type ReactNode, type Touch } from 'react'
import { ArrowLeft, ArrowRight, Download, X } from 'lucide-react'
import type { Post } from '@/lib/posts'
import styles from './billboards.module.css'

type ViewerProps = { photos: Post['cover'][]; children: ReactNode }

export function PhotoViewer({ photos, children }: ViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const swipe = useRef<Touch | null>(null)
  const [index, setIndex] = useState<number | null>(null)
  const photo = index === null ? null : photos[index]

  // Figure links still open the original with a modifier key or without JavaScript.
  function open(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    const anchor = (event.target as Element).closest('figure > a')
    if (!anchor || !dialog.current?.showModal) return
    const selected = photos.findIndex(item => item.src === anchor.getAttribute('href'))
    if (selected < 0) return
    event.preventDefault()
    setIndex(selected)
    dialog.current.showModal()
  }

  function step(direction: number) {
    setIndex(current => current === null ? null : (current + direction + photos.length) % photos.length)
  }

  return (
    <>
      <div className={styles.story} onClick={open}>{children}</div>
      <dialog ref={dialog} className={styles.viewer} aria-label="Article photos"
        onClose={() => setIndex(null)}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft') step(-1)
          if (event.key === 'ArrowRight') step(1)
        }}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}
        onTouchStart={event => { swipe.current = event.touches.length === 1 ? event.touches[0] : null }}
        onTouchEnd={event => {
          const start = swipe.current
          swipe.current = null
          if (!start || (window.visualViewport?.scale ?? 1) > 1) return
          const end = event.changedTouches[0]
          const dx = end.clientX - start.clientX
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) step(dx < 0 ? 1 : -1)
        }}>
        <button className={styles.close} aria-label="Close photo" onClick={() => dialog.current?.close()}><X size={22} /></button>
        {photo && index !== null && (
          <>
            <a className={styles.download} href={photo.src} download aria-label="Download original photo"><Download size={20} /></a>
            <Image {...photo} alt={photo.alt} key={photo.src} unoptimized loading="eager" />
            <div className={styles.controls}>
              <button aria-label="Previous photo" onClick={() => step(-1)}><ArrowLeft size={21} /></button>
              <span aria-live="polite" aria-atomic="true">{String(index + 1).padStart(2, '0')} / {photos.length}</span>
              <button aria-label="Next photo" onClick={() => step(1)}><ArrowRight size={21} /></button>
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
