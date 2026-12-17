import { hash, noise, type World } from "../sim/world"
import { type Ctx, dice, line, oval, tau, tile } from "./brush"

const span = 8,
  side = span * tile
const grass = ["#6f9a59aa", "#e0de84ba", "#84af5d", "#75a763aa", "#d0da75", "#e3e995"]
function decorate(c: Ctx, r: () => number, x: number, y: number) {
  const flower = r() > 0.935
  const color = ["#fffcdf", "#fff2c2", "#f8ca53", "#f0a391", "#c4a4dc"][Math.floor(r() * 5)]
  const n = flower ? 5 : 3
  for (let i = 0; i < n; i++) {
    const u = x + (r() - 0.5) * 12,
      v = y + r() * 6,
      h = 1 + r() * 4
    oval(c, grass[Math.floor(r() * grass.length)], u, v, 1, h, r() * 2.2 - 1.1)
    if (flower) {
      line(c, "#729948", 0.8, u, v + 2, u, v - 4)
      for (let j = 0; j < 5; j++)
        oval(c, color, u + Math.cos((j * tau) / 5) * 1.3, v - 4 + Math.sin((j * tau) / 5) * 1.3, 1, 1)
      oval(c, "#df9f37", u, v - 4, 0.9, 0.9)
    }
  }
}
function paint(world: World, cx: number, cy: number) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = side
  const c = canvas.getContext("2d") as Ctx
  const n = side / 2
  const small = document.createElement("canvas")
  small.width = small.height = n
  const ctx = small.getContext("2d") as Ctx,
    pixels = ctx.createImageData(n, n)
  // Sample the continuous basin geometry once per eighth of a tile. Adjacent
  // textures share their outer samples, including at negative coordinates.
  const scale = 8,
    stride = span * scale + 1
  const grid = (sample: (x: number, y: number) => number) =>
    Float32Array.from({ length: stride * stride }, (_, i) =>
      sample(cx * span + (i % stride) / scale, cy * span + Math.floor(i / stride) / scale),
    )
  const edges = world.state.generator === 3 ? grid((x, y) => world.edge(x, y)) : null
  const shores = edges ? grid((x, y) => world.coast(x, y)) : null
  function interpolate(data: Float32Array, i: number, j: number) {
    const u = ((i + 0.5) * (stride - 1)) / n,
      v = ((j + 0.5) * (stride - 1)) / n
    const index = Math.floor(v) * stride + Math.floor(u),
      dx = u % 1,
      dy = v % 1
    return (
      (data[index] * (1 - dx) + data[index + 1] * dx) * (1 - dy) +
      (data[index + stride] * (1 - dx) + data[index + stride + 1] * dx) * dy
    )
  }
  const seed = world.seed,
    r = dice(hash(cx, cy, seed) * 4294967295)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = cx * span + ((i + 0.5) * 2) / tile,
        y = cy * span + ((j + 0.5) * 2) / tile
      const edge = edges ? interpolate(edges, i, j) : world.edge(x, y)
      const coast = shores ? Math.max(0, Math.min(1, 2 - interpolate(shores, i, j))) : 0
      const f = noise(x / 4, y / 4, seed + 7),
        m = noise(x * 1.6, y * 1.6, seed + 3)
      const grain = (r() - 0.5) * 10 + (noise(x * 6, y * 6, seed + 88) - 0.5) * 9
      const a = f * 0.64 + m * 0.26 + noise(x * 4, y * 4, seed) * 0.1
      let red = 112 + a * 110,
        green = 163 + a * 66,
        blue = 89 + a * 24
      if (edge < 0) {
        const k = Math.max(0, 1 + edge * 0.65)
        red = 64 - coast * 15 * (1 - k) + k * 64 + m * 13
        green = 155 - coast * 21 * (1 - k) + k * 51 + f * 14
        blue = 176 + coast * 9 + k * 16 + f * 17
        if (edge > -0.054 || (Math.abs(edge + 0.24) < 0.018 && m > 0.44)) {
          red = 190
          green = 232
          blue = 211
        }
      } else if (edge < 0.12 + m * 0.12 + coast * 0.77) {
        red = 221
        green = 202
        blue = 148
        if (edge < 0.06) {
          red = 163
          green = 153
          blue = 106
        }
      } else if (edge < 0.22 + m * 0.14 + coast * 0.77) {
        red = 111
        green = 156
        blue = 78
      }
      const o = (j * n + i) * 4
      pixels.data[o] = red + grain
      pixels.data[o + 1] = green + grain
      pixels.data[o + 2] = blue + grain
      pixels.data[o + 3] = 255
    }
  ctx.putImageData(pixels, 0, 0)
  c.drawImage(small, 0, 0, side, side)
  for (let i = 0; i < 770; i++) {
    const x = r() * side,
      y = r() * side,
      edge = world.edge(cx * span + x / tile, cy * span + y / tile)
    if (x < 6 || x > side - 6 || y < 8 || y > side - 8) continue
    if (edge > 0.23) {
      if (i < 325) decorate(c, r, x, y)
      else oval(c, r() > 0.5 ? "#f7efad44" : "#537e423a", x, y, 1 + r() * 3, 1.1)
    } else if (edge > -0.18) oval(c, "#fbedbd99", x, y, 1 + r() * 3, 1.4)
    else if (r() < 0.24) oval(c, "#bcebe66b", x, y, 3 + r() * 10, 0.6 + r() * 0.9)
  }
  return canvas
}
export class Ground {
  private cache = new Map<string, HTMLCanvasElement>()
  constructor(private world: World) {}
  draw(c: Ctx, x0: number, y0: number, x1: number, y1: number) {
    for (let i = Math.floor(x0 / span); i <= Math.floor(x1 / span); i++)
      for (let j = Math.floor(y0 / span); j <= Math.floor(y1 / span); j++) {
        const k = `${i},${j}`
        let texture = this.cache.get(k)
        if (!texture) {
          if (this.cache.size >= 64) this.cache.delete(this.cache.keys().next().value as string)
          texture = paint(this.world, i, j)
          this.cache.set(k, texture)
        }
        c.drawImage(texture, i * side, j * side, side + 0.65, side + 0.65)
      }
  }
}
