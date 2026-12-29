'use client'

import { useEffect, useState } from 'react'
import styles from './checklist.module.css'

const storageName = 'danizer-plan-v1'
type Group = { heading: string; items: string[] }

export default function Checklist({ groups }: { groups: Group[] }) {
  const [done, setDone] = useState<string[]>([])
  const [privateMode, setPrivateMode] = useState(false)
  const items = groups.flatMap(group => group.items)

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageName) || '[]')
      if (Array.isArray(saved)) setDone(groups.flatMap(g => g.items).filter(item => saved.includes(item)))
    } catch {
      setPrivateMode(true)
    }
  }, [groups])

  function update(next: string[]) {
    setDone(next)
    try { localStorage.setItem(storageName, JSON.stringify(next)) } catch { setPrivateMode(true) }
  }

  return (
    <div className={styles.plan}>
      <div className={styles.score}>
        <span role="status">{done.length} of {items.length} done</span>
        <progress max={items.length} value={done.length} aria-label="Progress on the 90-day plan" />
        <button disabled={!done.length} onClick={() => update([])}>Reset</button>
      </div>
      {groups.map(({ heading, items }) => (
        <fieldset key={heading}>
          <legend>{heading}</legend>
          {items.map(item => (
            <label key={item}>
              <input type="checkbox" checked={done.includes(item)} onChange={e =>
                update(e.target.checked ? [...done, item] : done.filter(value => value !== item))} />
              <span dangerouslySetInnerHTML={{ __html: item }} />
            </label>
          ))}
        </fieldset>
      ))}
      <small>{privateMode ? 'Progress lasts until you leave this page.' : 'Progress is saved in this browser.'}</small>
    </div>
  )
}
