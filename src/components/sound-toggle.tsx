'use client'

import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { disableSounds, enableSounds, pauseHiddenPlayback, playSound, prepareSounds, soundPreference, wakeSounds } from '@/lib/sounds'

export function SoundToggle() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const speaker = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let saved = null
    try { saved = localStorage.getItem('danizer-sound') } catch {}
    setEnabled(soundPreference(saved))
  }, [])

  useEffect(() => {
    if (!enabled) return
    prepareSounds()
    function wake(event: Event) {
      // Tapping mute must never take over the phone's audio output.
      if (!speaker.current?.contains(event.target as Node)) wakeSounds(event)
    }
    const gestures = ['pointerdown', 'pointerup', 'pointercancel', 'click', 'keydown']
    for (const type of gestures) window.addEventListener(type, wake, { capture: true, passive: true })
    document.addEventListener('visibilitychange', pauseHiddenPlayback)
    return () => {
      for (const type of gestures) window.removeEventListener(type, wake, true)
      document.removeEventListener('visibilitychange', pauseHiddenPlayback)
      disableSounds()
    }
  }, [enabled])

  const on = enabled ?? true
  function toggle() {
    if (!on) {
      enableSounds()
      playSound('unmute')
    }
    setEnabled(!on)
    try { localStorage.setItem('danizer-sound', on ? 'off' : 'on') } catch {}
  }

  const Icon = on ? Volume2 : VolumeX
  return (
    <button ref={speaker} className="tool" type="button" onClick={toggle} aria-label="Sound effects"
      title={on ? 'Mute sound effects' : 'Enable sound effects'} aria-pressed={on}>
      <Icon size={17} strokeWidth={1.7} />
    </button>
  )
}
