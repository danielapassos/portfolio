import { shadeSnow, type Surface } from './snow-texture'

self.onmessage = (event: MessageEvent<Surface>) => {
  const image = shadeSnow(event.data)
  self.postMessage(image, { transfer: [image.data.buffer] })
}
