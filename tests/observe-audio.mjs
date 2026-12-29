// Track actual Web Audio starts without replacing playback or granting a gesture.
export async function observeAudio(page, foilDelay = 0) {
  await page.addInitScript(delay => {
    const files = new WeakMap()
    const read = Response.prototype.arrayBuffer
    const decode = BaseAudioContext.prototype.decodeAudioData
    const start = AudioBufferSourceNode.prototype.start
    window.effects = []
    Response.prototype.arrayBuffer = async function () {
      const bytes = await read.call(this)
      if (delay && this.url.endsWith('/foil.mp3')) await new Promise(resolve => setTimeout(resolve, delay))
      files.set(bytes, this.url.split('/').pop())
      return bytes
    }
    BaseAudioContext.prototype.decodeAudioData = async function (bytes) {
      const audio = await decode.call(this, bytes)
      files.set(audio, files.get(bytes))
      return audio
    }
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this, args)
      if (this.context.state === 'running') window.effects.push(files.get(this.buffer))
      return result
    }
  }, foilDelay)
  return () => page.evaluate(() => window.effects)
}
