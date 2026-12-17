import { goods } from "../sim/content"
import { key, type Site, type State } from "../sim/model"
import { steps } from "../sim/navigation"
import { hash } from "../sim/noise"
import { box, type Ctx, dice, line, oval, shape, tile } from "./brush"

export function indicators(c: Ctx, b: Site, x: number, y: number) {
  const accepted = goods.filter((g) => !b.refused.includes(g))
  const w = accepted.length === 2 ? 44 : 24
  for (const sign of [-1, 1]) line(c, "#734a2c", 2, x + sign * (w / 2 - 3), y - 17, x + sign * (w / 2 - 3), y)
  box(c, "#774828", x - w / 2 - 4, y - 11, w + 8, 26, 4)
  box(c, "#e1ac68", x - w / 2 - 3, y - 12, w + 6, 24, 4)
  box(c, "#3d5845", x - w / 2 - 1, y - 10, w + 2, 20, 3)
  if (accepted.length === 3) {
    line(
      c,
      "#ffeab0",
      2,
      x - 7,
      y - 3,
      x,
      y - 7,
      x + 7,
      y - 3,
      x + 7,
      y + 5,
      x,
      y + 8,
      x - 7,
      y + 5,
      x - 7,
      y - 3,
      x,
      y + 1,
      x + 7,
      y - 3,
    )
    line(c, "#ffeab0", 2, x, y + 1, x, y + 7)
    return
  }
  if (!accepted.length) line(c, "#ffbe95", 2, x - 4, y, x + 4, y)
  accepted.forEach((g, i) => {
    const u = x + (i - (accepted.length - 1) / 2) * 20
    if (g === "wood") {
      line(c, "#cb854b", 8, u - 3, y + 3, u + 3, y - 3)
      oval(c, "#ffcf84", u - 3, y + 3, 4, 4)
      oval(c, "#965432", u - 3, y + 3, 2, 2)
    } else if (g === "stone") {
      shape(c, "#cbd3ca", u - 7, y + 3, u - 3, y - 5, u + 3, y - 5, u + 7, y + 3, u + 1, y + 6)
      shape(c, "#919fa4", u - 7, y + 3, u + 3, y - 5, u + 2, y + 5)
    } else {
      oval(c, "#a8cd74", u + 2, y - 5, 4, 2, -0.55)
      oval(c, "#ee7758", u, y + 2, 6, 5)
      oval(c, "#ffcca5", u - 2, y, 1.5, 1.5)
    }
  })
}
export function drawRoad(c: Ctx, s: State, x: number, y: number, layer: number) {
  const path = s.roads[key({ x, y })],
    r = dice(path.id)
  c.save()
  const jitter = (i: number, j: number) => (hash(i, j, 42) - 0.5) * 7
  const u = jitter(x, y),
    v = jitter(y, -x)
  c.translate(x * tile + u, y * tile + v)
  if (path.done) {
    const color = layer === 0 ? "#c7ab6f9c" : "#dfc38d"
    const width = (layer === 0 ? 37 : 30) + jitter(x + 7, y) * 0.4
    oval(c, color, 0, 0, width / 2, width / 2)
    for (const d of steps) {
      const a = x + d.x,
        b = y + d.y
      if (!s.roads[key({ x: a, y: b })]?.done) continue
      const dx = (d.x * tile + jitter(a, b) - u) * 0.5,
        dy = (d.y * tile + jitter(b, -a) - v) * 0.5
      line(c, color, width, 0, 0, dx, dy)
      if (layer)
        for (let i = 0; i < 20; i++) {
          const along = r(),
            across = (r() - 0.5) * 36
          oval(
            c,
            i % 2 ? "#b3916561" : "#ffdfae85",
            dx * along + d.y * across,
            dy * along + d.x * across,
            r() * 2.5 + 0.7,
            1,
            r(),
          )
        }
    }
  }
  if (layer && (!path.done || path.remove)) {
    oval(c, path.remove ? "#a4634a" : "#8c724d", 0, 0, 7, 7)
    line(c, "#fff3c2", 2, -3, 0, 3, 0)
    if (!path.remove) line(c, "#fff3c2", 2, 0, -3, 0, 3)
  }
  c.restore()
}
