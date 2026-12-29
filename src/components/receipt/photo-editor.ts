import { printPortrait } from './portrait'
import { designs, width } from './designs'

// Keep only a small, local crop in memory. No object URL, file name or EXIF
// metadata is retained by the receipt. The caller can discard the crop at any time.
export async function cropPhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG or WebP up to 8 MB.')
  }

  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const { naturalWidth: w, naturalHeight: h } = image
    if (!w || !h || w * h > 40_000_000) throw new Error()
    const crop = document.createElement('canvas')
    crop.width = crop.height = 768
    const ctx = crop.getContext('2d')
    if (!ctx) throw new Error()
    const side = Math.min(w, h)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 768, 768)
    return crop
  } catch {
    throw new Error('Couldn’t read that photo. Try a smaller JPG, PNG or WebP.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Export just the screen of ink dots on a transparent sheet. The original
// file never needs to enter the project or a deployment.
export function portraitLayer(photo: HTMLCanvasElement) {
  const layer = document.createElement('canvas')
  layer.width = width * 3
  layer.height = designs.portrait.height * 3
  const ctx = layer.getContext('2d')
  if (!ctx) return
  ctx.scale(3, 3)
  printPortrait(ctx, photo)
  return layer
}
