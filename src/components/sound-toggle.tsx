'use client'

import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { disableSounds, enableSounds, playSound, soundPreference, syncSoundOutput, wakeSounds } from '@/lib/sounds'

export function SoundToggle() {
  const [enabled, setEnabled] = useState(true)
  const active = useRef(true)
  const speaker = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let saved = null
    try { saved = localStorage.getItem('danizer-sound') } catch {}
    active.current = soundPreference(saved)
    setEnabled(active.current)
    function sync() {
      if (active.current) syncSoundOutput()
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) sync()
    }
    sync()
    function wake(event: Event) {
      // Tapping mute must never take over the phone's audio output.
      if (active.current && !speaker.current?.contains(event.target as Node)) wakeSounds(event)
    }
    const gestures = ['pointerdown', 'pointerup', 'pointercancel', 'click', 'keydown']
    for (const type of gestures) window.addEventListener(type, wake, { capture: true, passive: true })
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('pageshow', restore)
    return () => {
      for (const type of gestures) window.removeEventListener(type, wake, true)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pageshow', restore)
      disableSounds()
    }
  }, [])

  function toggle() {
    active.current = !active.current
    setEnabled(active.current)
    if (active.current) {
      enableSounds()
      playSound('unmute')
    } else {
      disableSounds()
    }
    try { localStorage.setItem('danizer-sound', active.current ? 'on' : 'off') } catch {}
  }

  const Icon = enabled ? Volume2 : VolumeX
  return (
    <button ref={speaker} className="tool" type="button" onClick={toggle} aria-label="Sound effects"
      title={enabled ? 'Mute sound effects' : 'Enable sound effects'} aria-pressed={enabled}>
      <Icon size={17} strokeWidth={1.7} />
    </button>
  )
}
