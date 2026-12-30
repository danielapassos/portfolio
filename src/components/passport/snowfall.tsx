'use client'

import { useEffect, useRef } from 'react'
import { playMotion, playSound } from '@/lib/sounds'
import styles from './passport.module.css'
import { snowTuft } from './snowdrift'
import { smooth } from './snow-texture'
import { jumpDuration, skiRun } from './skier'
import { landButton, prepareDrop, snowDump } from './snow-dump'

// Only the occasional close flake is large enough to see its six branches.
function crystal(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, turn: number, dark: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.beginPath()
  for (let arm = 0; arm < 6; arm++) {
    ctx.moveTo(0, 0)
    ctx.lineTo(0, radius)
    ctx.moveTo(-.25 * radius, .79 * radius)
    ctx.lineTo(0, .55 * radius)
    ctx.lineTo(.25 * radius, .79 * radius)
    ctx.rotate(Math.PI / 3)
  }
  ctx.lineCap = 'round'
  ctx.lineWidth = .8
  ctx.strokeStyle = dark ? 'rgba(236,246,255,.64)' : 'rgba(124,151,184,.59)'
  ctx.stroke()
  ctx.restore()
}

export function Snowfall({ bio = false }: { bio?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const skier = useRef<HTMLButtonElement>(null)
  const jumped = useRef(-Infinity)
  function jump() {
    const now = performance.now()
    if (now - jumped.current < jumpDuration) return
    jumped.current = now
    playSound('jump')
  }
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const tuft = snowTuft()
    const near = bio ? snowTuft(true) : tuft
    const surface = bio ? canvas.parentElement : null
    const section = surface?.closest('section')
    const heading = surface?.querySelector('h1')
    const layer = surface?.querySelector<HTMLCanvasElement>('[data-layer=bio] canvas')
    const powder = layer?.parentElement
    const target = skier.current
    let waiting = powder && !media.matches ? prepareDrop() : undefined
    let dump: ReturnType<typeof snowDump> | undefined
    if (waiting && section) section.dataset.snowDrop = 'waiting'
    function finishDrop() {
      section?.removeAttribute('data-snow-drop')
      section?.querySelectorAll<HTMLElement>('[data-airborne]').forEach(landButton)
    }
    function settle() {
      finishDrop()
      waiting = undefined
      dump = undefined
      if (powder) {
        powder.style.opacity = '1'
        powder.style.mask = ''
      }
    }
    if (media.matches) settle()
    const flakes = Array.from({ length: bio ? 1450 : 290 }, () => ({
      x: Math.random(), y: Math.random(), size: Math.random(), t: Math.random() * 2 * Math.PI,
    }))
    let last = 0
    let handle = 0
    let visible = bio
    let width = 0
    let height = 0
    let aboutTop = 0
    let textTop = 0
    let firstLine = 0
    let baseline = 0
    let snowEnd = 0
    let falloff = 0
    let count = 0
    let scroll = window.scrollY
    let gust = 0
    let density = 0
    let targetDensity = 0
    let phase = 0
    let skiX: number | undefined

    const layout = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (surface && section && heading) {
        aboutTop = section.getBoundingClientRect().top + window.scrollY
        const text = heading.getBoundingClientRect()
        textTop = text.top + window.scrollY
        firstLine = parseFloat(getComputedStyle(heading).lineHeight) || text.height / 3
        baseline = text.bottom + window.scrollY
        if (dump) settle()
        // Let a few flakes drift over the calendar. The wider fade starts
        // in the powder, so there is no visible seam at the section edge.
        const drift = Math.min(160, height * .36)
        snowEnd = surface.getBoundingClientRect().bottom + window.scrollY + drift
        falloff = drift * 1.6
      }
      const area = Math.max(1, width * height)
      count = Math.min(flakes.length, Math.ceil(bio ? area / 645 : width / 5))
      // Cap the moving layer on large Retina displays. The static powder
      // keeps its own full resolution for the lettering and brush strokes.
      const ratio = bio ? Math.min(2, window.devicePixelRatio, Math.sqrt(2_400_000 / area)) : 1
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      update()
    }
    const render = (time: number) => {
      // Paint on every display refresh. A stalled frame or a return from a
      // background tab should never send the flakes leaping down the page.
      const interval = last ? time - last : 0
      const elapsed = Math.min(interval, 48)
      last = time
      phase += elapsed * (bio ? .001 : .0006)
      const dark = document.documentElement.dataset.theme === 'dark'
      ctx.clearRect(0, 0, width, height)

      // A wheel notch or an anchor jump should feel like a change in the
      // wind. Keep the flakes moving independently of the page underneath.
      const distance = window.scrollY
      const lag = bio ? Math.max(-145, Math.min(145, distance - scroll)) : 0
      // The skier catches up to the page even if the browser missed a frame.
      // Limit the impulse on the airborne flakes separately.
      const ease = 1 - Math.exp(-interval / 92)
      const delta = lag * (1 - Math.exp(-elapsed / 92))
      scroll = distance - lag * (1 - ease)
      gust = gust * Math.exp(-elapsed / 280) + delta * .075
      density += (targetDensity - density) * ease
      // A few early grains, then a faster buildup as the bio fills the
      // screen. Each has its own fade so direction changes stay continuous.
      const front = .12 + .66 * density + .35 * density ** 3
      const n = bio ? Math.min(count, Math.ceil(count * front)) : count
      const alpha = dark ? .72 : 1
      if (powder && heading && (waiting || dump)) {
        const top = textTop - distance
        const viewport = Math.min(height, window.innerHeight)
        if (powder.hasAttribute('data-clearing') || baseline < distance) settle()
        // Drop the load as soon as the first line clears the bottom edge.
        else if (waiting && top + firstLine <= viewport && layer?.style.opacity === '1') {
          dump = snowDump(powder, heading, tuft, viewport, waiting)
          if (section) section.dataset.snowDrop = 'falling'
          waiting = undefined
          playSound('snow')
        }
        if (dump?.(ctx, time, top)) settle()
      }
      if (target) {
        const position = skiRun(ctx, width, height, baseline - distance, baseline - scroll, dark, time - jumped.current)
        if (position && position.x >= 0 && position.x <= width && position.y < height) {
          if (skiX !== undefined && interval > 0 && !position.airborne) {
            const speed = Math.abs(position.x - skiX) / interval
            if (speed > .018) void playMotion('glide', speed, 2 * position.x / width - 1)
          }
          skiX = position.x
          target.style.transform = `translate3d(${position.x}px,${position.y}px,0)`
          if (target.hidden) target.hidden = false
        } else {
          skiX = undefined
          if (!target.hidden) target.hidden = true
        }
      }
      ctx.globalAlpha = alpha
      for (let i = 0; i < n; i++) {
        const f = flakes[i]
        const fall = bio
          ? elapsed * (.019 + f.size * .056) / height
          : elapsed * (.000023 + f.size * .000046)
        f.y = (1 + f.y + fall + delta * (.025 + .07 * f.size) / height) % 1
        const y = f.y * height
        if (bio) {
          const edge = Math.min(f.y / .09, (1 - f.y) / .09, (snowEnd - distance - y) / falloff)
          if (edge <= 0) continue
          ctx.globalAlpha = alpha * smooth(edge) * smooth((front - i / count) / .13)
        }
        const sway = Math.sin(f.t + phase * (bio ? .55 + .5 * f.size : 1))
        const breeze = bio ? 8 * Math.sin(.63 * phase - 3.4 * f.y) : 0
        const x = f.x * width + breeze + (bio ? 7 + (10 + gust) * f.size : 18) * sway
        if (bio && i % 112 === 54) {
          crystal(ctx, x, y, 3.3 + 2.8 * f.size, f.t + phase * .3 * Math.cos(f.t), dark)
          continue
        }
        const close = bio && f.size > .91
        const r = bio ? (dark ? 1 : 1.25) + (1.9 + density) * f.size ** 3 : 1 + 3.1 * f.size ** 4
        ctx.drawImage(close ? near : tuft, x - r, y - r, 2 * r, 2 * r)
      }
      handle = requestAnimationFrame(render)
    }
    const update = () => {
      // Scroll restoration can run before the first ResizeObserver callback.
      // A zero baseline then makes even a one-pixel scroll skip the drop.
      if (surface && height) {
        const distance = Math.max(0, window.scrollY)
        visible = distance > 0 && distance < snowEnd
        const taper = smooth((snowEnd - distance) / Math.max(1, Math.min(650, height * .78)))
        targetDensity = Math.min(1, distance / Math.max(1, aboutTop * .82)) * taper
        surface.style.setProperty('--flurry', String(smooth(distance / 36) * taper))
        if ((waiting || dump) && (media.matches || distance > baseline || (dump && !visible))) settle()
      }
      if (!visible || media.matches || !height) {
        cancelAnimationFrame(handle)
        if (handle && surface) ctx.clearRect(0, 0, width, height)
        if (target) target.hidden = true
        skiX = undefined
        handle = 0
        density = targetDensity
      } else if (!handle) {
        last = 0
        scroll = window.scrollY
        gust = 0
        handle = requestAnimationFrame(render)
      }
    }
    const observer = new IntersectionObserver(([item]) => {
      visible = item.isIntersecting
      update()
    })
    const resize = new ResizeObserver(layout)
    resize.observe(canvas)
    if (surface) {
      resize.observe(surface)
      if (heading) resize.observe(heading)
      window.addEventListener('scroll', update, { passive: true })
    } else {
      observer.observe(canvas)
    }
    media.addEventListener('change', update)
    return () => {
      finishDrop()
      cancelAnimationFrame(handle)
      window.removeEventListener('scroll', update)
      surface?.style.removeProperty('--flurry')
      powder?.style.removeProperty('mask')
      powder?.style.removeProperty('opacity')
      resize.disconnect()
      media.removeEventListener('change', update)
      observer.disconnect()
    }
  }, [bio])
  return (
    <>
      <canvas aria-hidden ref={ref} className={styles.falling} data-bio={bio} />
      {bio && (
        <button hidden ref={skier} className={styles.jump} type="button" aria-label="Make the skier do a backflip"
          onPointerEnter={event => { if (event.pointerType === 'mouse') jump() }}
          onClick={jump} />
      )}
    </>
  )
}
