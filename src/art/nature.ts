import { box, type Ctx, dice, line, oval, shade, shape, stamp, tau } from "./brush"

const foliage = [
  ["#396c55", "#558653", "#74a059", "#95ba5b", "#b6cf6b", "#dae485"],
  ["#306452", "#458465", "#5a9a69", "#71b676", "#97ca78", "#c5dd83"],
  ["#466b4d", "#698947", "#96a64b", "#bac354", "#d8d561", "#f3e694"],
  ["#285c52", "#39795b", "#4a9063", "#6aad6a", "#91c572", "#bada84"],
  ["#835d43", "#af7045", "#cd884a", "#e6a650", "#f2c468", "#ffdf84"],
]
function tuft(c: Ctx, r: () => number, x: number, y: number, size: number, p: string[], tone: number) {
  // A scalloped base, then sunlit sprays of leaves.
  oval(c, p[tone], x, y, size, size * 0.8)
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10,
      d = size * (0.6 + r() * 0.2)
    oval(c, p[tone], x + Math.cos(a) * d, y + Math.sin(a) * d * 0.82, size * (0.22 + r() * 0.22), size * 0.31)
  }
  for (let i = 0; i < 20; i++) {
    const a = r() * tau,
      d = r() * size
    const u = x + Math.cos(a) * d,
      v = y + Math.sin(a) * d * 0.68
    oval(
      c,
      p[Math.min(5, tone + (i > 15 ? 2 : 1))],
      u - size * 0.13,
      v - size * 0.31,
      size * (0.09 + r() * 0.14),
      size * 0.09,
      r() * 2 - 1,
    )
  }
}
function crown(c: Ctx, v: number) {
  const r = dice(9183 * v + 4562)
  const p = foliage[v % 11 === 7 ? 4 : v % 4]
  const pine = v % 5 === 1
  const w = pine ? 28 : 32 + r() * 9,
    h = 55 + r() * 19
  shape(c, "#795338", -12, 3, -6, -5, -4, -h, 5, -h, 5, -7, 11, 3, 2, 1, -2, 5, -5, 2)
  line(c, "#ae7845", 3, -6, -1, -3, -9, -3, -32)
  line(c, "#604633", 1.3, 1, 1, 0, -12, 4, -21)
  line(c, "#815536", 4, -1, -13, -13, -22, -19, -36)
  line(c, "#875939", 4, 1, -17, 14, -28, 17, -37)
  if (pine) {
    const p = foliage[v % 2 === 0 ? 1 : 3]
    for (let j = 0; j < 5; j++) {
      const y = -13 - j * 14,
        l = w - j * 3.7
      for (let k = 0; k < 3; k++) {
        const points: number[] = []
        for (let i = -5; i <= 5; i++) {
          const u = i / 5,
            top = y - 4 * k - 8 * Math.abs(u) + r() * 3
          points.push(u * l, top, (u + 0.12) * l, top - 1 - r() * 3)
        }
        shape(c, p[j === 0 ? k : k + 1], 0, y - 33, ...points)
      }
      for (let i = 0; i < 17; i++) {
        const u = (r() - 0.5) * 1.5
        oval(c, p[i % 3 === 0 ? 4 : 3], u * l, y - 12 - Math.abs(u) * 7 + r() * 3, 2 + r() * 2, 1.1, u)
      }
    }
  } else {
    oval(c, p[0], 1, -h + 13, w * 0.91, h * 0.43)
    for (let layer = 0; layer < 4; layer++) {
      const n = 5 - layer
      for (let j = 0; j < n; j++) {
        const u = j / (n - 1) - 0.5
        const x = u * w * (1.55 - layer * 0.19) - layer * 2 + 4
        const y = -h + 27 - layer * 14 + Math.abs(u) * (layer < 2 ? -14 : 12) + r() * 7
        tuft(c, r, x, y, w * (0.31 + r() * 0.19), p, Math.min(4, layer + (j === 0 || r() > 0.72 ? 1 : 0)))
      }
    }
    tuft(c, r, -9, -h - 11, 13, p, 4)
  }
}
export function tree(c: Ctx, v: number, t: number) {
  const scale = 0.86 + (v % 7) * 0.043
  c.scale(scale, scale)
  shade(c, 37, 11)
  oval(c, "#3860412e", 19, -6, 32, 14, -0.19)
  c.transform(1, 0, Math.sin(t * 1.25 + v) * 0.017, 1, 0, 0)
  stamp(c, `tree${v}`, (a) => crown(a, v))
}
export function stone(c: Ctx, v: number) {
  const r = dice(564 * v + 139)
  shade(c, 24, 8)
  for (let i = 0; i < 4; i++) {
    c.save()
    c.translate(i === 0 ? 0 : (i % 2 ? 1 : -1) * r() * 19, i === 0 ? 0 : r() * 7)
    const size = i === 0 ? 0.73 + r() * 0.37 : 0.13 + r() * 0.35
    c.scale(size * (v % 2 === 0 ? -1 : 1), size)
    shape(c, "#626f70", -22, -3, -16, -19, -4, -27, 11, -24, 20, -13, 22, -2, 13, 4, -9, 5)
    shape(c, "#929d98", -22, -3, -16, -19, -4, -27, 11, -24, 6, -10, -10, 2)
    shape(c, "#b7bcb1", -16, -19, -4, -27, 10, -24, 16, -16, 2, -14, -8, -10)
    shape(c, "#d7d4be", -16, -19, -4, -27, 10, -24, 0, -23, -10, -17)
    shape(c, "#7d8886", 2, -14, 16, -16, 20, -11, 11, 1, 5, 0)
    line(c, "#566868", 1, 5, -14, 1, -8, 3, -5, -5, 2)
    for (let j = 0; j < 7; j++) oval(c, "#ece8cc80", r() * 17 - 11, r() * 7 - 21, 1, 0.6)
    c.restore()
  }
}
export function bush(c: Ctx, v: number, fruit = true) {
  const r = dice(5543 * v + 938)
  shade(c, 24, 7)
  for (let i = 0; i < 5; i++) tuft(c, r, (i - 2) * 8, -7 - r() * 7, 8 + r() * 4, foliage[3], 1 + (i % 3))
  for (let i = 0; i < (fruit ? 12 : 5); i++) {
    const x = (r() - 0.5) * 38,
      y = -r() * 13 - 5
    oval(c, fruit ? "#aa4143" : "#e7b858", x, y, 2.8, 2.8)
    oval(c, fruit ? "#f57252" : "#fff4c4", x - 0.6, y - 1, 2.1, 1.9)
    oval(c, "#fff6bd", x - 1.2, y - 1.5, 0.7, 0.7)
  }
}
export function stump(c: Ctx) {
  shade(c, 10, 4)
  box(c, "#986035", -7, -6, 14, 9)
  oval(c, "#e7b86d", 0, -6, 7, 3.8)
  oval(c, "#b27846", 0, -6, 4, 2)
  oval(c, "#efca89", 0, -6, 2, 1)
}
