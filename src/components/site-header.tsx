'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Moon, Snowflake, Sun } from 'lucide-react'
import { Wordmark } from './wordmark'
import { SoundToggle } from './sound-toggle'

interface HeaderProps {
  snow?: boolean
  onSnow?: () => void
  reading?: boolean
  localTheme?: 'light' | 'dark'
}

export function SiteHeader({ snow, onSnow, reading = false, localTheme }: HeaderProps) {
  const [dark, setDark] = useState(localTheme === 'dark')
  const isHome = Boolean(onSnow)
  useEffect(() => {
    setDark((localTheme ?? document.documentElement.dataset.theme) === 'dark')
  }, [localTheme])

  function changeTheme() {
    const mode = dark ? 'light' : 'dark'
    setDark(!dark)
    if (localTheme) return
    document.documentElement.dataset.theme = mode
    try { localStorage.setItem('danizer-theme', mode) } catch {}
  }

  return (
    <header className={reading ? 'site-header reading-header' : 'site-header'}
      data-local-theme={localTheme && (dark ? 'dark' : 'light')}>
      <Wordmark home={isHome} />
      {!reading && <nav aria-label="Main">
        <Link href={isHome ? '#about' : '/#about'}>About</Link>
        <Link href={isHome ? '#building' : '/#building'}>Building</Link>
        <Link href="/writing">Writing</Link>
      </nav>}
      <div className="tools">
        {isHome && <SoundToggle />}
        {onSnow && (
          <button className="tool weather" title={snow ? 'Clear snow' : 'Let it snow'}
            onClick={onSnow} aria-pressed={snow} aria-label="Snow">
            <Snowflake size={17} strokeWidth={1.7} />
          </button>
        )}
        <button className="tool" onClick={changeTheme} aria-label={dark ? 'Light mode' : 'Dark mode'}
          title={dark ? 'Light mode' : 'Dark mode'}>
          {dark ? <Sun size={16} strokeWidth={1.7} /> : <Moon size={16} strokeWidth={1.7} />}
        </button>
      </div>
    </header>
  )
}
