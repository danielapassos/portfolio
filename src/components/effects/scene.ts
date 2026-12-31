export { seededNoise, smooth } from '../passport/snow-texture'

export type Frame = {
  width: number
  height: number
  dark: boolean
  card: { left: number, top: number, width: number, height: number }
}

// Each scene is a function of elapsed seconds. It can skip frames, resize
// or be sampled for a still without advancing a simulation in the background.
export type Paint = (age: number, frame: Frame) => void

export function surface(width: number, height = width) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d')!
}
