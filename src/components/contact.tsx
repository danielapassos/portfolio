'use client'

import { Check, Copy } from 'lucide-react'
import { FaGithub, FaLinkedin, FaXTwitter } from 'react-icons/fa6'
import { useEffect, useState, type DOMAttributes } from 'react'
import { playSound } from '@/lib/sounds'
import styles from './work.module.css'

const handle = '@danizeres'
const links = [
  { label: 'X', href: 'https://x.com/danizeres', Icon: FaXTwitter },
  { label: 'LinkedIn', href: 'https://linkedin.com/in/danipassos', Icon: FaLinkedin },
  { label: 'GitHub', href: 'https://github.com/danielapassos', Icon: FaGithub, newTab: true },
]

function buttonSounds(index: number, activate?: () => void): DOMAttributes<HTMLElement> {
  const tick = () => playSound('hover', .94 + .045 * index)
  return {
    onPointerEnter: event => {
      if (event.pointerType === 'mouse' && matchMedia('(any-hover: hover)').matches) tick()
    },
    onFocus: event => { if (event.currentTarget.matches(':focus-visible')) tick() },
    // Give a link its downstroke before navigation. Wait for release
    // on touch screens, where a finger may just be scrolling past.
    onPointerDown: event => {
      if (event.pointerType === 'mouse' && event.button === 0) playSound('press')
    },
    onPointerUp: event => {
      if (event.pointerType !== 'mouse' && event.isPrimary) playSound('press')
    },
    onClick: event => {
      if (!event.detail) playSound('press')
      activate?.()
    },
  }
}

export function Contact() {
  const [state, setState] = useState<'copy' | 'done' | 'manual'>('copy')
  useEffect(() => {
    if (state !== 'done') return
    const timer = setTimeout(() => setState('copy'), 1700)
    return () => clearTimeout(timer)
  }, [state])

  async function copy() {
    try {
      await navigator.clipboard.writeText(handle)
      setState('done')
    } catch {
      setState('manual')
    }
  }

  return (
    <div className={styles.contact}>
      {state === 'manual' ? (
        <input readOnly autoFocus value={handle} aria-label="Copy my handle"
          onFocus={e => e.currentTarget.select()} onBlur={() => setState('copy')} />
      ) : (
        <button {...buttonSounds(0, copy)} aria-label={'Copy ' + handle} title="Copy handle">
          <span aria-live="polite">{state === 'done' ? 'Copied' : handle}</span>
          {state === 'done' ? <Check size={15}/> : <Copy size={14}/>}
        </button>
      )}
      {links.map(({ label, href, Icon, newTab }, index) => (
        <a {...buttonSounds(index + 1)} key={label} href={href} title={label}
          target={newTab ? '_blank' : undefined} rel={newTab ? 'noopener noreferrer' : undefined}
          aria-label={newTab ? label + ' (opens in a new tab)' : label}><Icon size={16} /></a>
      ))}
    </div>
  )
}
