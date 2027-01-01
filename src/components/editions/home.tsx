'use client'

import dynamic from 'next/dynamic'
import { useLayoutEffect, useState, type ReactNode } from 'react'
import { profiles } from '@/lib/shortcuts'
import { chooseHome, editions, type Mode } from './selection'
import { SkinNote } from './skin-note'
import css from './home.module.css'

function HoldingPage() {
  return <div className={css.holding} aria-hidden="true" />
}

const Terminal = dynamic(() => import('./terminal'), { loading: HoldingPage })

type Story = { title: string; href: string }
export type Profile = {
  name: string
  roles: { company: string, title: string }[]
  stories: Story[]
}

type Props = {
  mode: Mode
  profile: Profile
  children: ReactNode
  activity: ReactNode
}

export function HomeEditions({ mode, profile, children, activity }: Props) {
  const [home, setHome] = useState<ReturnType<typeof chooseHome>>()
  const edition = home?.edition
  useLayoutEffect(() => {
    function select() {
      setHome(chooseHome(mode, editions))
    }
    select()
    // The links on printed release receipts can take you back to a
    // particular demo even when you opened a different version of the site.
    function follow() {
      if (!/^#(id|visas|stickers|snow)$/.test(location.hash)) return
      select()
      const dest = location.hash === '#snow' ? 'about' : 'id'
      requestAnimationFrame(() => document.getElementById(dest)?.scrollIntoView())
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [mode])

  useLayoutEffect(() => {
    // An initial fragment may have been resolved before its section
    // mounted. Follow it once, leaving later in-page navigation native.
    if (edition !== 'original' || !location.hash || location.hash === '#id') return
    const dest = location.hash === '#snow' ? 'about' : location.hash.slice(1)
    document.getElementById(dest)?.scrollIntoView({ behavior: 'instant' })
  }, [edition])

  // The index works without scripting and keeps all post URLs in the HTML.
  if (!edition) return (
    <>
    <HoldingPage />
    <main className={css.index}>
      <h1>{profile.name}</h1>
      <p>{profile.roles[0]?.title} at {profile.roles[0]?.company}</p>
      <nav className={css.profiles}>
        {Object.entries(profiles).map(([label, href]) => <a href={href} key={label}>{label}</a>)}
      </nav>
      <h2>Writing</h2>
      {profile.stories.map(story => <a key={story.href} href={story.href}>{story.title}</a>)}
    </main>
    </>
  )
  if (edition === 'original') return <>{children}<SkinNote /></>
  return <Terminal {...profile} activity={activity} />
}
