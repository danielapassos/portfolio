'use client'

import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import styles from './billboards.module.css'

// Both cuts share one timeline so changing cities never flashes a loading screen.
const cities = ['San Francisco', 'New York']
const cut = 12

export function CityTeasers() {
  const player = useRef<HTMLVideoElement>(null)
  const wantsPlayback = useRef(false)
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [city, setCity] = useState(0)

  useEffect(() => {
    const video = player.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let inView = false
    function sync() {
      if (inView && !document.hidden && wantsPlayback.current) {
        // Low Power Mode can require a tap even for muted video.
        video.play().catch(() => setPlaying(!video.paused))
      } else {
        video.pause()
      }
    }
    function preference() {
      wantsPlayback.current = !motion.matches
      sync()
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .2
      sync()
    }, { threshold: .2 })
    preference()
    observer.observe(video)
    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', preference)
    setReady(true)
    return () => {
      observer.disconnect()
      video.pause()
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener('change', preference)
    }
  }, [])

  function play(index?: number) {
    const video = player.current!
    if (index !== undefined) video.currentTime = index * cut
    wantsPlayback.current = true
    video.play().catch(() => setPlaying(!video.paused))
  }

  function toggle() {
    const video = player.current!
    if (video.paused) return play()
    wantsPlayback.current = false
    video.pause()
  }

  return (
    <div className={styles.film} role="group" aria-label="Bad Billboards teasers">
      <video ref={player} src="/videos/billboards-cities.mp4" poster="/videos/billboards-poster.jpg"
        width={1280} height={720} playsInline loop muted={muted} controls={!ready} preload="metadata"
        aria-label="Animated tours of billboards in San Francisco and New York"
        aria-describedby="film-description"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onClick={ready ? toggle : undefined}
        onTimeUpdate={event => setCity(event.currentTarget.currentTime >= cut ? 1 : 0)} />
      <span id="film-description" className="sr-only">
        In San Francisco, a rooftop ad rotates as a train passes. The city grows around a red
        Bad Billboards sign. In New York, the skyline lights up at dusk. We cross the Brooklyn
        Bridge, pass the Pepsi-Cola sign in Queens and watch a red sign lift off a curved
        display in Times Square. Both tours end with a shared link to badbillboards.com.
      </span>
      <div className={styles.transport}>
        {ready && cities.map((name, index) => (
          <button key={name} aria-pressed={index === city} onClick={() => play(index)}>{name}</button>
        ))}
        <a href="/videos/billboards-credits.txt" target="_blank" rel="noreferrer" aria-label="Video credits">Credits</a>
        {ready && <>
          <button aria-label={muted ? 'Unmute video' : 'Mute video'} onClick={() => setMuted(!muted)}>
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <button aria-label={playing ? 'Pause video' : 'Play video'} onClick={toggle}>
            {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
          </button>
        </>}
      </div>
    </div>
  )
}
