'use client'

import { Check, Pin, Shuffle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cardStorage, defaultCard, editions, readPreference, roundStorage, type CardEdition, type CardPreference } from './card-edition'
import styles from './card-options.module.css'

const titles: Record<CardEdition, string> = {
  ltu: 'Lithuanian ID',
  rg: 'Classic Brazilian RG',
  cin: 'Brazilian CIN',
  classic: 'Engraved ID',
}

export function CardOptions() {
  const [choice, setChoice] = useState<CardPreference>(defaultCard)
  const [open, setOpen] = useState(false)
  const [temporary, setTemporary] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const shuffle = choice === 'shuffle'

  useEffect(() => { setChoice(readPreference()) }, [])
  useEffect(() => {
    if (!open) return
    function dismiss(event: Event) {
      if (!panel.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  function select(next: CardPreference) {
    if (next !== 'shuffle') document.documentElement.dataset.card = next
    setChoice(next)
    try {
      localStorage.setItem(cardStorage, next)
      // Count the pinned design as the first card in the new round.
      const current = document.documentElement.dataset.card
      if (next === 'shuffle' && editions.some(id => id === current)) {
        localStorage.setItem(roundStorage, JSON.stringify([current]))
      }
      setTemporary(false)
    } catch { setTemporary(true) }
  }

  return (
    <div className={styles.root} ref={panel} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        setOpen(false)
        trigger.current?.focus()
      }
    }}>
      <button type="button" className={styles.trigger} ref={trigger} aria-label="Card settings"
        title="Card settings" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        {shuffle ? <Shuffle size={18} /> : <Pin size={18} />}
      </button>
      {open && <div className={styles.menu} role="group" aria-label="ID preference">
        <button type="button" role="switch" aria-checked={shuffle} onClick={() => {
          const face = editions.find(id => id === document.documentElement.dataset.card)
          select(shuffle ? face ?? 'rg' : 'shuffle')
        }}>
          Shuffle on refresh <span className={styles.switch} aria-hidden="true" />
        </button>
        {editions.map(id => <button key={id} type="button" aria-pressed={choice === id} onClick={() => select(id)}>
          {titles[id]} {choice === id && <Check size={16} aria-hidden="true" />}
        </button>)}
        {temporary && <p role="status">Storage is off. This choice lasts until you reload.</p>}
      </div>}
    </div>
  )
}
