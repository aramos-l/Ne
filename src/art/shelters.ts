import { goods, storeLimit } from "../sim/content"
import type { Good, Stock } from "../sim/model"
import { box, type Ctx, dice, line, oval, shade, shape } from "./brush"

function pole(c: Ctx, x: number, y: number, u: number, v: number, w = 7) {
  line(c, "#73432c", w + 2, x, y, u, v)
  line(c, "#a4673c", w, x - 1, y - 1, u - 1, v - 1)
  line(c, "#d99d5a", w * 0.23, x - 2, y - 2, u - 2, v - 2)
}
function tie(c: Ctx, x: number, y: number) {
  for (let i = 0; i < 3; i++) line(c, "#efc985", 1.3, x - 5, y + i * 2, x + 4, y + i * 2 - 2)
}
// Layer overlapping bundles from the eaves up. A curved rim follows
// the round timber wall, with a shorter fringe on the windward side.
export function shelter(c: Ctx, variant: number) {
  const r = dice(44 + variant * 23)
  shade(c, 61, 17)
  oval(c, "#95603a", 0, -9, 48, 13)
  for (let i = 0; i < 15; i++) {
    const x = i * 6.3 - 44,
      y = 2 - (x * x) / 180
    pole(c, x, y, x * 0.94, -55, 6 + r() * 2)
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      line(c, "#7d4835a0", 1.8, sign * 17, -9 - j * 6, sign * 33, -10 - j * 6, sign * 46, -15 - j * 6)
    pole(c, sign * 37, -6, sign * 35, -50)
    tie(c, sign * 37, -16)
  }
  oval(c, "#613f2c", 0, -39, 52, 10)
  const top = -98 - r() * 10,
    lean = variant * 3 - 5
  for (const sign of [-1, 1]) pole(c, sign * 12 + lean, top - 5, -sign * 12 + lean, top + 18, 4)
  const hay = [
    ["#ba6931", "#da873a", "#eaa348", "#ffcb68"],
    ["#af6837", "#cc8446", "#e89d5d", "#fabd77"],
    ["#ac7137", "#c89142", "#dbab53", "#f5d276"],
  ][variant % 3]
  for (let layer = 0; layer < 3; layer++) {
    const w = 57 - layer * 14,
      eave = -35 - layer * 19
    shape(c, hay[0], -w, eave - 10, lean - 8, top, lean + 7, top, w, eave - 10, 0, eave)
    for (let n = 0; n < 45; n++) {
      const f = n / 22 - 1,
        x = w * f,
        y = eave - 12 * f * f + r() * 4,
        tx = lean + f * 7
      const high = top + 3 + r() * 3
      line(c, hay[0], 6, tx, high, x, y)
      line(c, hay[1], 5, tx, high, x - 1, y - 2)
      line(c, hay[f < 0.42 ? 2 : 1], 3, tx, high, x - 2, y - 3)
      if (r() > 0.3) line(c, hay[3], 1.3, x - 2, y - 2, (x * 2 + tx) / 3 - 2, (2 * y + high) / 3)
    }
  }
  pole(c, -12, 1, -11, -30, 6)
  pole(c, 13, 1, 11, -30, 6)
  shape(c, "#513629", -9, 1, -8, -24, 8, -24, 10, 1)
  shape(c, "#d8a066", -8, -25, 7, -25, 1, -17, -5, -11, -7, 0)
  pole(c, -16, -27, 15, -28, 5)
  tie(c, -12, -30)
  tie(c, 11, -30)
  for (let i = 0; i < 10; i++) {
    const x = (r() - 0.5) * 95
    if (Math.abs(x) > 17) oval(c, i % 2 ? "#a59a7d" : "#c7b593", x, 2 - (x * x) / 230, 4 + r() * 4, 3.8)
  }
  oval(c, "#a75131", 26, -5, 7, 8)
  oval(c, "#ed9559", 24, -6, 4, 6)
  oval(c, "#844828", 26, -12, 6, 2)
  for (let i = 0; i < 12; i++) {
    const x = -42 + Math.sin(i * 9) * 10
    oval(c, i % 2 ? "#6a8a43" : "#8ca94f", x, -4 - r() * 5, 3, 7, r() * 2 - 1)
    if (i % 3 === 0) oval(c, "#fff0aa", x, -13, 2.4, 2)
  }
}
export function canopy(c: Ctx, mill = false) {
  const r = dice(mill ? 33 : 70)
  const color = mill
    ? ["#81482d", "#ae6437", "#ce884e", "#e8ad66"]
    : ["#46614b", "#61825b", "#80a568", "#b2bf70"]
  const y = mill ? -99 : -87
  for (let layer = 0; layer < 2; layer++) {
    const w = 58 - layer * 6
    for (let i = 0; i < 32; i++) {
      const f = i / 15.5 - 1,
        x = w * f,
        u = 42 * f
      const bottom = y + 38 - 16 * layer + 4 * r() - 5 * f * f
      line(c, color[0], 8, u, y, x, bottom)
      line(c, color[1], 7, u - 1, y - 1, x, bottom - 3)
      line(c, color[2], 4, u - 1, y - 1, x - 1, bottom - 5)
      line(c, color[3], 1.3, u - 2, y, x - 2, bottom - 6)
    }
  }
  pole(c, -46, y, 47, y - 1, 5)
  for (const x of [-35, 34]) tie(c, x, y - 2)
}
export function shed(c: Ctx) {
  shade(c, 62, 18)
  box(c, "#644631", -48, -54, 96, 53, 4)
  for (let i = 0; i < 7; i++) line(c, "#88553a", 5, -45, -6 - i * 7, 46, -7 - i * 7)
  pole(c, -51, 0, 53, -1, 6)
  for (const x of [-48, 48]) {
    pole(c, x, 0, x * 0.96, -57, 6)
    pole(c, x, -29, x + (x > 0 ? -13 : 13), -50, 4)
    tie(c, x, -40)
  }
  canopy(c)
}
// Apportion one continuous shelf by largest remainder, including empty space.
export function stacks(s: Stock) {
  const total = goods.reduce((n, g) => n + s[g], 0)
  if (!total) return []
  const count = Math.max(1, Math.min(21, Math.round((21 * total) / storeLimit)))
  const shares = goods.map((g) => ({
    g,
    n: Math.floor((s[g] * count) / total),
    fraction: (s[g] * count) % total,
  }))
  const extra = count - shares.reduce((n, a) => n + a.n, 0)
  for (const a of [...shares].sort((a, b) => b.fraction - a.fraction).slice(0, extra)) a.n++
  return shares.flatMap((a) => Array<Good>(a.n).fill(a.g))
}
export function contents(c: Ctx, s: Stock) {
  stacks(s).forEach((item, i) => {
    const x = -39 + (i % 7) * 13,
      y = -9 - Math.floor(i / 7) * 13
    if (item === "wood") {
      pole(c, x, y, x + 6, y - 9, 9)
      oval(c, "#f4cb83", x, y, 5, 5)
      oval(c, "#ae7343", x, y, 2, 2)
    } else if (item === "stone") {
      oval(c, "#737775", x, y, 7, 6)
      oval(c, "#c3c4b8", x - 1, y - 2, 6, 4)
    } else {
      oval(c, "#cb9654", x, y, 6, 8)
      oval(c, "#f0ca85", x - 1, y - 1, 5, 7)
      line(c, "#8a492b", 2, x - 3, y - 6, x + 3, y - 6)
      oval(c, "#eed392", x, y - 9, 5, 2)
    }
  })
}
