import { columns, rows, stride, triangles } from './ribbon'

const vertex = (sheetRatio: number) => `#version 300 es
layout(location = 0) in vec3 position;
layout(location = 1) in vec2 uv;
layout(location = 2) in vec2 slope;
out vec2 tex;
out vec2 gradient;
out float depth;
void main() {
  vec2 p = position.xy;
  float z = position.z;
  tex = uv;
  gradient = slope;
  depth = p.y;
  p += (p - vec2(0.,.8)) * z * .14;
  gl_Position = vec4(p.x / .9, 1. - p.y * 2. / (${sheetRatio} * 1.15), 0., 1.);
}`

const fragment = (sheetRatio: number) => `#version 300 es
precision highp float;
uniform sampler2D stock;
uniform bool dark;
in vec2 tex;
in vec2 gradient;
in float depth;
out vec4 pixel;
float hash(vec2 xy) {
  vec3 p = fract(xy.xyx * .1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
void main() {
  // A slight bias keeps the small mono type sharp on 1x displays.
  vec4 ink = texture(stock, tex, -.1);
  vec3 n = normalize(vec3(-gradient, 1.));
  float light = dot(n, normalize(vec3(-.50, -.76, 1.)));
  float shade = 1.0 + .36 * (light - .74);
  shade *= 1. - .28 * exp(-depth * 106.) - .05 * exp(-depth * 23.);
  // Thermal ink leaves tiny irregular gaps, locked to the sheet's fibres.
  vec2 paper = tex * vec2(1., ${sheetRatio}) * 780.;
  float grain = hash(floor(paper)) - .5;
  float tooth = hash(floor(paper * vec2(.35, .72))) - .5;
  float value = dot(ink.rgb, vec3(.24, .59, .17));
  vec3 color = mix(ink.rgb, vec3(value), .03);
  float row = hash(vec2(0., floor(paper.y))) - .5;
  color += grain * .032 + tooth * .019 + (max(0., grain - .36) * .82 + row * .095) * (1. - value);
  color *= shade * (dark ? .94 : 1.);
  pixel = vec4(color * ink.a, ink.a);
}`

export function renderer(canvas: HTMLCanvasElement, paper: HTMLCanvasElement) {
  // Keep the settled frame visible between draws on WebKit.
  const gl = canvas.getContext('webgl2', {
    alpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, powerPreference: 'low-power',
  })
  if (!gl) return strips(canvas, paper)
  const program = gl.createProgram()
  if (!program) return
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex(paper.height / paper.width)], [gl.FRAGMENT_SHADER, fragment(paper.height / paper.width)]] as const) {
    const shader = gl.createShader(kind)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const dark = gl.getUniformLocation(program, 'dark')
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper)
  gl.generateMipmap(gl.TEXTURE_2D)

  const mesh = triangles()
  const faces = gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh, gl.STATIC_DRAW)
  const points = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, points)
  for (const [index, size, offset] of [[0, 3, 0], [1, 2, 3], [2, 2, 5]]) {
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride * 4, offset * 4)
  }
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  return {
    draw(vertices: Float32Array, night: boolean) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW)
      gl.uniform1i(dark, Number(night))
      gl.drawElements(gl.TRIANGLES, mesh.length, gl.UNSIGNED_SHORT, 0)
    },
    release() {
      gl.deleteBuffer(faces)
      gl.deleteBuffer(points)
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
    },
  }
}

// Devices without WebGL can still feed and tug the same sheet. Approximate
// each row with a single affine strip and blend the lighting between folds.
function strips(canvas: HTMLCanvasElement, paper: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const band = stride * (columns + 1)
  const { width, height } = paper
  return {
    draw(v: Float32Array, night: boolean) {
      ctx.resetTransform()
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const unit = canvas.width / 1.8
      const x = (i: number) => (.9 + v[i] * (1 + v[i + 2] * .14)) * unit
      const y = (i: number) => (.8 + (v[i + 1] - .8) * (1 + v[i + 2] * .14)) * unit
      const shade = ctx.createLinearGradient(0, 0, 0, canvas.height)
      shade.addColorStop(0, '#120c0955')
      for (let r = 0, i = 0; r < rows; r++, i += band) {
        const right = i + columns * stride
        const middle = i + columns / 2 * stride
        const sy = v[i + 4] * height
        const step = v[i + band + 4] * height - sy
        const dx = (x(middle + band) - x(middle)) / step
        const dy = (y(middle + band) - y(middle)) / step
        ctx.setTransform((x(right) - x(i)) / width, (y(right) - y(i)) / width, dx, dy, x(i), y(i))
        // Overlap the next row by one display pixel to avoid hairline gaps.
        const h = Math.min(height - sy, step + 1.6 / Math.max(.1, dy))
        ctx.drawImage(paper, 0, sy, width, h, 0, 0, width, h)
        const light = Math.max(0, Math.min(.36, (night ? .06 : .005) - .3 * v[middle + 6]))
        shade.addColorStop(Math.max(0, Math.min(1, y(middle + band) / canvas.height)), `rgba(24,19,15,${light})`)
      }
      ctx.resetTransform()
      ctx.globalCompositeOperation = 'source-atop'
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'source-over'
    },
    release() { ctx.clearRect(0, 0, canvas.width, canvas.height) },
  }
}
