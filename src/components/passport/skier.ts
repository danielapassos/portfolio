import { seededNoise, smooth } from './snow-texture'

const random = seededNoise(42)
const spray = Array.from({ length: 38 }, () => ({
  t: random(), height: random(), size: .55 + random() * 1.3,
}))

// Keep the bindings at the origin while the knees and poles tuck into a turn.
function skier(ctx: CanvasRenderingContext2D, turn: number, dark: boolean, tuck: number) {
  const ink = '#16304b'
  const shell = '#ec4928'
  const snow = '#fffdf4'
  const bend = 3 * turn
  const hip = -9 - bend - 2 * tuck
  const waist = -19 + bend + 6 * tuck
  const shoulder = 2 - bend
  const collar = -30 + bend * 1.5 + 7 * tuck

  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const stroke = (color: string, weight: number, x: number, y: number, ...points: number[]) => {
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
    ctx.strokeStyle = color
    ctx.lineWidth = weight
    ctx.stroke()
  }
  const dot = (color: string, x: number, y: number, r: number) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const side of [-1, 1]) {
    const x = side * -3
    const y = side * 2
    stroke(dark ? '#b0d5ec' : ink, 2, x - 22, y, x + 19, y, x + 23, y - 1, x + 26, y - 4)
    stroke(shell, 1.8, x + 17, y - .2, x + 22, y - 1.2, x + 25, y - 3.5)
    stroke(side < 0 ? ink : '#27527a', 5.8, hip, waist, x + 5 + tuck * 3, y - 12 + bend, x, y - 4)
    stroke(ink, 4, x - 1, y - 2, x + 4, y - 2)
    stroke(snow, 1.4, x - 2, y - 6, x + 1, y - 5)
  }
  // Far pole, jacket, near pole.
  stroke('#364e66', 1.1, 17, collar + 9, -12, -5)
  stroke('#b42c1c', 5, shoulder, collar, 8, collar + 8, 15, collar + 7)
  dot(ink, 16, collar + 7, 2.8)
  stroke('#c6301d', 12, hip, waist, shoulder, collar)
  stroke(shell, 11, hip - 1, waist - 2, shoulder, collar - 1)
  stroke('#ff9a55', 2, hip - 5, waist - 3, shoulder - 3, collar - 4)
  stroke('#425873', 1.3, 10, collar + 11, -33, -4 + bend - 12 * tuck)
  dot('#425873', -30, -5 + bend - 11 * tuck, 1.9)
  stroke('#f76436', 6, shoulder, collar, shoulder - 1, collar + 10, 8, collar + 10)
  stroke(snow, 2.4, shoulder - 3, collar + 5, shoulder + 2, collar + 6)
  dot(ink, 10, collar + 10, 3.2)

  // The helmet and mirrored goggles look along the trail.
  ctx.translate(shoulder + 6, collar - 7)
  ctx.rotate(.26 - turn * .14)
  dot(ink, 0, 0, 7.6)
  dot(snow, -.6, -1, 6.5)
  stroke('#609ab4', 1.5, -5, -4, -3, -5, 0, -6)
  stroke(ink, 2.8, -6, 0, 6, 0)
  stroke(ink, 6, 3, .7, 7, .7)
  stroke('#67deff', 3.7, 3, .4, 7, .4)
  dot(snow, 6, -.2, 1)
  dot(ink, -2.5, 1, 2.4)
}

const crouch = 110
const flight = 710
export const jumpDuration = crouch + flight + 400

export function skiRun(
  ctx: CanvasRenderingContext2D, width: number, height: number,
  baseline: number, easedBaseline: number, dark: boolean, jumpAge: number,
) {
  // Lock the vertical position to the type. Ease only the horizontal travel.
  const t = (.91 * height - easedBaseline) / (.82 * height)
  if (t <= 0 || t >= 1) return

  const scale = Math.max(.74, Math.min(1.05, width / 890))
  const x = (width + 124) * (.72 * t + .28 * smooth(t)) - 62
  // Keep the middle traverse in the gap between the last line and the
  // snow control. The skier can descend more steeply on the outside edges.
  const drop = Math.min(44, width * .05)
  const slope = (u: number) => scale * (60 - drop * (1 - smooth((u + .04) / .32))
    + 5 * Math.sin(u * Math.PI * 3) + 88 * smooth((u - .67) / .4))
  const u = x / width
  const y = slope(u)
  const angle = Math.atan((slope(u + .001) - slope(u - .001)) / (.002 * width))
  const turn = Math.sin(u * 3 * Math.PI + .6)
  ctx.save()
  ctx.globalAlpha = 1 - smooth((t - .89) / .11)
  ctx.translate(0, baseline)

  const tail = Math.min(286, width * .43)
  const tracks = new Path2D()
  for (const side of [-2, 2]) {
    for (let i = 0; i <= 44; i++) {
      const px = x - tail * (1 - i / 44)
      const py = slope(px / width) + side * scale
      if (i === 0) tracks.moveTo(px, py)
      else tracks.lineTo(px, py)
    }
  }
  // Offset a fine highlight along each groove so the track catches light.
  ctx.lineWidth = 1.15 * scale
  const groove = (ink: string) => {
    const gradient = ctx.createLinearGradient(x - tail, 0, x, 0)
    gradient.addColorStop(0, 'transparent')
    gradient.addColorStop(1, ink)
    ctx.strokeStyle = gradient
    ctx.stroke(tracks)
  }
  groove(dark ? '#a4c3d893' : '#6e96b978')
  ctx.translate(0, -scale)
  groove(dark ? '#e3f8ff22' : '#ffffffe0')
  ctx.translate(x, y + scale)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  // Compress on takeoff, tuck over a parabolic arc, and absorb the landing.
  // The shadow and hit area stay on the slope for the entire trick.
  const airborne = (jumpAge - crouch) / flight
  const landing = (jumpAge - crouch - flight) / 400
  const arc = Math.max(0, 4 * airborne * (1 - airborne))
  const tuck = airborne < 0 ? smooth(jumpAge / crouch)
    : landing < 0 ? 1 - smooth(airborne * 6) + arc ** 2
      : smooth(landing * 10) * (1 - smooth(landing * 1.6))
  ctx.fillStyle = dark ? '#09132266' : '#5474983b'
  ctx.beginPath()
  ctx.ellipse(-3, 1, 26 - arc * 12, 2.3 - arc, -.05, 0, Math.PI * 2)
  ctx.fill()
  for (const grain of spray) {
    if (landing >= 0 && landing < 1) {
      ctx.fillStyle = grain.height < .55 ? '#88a8cb99' : '#ffffffed'
      ctx.beginPath()
      ctx.arc((grain.t - .55) * (38 + 96 * landing), -grain.height * 140 * landing * (1 - landing),
        grain.size * 1.65 * (1 - landing), 0, Math.PI * 2)
      ctx.fill()
    }
    const age = (grain.t + x / 88) % 1
    if (age < 0 || arc > 0) continue
    ctx.fillStyle = grain.height < .55 ? '#93b7d66e' : '#ffffffdd'
    ctx.beginPath()
    ctx.arc(-9 - age * 46, -grain.height * 4 * age * (1 - age) * (15 + 7 * turn),
      grain.size * (1 - age), 0, Math.PI * 2)
    ctx.fill()
  }
  if (arc > 0) {
    ctx.translate(0, -21 - 63 * arc)
    ctx.rotate(-Math.PI * 2 * smooth(airborne))
    ctx.translate(0, 21)
  }
  skier(ctx, turn, dark, tuck)
  ctx.restore()
  return { x, y: baseline + y - 21 * scale, airborne: arc > 0 }
}
