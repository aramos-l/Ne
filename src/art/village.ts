import { cropTime, effort } from "../sim/agriculture"
import { plans } from "../sim/content"
import { stage } from "../sim/history"
import type { Person, Plot, Site, Stock } from "../sim/model"
import { box, type Ctx, light, line, oval, shade, shape, stamp, tile } from "./brush"
import { canopy, contents, shed, shelter } from "./shelters"
export function fence(c: Ctx, x: number, y: number, n: number) {
  for (let i = 0; i < 2; i++) {
    line(c, "#875533", 6, x, y - 6 - i * 10, x + n * 26, y - 6 - i * 10)
    line(c, "#deb172", 3, x, y - 8 - i * 10, x + n * 26, y - 8 - i * 10)
  }
  for (let i = 0; i <= n; i++) {
    box(c, "#965736", x + i * 26 - 3, y - 24, 7, 26)
    box(c, "#c38b51", x + i * 26 - 3, y - 24, 4, 25)
    box(c, "#ebc07a", x + i * 26 - 3, y - 25, 7, 4)
    oval(c, "#7c503e", x + i * 26, y - 15, 1, 1)
  }
}
export function smoke(c: Ctx, x: number, y: number, t: number) {
  for (let i = 0; i < 7; i++) {
    const a = (t * 0.24 + i / 7) % 1
    oval(
      c,
      `rgba(255,249,220,${0.34 * (1 - a)})`,
      x + Math.sin(a * 7 + t * 0.7) * 6 + a * 24,
      y - a * 66,
      4 + 10 * a,
      5 + 8 * a,
    )
  }
}
export function drawPlot(c: Ctx, t: Plot) {
  const w = t.w * tile,
    h = t.h * tile
  box(c, "#96613a", -w / 2, -h, w, h, 7)
  const harvested = t.crop === "ripe" ? t.fieldWork / effort(t) : 0
  const k = t.crop === "ripe" ? 1 : t.growth / cropTime(t)
  for (let i = 0; i < t.h * 3; i++) {
    const y = -h + 13 + (i * tile) / 3
    line(c, "#754a30", 12, -w / 2 + 7, y, w / 2 - 7, y)
    line(c, "#c98c50", 8, -w / 2 + 7, y - 3, w / 2 - 7, y - 3)
    if (t.crop === "ripe" || t.crop === "grow")
      for (let j = 0; j < t.w * 3; j++) {
        if ((i * t.w * 3 + j) / (t.h * t.w * 9) < harvested) continue
        for (const side of [-1, 1])
          oval(
            c,
            k > 0.85 ? "#f4ce58" : side === 1 ? "#67994b" : "#91bd4f",
            -w / 2 + 10 + (j * tile) / 3 + side * 3,
            y - 5,
            3,
            4 + k * 6,
            side * 0.59,
          )
      }
  }
  if (t.w > 1) fence(c, -w / 2 + 4, -h + 4, Math.floor((w - 8) / 26))
  if (t.produce)
    for (let i = 0; i < Math.min(7, Math.ceil(t.produce / 5)); i++)
      oval(c, "#f4cd83", -w / 2 + 12 + (i % 3) * 13, -9 - Math.floor(i / 3) * 14, 7, 10)
}
export function pile(c: Ctx) {
  shade(c, 29, 9)
  for (let i = 0; i < 3; i++) {
    const x = -21 + (i === 2 ? 6 : i * 11),
      y = -5 - (i === 2 ? 9 : 0)
    line(c, "#755136", 12, x, y, x + 18, y - 8)
    line(c, "#b5783c", 8, x, y - 1, x + 18, y - 9)
    line(c, "#de9d59", 2, x, y - 4, x + 18, y - 12)
    oval(c, "#f4cd8a", x, y, 5, 5)
    oval(c, "#c98e53", x, y, 3, 3)
  }
  box(c, "#96613a", 7, -16, 20, 20)
  box(c, "#d19954", 8, -15, 18, 16)
  line(c, "#af733c", 2, 9, -14, 24, 0)
  line(c, "#f1bc72", 2, 9, 0, 24, -14)
  box(c, "#f6c880", 6, -18, 22, 4)
}
export function building(c: Ctx, b: Site, t: number, dark: number, stock?: Stock) {
  const spec = plans[b.kind],
    w = spec.w * tile,
    h = spec.h * tile
  if (!b.finished) {
    box(c, "#e8c99469", -w / 2, -h, w, h, 7)
    c.strokeStyle = "#ffefbe"
    c.lineWidth = 2
    c.setLineDash([6, 4])
    c.stroke()
    c.setLineDash([])
    for (const sign of [-1, 1]) {
      box(
        c,
        "#996039",
        sign * (w / 2 - 4) - 3,
        -23 - (b.work / spec.time) * 24,
        6,
        24 + (b.work / spec.time) * 24,
      )
      fence(c, -w / 2 + 4, -h + 13, Math.floor(w / 26))
    }
    if (b.delivered.stone + b.delivered.wood) pile(c)
    box(c, "#5d503b", -22, -h * 0.5 - 3, 44, 6, 3)
    box(
      c,
      "#ffdb85",
      -21,
      -h * 0.5 - 2,
      42 *
        ((b.work / spec.time) * 0.5 +
          ((b.delivered.wood + b.delivered.stone) / (spec.wood + spec.stone)) * 0.5),
      4,
    )
    return
  }
  if (b.kind === "fire") {
    c.translate(0, -21)
    shade(c, 25, 13)
    for (let i = 0; i < 11; i++)
      oval(c, i % 2 ? "#766b5b" : "#999086", Math.cos(i * 0.57) * 19, Math.sin(i * 0.57) * 10, 6, 5)
    line(c, "#83512f", 6, -13, -10, 11, 4)
    line(c, "#90482a", 7, 13, -10, -11, 4)
    light(c, "#ffb32f92", 0, -10, 42 + dark * 35)
    for (let i = 0; i < 5; i++) {
      const a = Math.sin(t * 7 + i * 2)
      oval(c, i > 2 ? "#ffeb79" : "#ff922b", i * 4 - 9, -10, 5, 10 + 5 * a, a * 0.26)
    }
    smoke(c, 0, -24, t)
  } else if (b.kind === "field") {
    c.scale(1.17, 1.12)
    shade(c, 37, 13)
    for (const x of [-25, 24]) {
      line(c, "#785036", 5, x, -2, x, -70)
      line(c, "#c18a51", 2, x, -4, x, -70)
    }
    shade(c, 32, 12)
    box(c, "#775336", -23, -65, 46, 61, 6)
    for (let i = 0; i < 9; i++) line(c, "#bc8b50", 3, -21, -9 - i * 6, 20, -11 - i * 6)
    for (const side of [-1, 1]) {
      line(c, "#75432c", 6, side * 21, -1, side * 21, -71)
      line(c, "#c18a51", 2, side * 21, -1, side * 21, -71)
    }
    for (let i = -12; i <= 12; i++) {
      const x = i * 2.35
      line(c, "#955034", 5, x * 0.61, -94, x, -51 + Math.sin(i))
      line(c, i % 2 ? "#de8140" : "#f1ab54", 3, x * 0.61, -92, x, -54 + Math.sin(i))
    }
    line(c, "#814b35", 6, -19, -94, 19, -94)
    box(c, "#4f3a29", -15, -39, 18, 37, 5)
    for (let i = -5; i <= 5; i++) {
      line(c, "#dea845", 2, 11 - i, -3, 11 + i * 1.7, -32)
      oval(c, "#fed775", 11 + i * 1.7, -34 + Math.cos(i) * 3, 2.4, 6, i * 0.11)
    }
    line(c, "#88553c", 3, 6, -17, 16, -18)
    line(c, "#75432c", 3, -22, 0, -12, -52)
    line(c, "#a66136", 4, -19, -52, -5, -49)
    for (let i = 0; i < 5; i++) line(c, "#71482b", 1.5, -19 + i * 3, -51, -20 + i * 3, -46)
    oval(c, "#edc586", -9, -7, 8, 7)
    oval(c, "#b58c4a", -9, -11, 8, 3)
    for (let i = 0; i < 2; i++) {
      const x = -21 - i * 6,
        y = -8 + i * 7
      oval(c, "#81502e", x, y, 9, 7)
      for (let j = 0; j < 3; j++) oval(c, "#db9d55", x, y - j * 2, 8, 4)
      oval(c, "#f8ce6d", x, y - 6, 7, 3)
    }
  } else if (b.kind === "quarry") {
    shade(c, 51, 13)
    for (const x of [-40, 12]) line(c, "#865737", 7, x, -4, x, -54)
    for (let i = 0; i < 10; i++) line(c, i % 2 ? "#bb7440" : "#cb8952", 6, -39 + 5 * i, -62, -48 + 7 * i, -39)
    line(c, "#834d31", 4, -50, -38, 17, -38)
    box(c, "#915837", -44, -14, 58, 8, 3)
    for (let i = 0; i < 9; i++) {
      const x = i < 6 ? -35 + (i % 3) * 17 : 21 + (i % 3) * 10,
        y = i < 6 ? -16 - 11 * Math.floor(i / 3) : -5 - (i % 2) * 9
      shape(c, "#828989", x - 10, y, x - 6, y - 11, x + 4, y - 13, x + 10, y - 2, x + 3, y + 1)
      shape(c, "#c6c3af", x - 10, y, x - 6, y - 11, x + 4, y - 13, x + 1, y - 5)
    }
    line(c, "#71432c", 5, 15, -3, 34, -42)
    line(c, "#4f5c5b", 7, 24, -48, 44, -37)
    line(c, "#a3afac", 2, 23, -50, 44, -39)
  } else {
    if (b.kind === "mill") {
      stamp(c, "mill", sawmill)
      for (let i = 0; i < b.output; i++) box(c, i % 2 ? "#dfaa62" : "#f2c487", 12, -8 - i * 3, 40, 3)
      return
    }
    if (b.kind === "store") {
      stamp(c, b.kind, shed)
      if (stock) contents(c, stock)
      return
    }
    const variant = (b.id ?? 1) % 5
    stamp(c, `hut${variant}`, (q) => shelter(q, variant))
  }
}
const colors = ["#c95c3d", "#398688", "#6370a0", "#ec9c38", "#975276", "#417555"]
export function person(c: Ctx, p: Person, t: number) {
  const life = stage(p)
  if (life === "baby") {
    shade(c, 12, 4)
    oval(c, "#a76d49", 0, -6, 13, 7)
    oval(c, "#fff1c1", 0, -10, 11, 8)
    oval(c, "#f1bb84", 1, -17, 8, 7)
    for (const i of [-1, 1]) oval(c, "#583929", 1 + i * 3, -17, 0.9, 1.3)
    line(c, "#86ac8c", 3, -7, -12, 6, -6)
    return
  }
  const scale = life === "child" ? 0.65 : life === "teen" ? 0.85 : life === "elder" ? 0.94 : 1
  c.scale(scale, scale)
  const walking = !!p.job?.route.length,
    working =
      p.job &&
      !walking &&
      !["play", "observe", "chat", "shore", "homeTime", "walk", "visit", "return", "eat"].includes(
        p.job.action,
      )
  const swing = Math.sin(t * (walking ? 10 : 5)),
    rest = p.rest > 0
  shade(c, 16, 5)
  c.translate(0, (rest ? 7 : 0) - Math.abs(swing) * (walking ? 3 : 0.8))
  if (!walking && p.job?.action === "chat" && p.job.progress > 0) {
    const y = -63 + Math.sin(t * 3 + p.id) * 2
    oval(c, "#fff9e6", 8, y, 11, 7)
    for (let i = 0; i < 3; i++) oval(c, "#78553e", 3 + i * 5, y, 1.4, 1.4)
    oval(c, "#fff9e6", 2, y + 7, 2.5, 2)
  }
  if (working && ["plant", "tend", "reap", "sow"].includes(p.job?.action ?? "")) c.rotate(0.17 + 0.14 * swing)
  const shirt = colors[p.look % 6],
    hair = life === "elder" ? "#d1c7b1" : ["#583929", "#8b4e29", "#b66432", "#4b3732"][p.look % 4]
  const skin = ["#ffc58d", "#df9461", "#f6b27a", "#b97854"][Math.floor(p.look / 3)]
  const dir = p.job?.route[0]
  if (dir && dir.x < p.x) c.scale(-1, 1)
  for (const sign of [-1, 1]) {
    const x = sign * 5 + sign * (walking ? swing * 3 : 0)
    box(c, "#444a4a", x - 3, -14, 6, 12, 2)
    box(c, "#6b4230", x - 4, -6 - (walking ? Math.max(0, sign * swing) * 4 : 0), 9, 7, 3)
  }
  box(c, "#884323", -10, -27, 20, 18, 6)
  box(c, shirt, -10, -28, 20, 16, 6)
  box(c, "#f2d58f", -10, -15, 20, 3)
  for (const sign of [-1, 1]) {
    const y = -16 + (working ? 5 * swing : walking ? sign * 3 * swing : 0)
    line(c, shirt, 6, sign * 8, -23, sign * 12, y)
    oval(c, skin, sign * 12, y, 3.2, 3.6)
    if (working && sign === 1 && (p.job?.action === "reap" || p.job?.action === "plant")) {
      line(c, "#946241", 3, 11, y - 3, 21, y + 9)
      if (p.job.action === "reap") line(c, "#d8d5be", 3, 21, y + 9, 26, y + 5, 26, y, 21, y - 4)
      else oval(c, "#b6aea0", 22, y + 10, 4, 6, -0.7)
    }
    if (working && sign === 1 && p.job?.action === "collect" && p.job.item !== "food") {
      line(c, "#784a34", 3, 10, y + 5, 20, y - 12)
      shape(c, "#a5bac1", 18, y - 15, 27, y - 12, 24, y - 5, 17, y - 11)
    }
  }
  line(c, "#ffe29b", 4, -8, -25, 0, -21, 9, -25)
  oval(c, hair, -1, -35, 15, 14)
  oval(c, skin, 1, -32, 12.5, 10)
  oval(c, skin, -11, -31, 3, 3)
  for (let i = 0; i < 6; i++) oval(c, hair, -12 + 4 * i, -39 + Math.cos(i) * 2, 4.6, 5.6)
  for (const i of [-1, 1]) {
    oval(c, "#d87a59", 2 + i * 8, -29, 2.4, 1.3)
    oval(c, "#493528", 2 + i * 5.2, -32, 1.35, rest ? 0.45 : 2)
  }
  if (life === "child" && p.job?.action === "play") oval(c, "#cf7044", 12, -8 - Math.abs(swing) * 5, 5, 5)
  if (life === "adult" && p.look % 3 !== 1) {
    oval(c, "#bd7837", 0, -43, 18.5, 5)
    oval(c, "#f1b94e", 0, -45, 19, 5)
    box(c, "#ffcf6d", -11, -55, 22, 11, 6)
    box(c, shirt, -11, -48, 22, 3)
  } else oval(c, hair, -7, -47, 7, 7)
  if (!walking && p.job?.action === "eat") {
    const lift = (1 + Math.sin(t * 3)) * 0.5
    const x = 10 - lift * 7,
      y = -15 - lift * 10
    line(c, skin, 4, 11, -16, x, y)
    oval(c, "#a84f33", x, y, 4.7, 4.3)
    oval(c, "#f58656", x - 1, y - 1, 3.8, 3.4)
    oval(c, "#659444", x + 2, y - 5, 2.4, 1.3, -0.6)
  }
  if (p.bag.food || p.bag.stone) {
    for (let i = 0; i < 5; i++) {
      const x = -7 + i * 3.6,
        y = -17 + (i % 2) * 2
      oval(c, p.bag.food ? "#c75d41" : "#798886", x, y, 3.7, 3.5)
      oval(c, p.bag.food ? "#ffbb53" : "#c3c6b6", x - 1, y - 1, 2.4, 1.4)
    }
    shape(c, "#976034", -12, -15, 12, -15, 8, -6, -8, -6)
    line(c, "#edb75f", 3, -11, -15, 11, -15)
    line(c, "#d49853", 2, -8, -10, 8, -10)
  } else if (p.bag.wood || p.raw) {
    c.save()
    c.translate(4, -9)
    c.scale(0.43, 0.43)
    pile(c)
    c.restore()
  }
}

function sawmill(c: Ctx) {
  shade(c, 70, 21)
  oval(c, "#d1a26d91", 0, -18, 57, 20)
  for (const x of [-43, 28]) {
    box(c, "#785036", x, -90, 10, 78)
    box(c, "#c18a52", x, -90, 5, 74)
    for (const side of [-1, 1]) line(c, "#925636", 6, x + 5, -45, x + 5 + side * 15, -69)
  }
  for (let i = 0; i < 6; i++) {
    const x = -47 + (i % 3) * 13 + (i > 2 ? 5 : 0),
      y = -23 - Math.floor(i / 3) * 12
    line(c, "#71462b", 14, x, y, x + 19, y - 22)
    line(c, "#a16a38", 8, x, y - 2, x + 19, y - 24)
    oval(c, "#ecbc72", x, y, 6, 6)
    oval(c, "#c28545", x, y, 3, 3)
  }
  canopy(c, true)
  for (const x of [-12, 36])
    for (const side of [-1, 1]) line(c, "#764d30", 6, x + side * 7, -4, x - side * 5, -29)
  box(c, "#764d30", -23, -29, 75, 9)
  box(c, "#eab670", -24, -31, 76, 6)
  shape(c, "#d9ddd0", -13, -45, 24, -48, 23, -34, -13, -39)
  for (let i = 0; i < 10; i++)
    shape(c, "#abb8ae", i * 3.6 - 13, -40 + i * 0.5, i * 3.6 - 11, -36 + i * 0.5, i * 3.6 - 9, -40 + i * 0.5)
  box(c, "#b35b34", 21, -51, 12, 19, 4)
  box(c, "#5c4131", 25, -47, 5, 11, 3)
  line(c, "#c68b4e", 4, -52, -2, -37, -30)
  shape(c, "#657777", -43, -32, -28, -29, -31, -19, -44, -26)
  line(c, "#dfe0c8", 2, -28, -29, -31, -19)
}
