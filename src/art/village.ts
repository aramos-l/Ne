import { growth, plans } from "../sim/content"
import type { Person, Site } from "../sim/model"
import { box, type Ctx, dice, light, line, oval, shade, shape, stamp, tile } from "./brush"
import { bush } from "./nature"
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
function windowPane(c: Ctx, x: number, y: number) {
  box(c, "#693e2b", x - 11, y - 13, 22, 25, 3)
  box(c, "#ffcb71", x - 8, y - 10, 16, 19, 2)
  line(c, "#92543a", 2, x, y - 10, x, y + 9)
  line(c, "#92543a", 2, x - 9, y, x + 8, y)
  box(c, "#e6ae6e", x - 13, y + 10, 26, 4)
}
function shed(c: Ctx) {
  shade(c, 68, 22)
  box(c, "#674630", -52, -62, 104, 62)
  for (let i = 0; i < 8; i++) box(c, "#815336", -50, -58 + i * 7, 100, 6)
  box(c, "#c28b56", -56, -5, 112, 9)
  line(c, "#8d5b3e", 3, -55, 4, 55, 4)
  for (const x of [-51, 0, 51]) {
    box(c, "#754529", x - 5, -60, 10, 64)
    box(c, "#cd8c51", x - 4, -59, 6, 60)
    line(c, "#f0b976", 1, x - 3, -48, x - 3, -5)
    for (const dir of [-1, 1])
      if (Math.abs(x + dir * 15) < 52) line(c, "#b77a45", 5, x, -33, x + dir * 15, -49)
  }
  for (const [x, y] of [
    [-43, -21],
    [-24, -21],
    [-32, -40],
  ]) {
    box(c, "#77482b", x - 1, y - 1, 20, 20)
    box(c, "#d69a58", x, y, 18, 18)
    box(c, "#ac6b38", x + 2, y + 2, 14, 14)
    line(c, "#edb974", 2, x + 2, y + 2, x + 16, y + 16)
    line(c, "#edb974", 2, x + 2, y + 16, x + 16, y + 2)
  }
  for (const [x, y] of [
    [15, -11],
    [34, -10],
    [24, -23],
  ]) {
    oval(c, "#dbaf71", x, y, 10, 12)
    oval(c, "#f5d694", x - 2, y - 2, 7, 10)
    shape(c, "#f1cb85", x, y - 8, x - 6, y - 16, x + 5, y - 16)
    line(c, "#996338", 2, x - 4, y - 11, x + 4, y - 11)
  }
  for (let i = 0; i < 11; i++) {
    const x = -49 + i * 9
    shape(
      c,
      ["#56847a", "#6f9c88", "#628f80"][i % 3],
      x,
      -89,
      x + 10,
      -89,
      (x + 10) * 1.24,
      -48,
      x * 1.24,
      -48,
    )
    line(c, "#a4b99a", 1.3, x, -88, x * 1.24, -49)
  }
  box(c, "#9c633d", -64, -50, 128, 7)
  line(c, "#f1b878", 2, -63, -49, 63, -49)
  line(c, "#845435", 5, -51, -89, 51, -89)
  for (const [x, y] of [
    [26, 2],
    [39, 2],
    [32, -8],
  ]) {
    line(c, "#89522f", 12, x, y, x + 16, y - 7)
    line(c, "#bc8045", 4, x, y - 2, x + 16, y - 9)
    oval(c, "#efbf78", x, y, 5, 5)
    oval(c, "#bd7f46", x, y, 3, 3)
  }
}
function cottage(c: Ctx) {
  const r = dice(773)
  shade(c, 71, 22)
  box(c, "#694633", -56, -57, 112, 60, 4)
  for (let i = 0; i < 7; i++) {
    box(c, "#eec78c", -53, -55 + i * 7, 106, 7)
    line(c, "#dbab72", 1, -52, -48 + i * 7, 52, -48 + i * 7)
  }
  for (let i = -1; i <= 1; i += 2) {
    box(c, "#865131", i * 51 - 4, -55, 8, 50)
    line(c, "#b67a44", 2, i * 51 - 3, -48, i * 51 - 3, -7)
  }
  for (let i = 0; i < 10; i++) box(c, i % 3 ? "#948774" : "#b09a7e", -55 + i * 11, -5, 10, 7, 2)
  box(c, "#673c29", -14, -39, 28, 40, 9)
  box(c, "#a66135", -11, -36, 22, 37, 8)
  for (let i = 0; i < 4; i++) line(c, "#904a27", 1, -8 + i * 5, -31, -8 + i * 5, -1)
  oval(c, "#ffdc84", 6, -15, 2, 2)
  box(c, "#bb8761", -16, -1, 32, 5)
  box(c, "#daad7e", -19, 4, 38, 5)
  for (const i of [-1, 1]) windowPane(c, i * 36, -24)
  // Tiled roof and ridge.
  shape(c, "#6d4031", -68, -45, -41, -98, 38, -98, 68, -45, 60, -38, -60, -38)
  for (let i = 0; i < 6; i++) {
    const w = 43 + i * 4
    const n = 8 + i
    for (let j = 0; j < n; j++) {
      const x = -w + (j * w * 2) / n,
        y = -96 + 8 * i,
        h = 10 + r() * 3
      box(c, "#8c4131", x - 2, y, (w * 2) / n + 4, h + 2, 4)
      box(
        c,
        ["#c45b39", "#d87446", "#de804b", "#cc6540"][Math.floor(r() * 4)],
        x - 2,
        y,
        (w * 2) / n + 3,
        h,
        4,
      )
      line(c, "#eb9358", 1, x, y + 3, x, y + h - 3)
    }
  }
  line(c, "#7a432b", 7, -42, -95, 42, -95)
  line(c, "#eca663", 3, -42, -97, 42, -97)
  for (const k of [-1, 1]) line(c, "#9b4e2d", 4, k * 42, -94, k * 66, -46)
  box(c, "#b67a55", 21, -114, 15, 34)
  for (let i = 0; i < 5; i++) line(c, "#92573e", 1, 21, -111 + i * 6, 36, -111 + i * 6)
  box(c, "#88523f", 18, -117, 21, 6)
  box(c, "#db9864", 18, -118, 21, 3)
  shape(c, "#91522d", -28, -47, 0, -78, 28, -47)
  shape(c, "#f1cb8d", -25, -47, 0, -71, 25, -47)
  line(c, "#653f2d", 7, -29, -45, 0, -76, 29, -45)
  line(c, "#f8b86f", 3, -29, -48, 0, -79, 29, -48)
  oval(c, "#804b2b", 0, -57, 7, 7)
  oval(c, "#ffd678", 0, -57, 5, 5)
  line(c, "#85472c", 1.6, 0, -62, 0, -52)
  line(c, "#85472c", 1.6, -5, -57, 5, -57)
  for (const k of [-1, 1]) {
    c.save()
    c.translate(k * 52, 6)
    c.scale(0.66, 0.65)
    bush(c, 8, false)
    c.restore()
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
export function building(c: Ctx, b: Site, t: number, dark: number) {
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
    box(c, "#96613a", -w / 2, -h, w, h, 8)
    for (let i = 0; i < 6; i++) {
      const y = -h + 10 + 17 * i
      line(c, "#754a30", 12, -w / 2 + 7, y, w / 2 - 7, y)
      line(c, "#c98c50", 8, -w / 2 + 7, y - 3, w / 2 - 7, y - 3)
      if (b.crop === "grow" || b.crop === "ripe")
        for (let j = 0; j < 10; j++) {
          const x = -70 + j * 15,
            k = b.growth / growth
          for (const sign of [-1, 1])
            oval(
              c,
              k > 0.85 ? "#f4ce58" : sign === 1 ? "#67994b" : "#91bd4f",
              x + sign * 3,
              y - 5,
              3,
              4 + k * 6,
              sign * 0.59,
            )
        }
    }
    fence(c, -78, -h + 3, 6)
  } else {
    if (b.kind === "mill") {
      stamp(c, "mill", sawmill)
      for (let i = 0; i < b.output; i++) box(c, i % 2 ? "#dfaa62" : "#f2c487", 12, -8 - i * 3, 40, 3)
      return
    }
    if (b.kind === "store") {
      stamp(c, b.kind, shed)
      return
    }
    stamp(c, b.kind, cottage)
    smoke(c, 28, -119, t)
    for (const sign of [-1, 1]) {
      c.save()
      c.globalAlpha = dark
      light(c, "#ffc252e0", sign * 36, -24, 34)
      c.restore()
    }
  }
}
const colors = ["#c95c3d", "#398688", "#6370a0", "#ec9c38", "#975276", "#417555"]
export function person(c: Ctx, p: Person, t: number) {
  const walking = !!p.job?.route.length,
    working = p.job && !walking && !["walk", "visit", "return", "eat"].includes(p.job.action)
  const swing = Math.sin(t * (walking ? 10 : 5)),
    rest = p.rest > 0
  shade(c, 16, 5)
  c.translate(0, (rest ? 7 : 0) - Math.abs(swing) * (walking ? 3 : 0.8))
  const shirt = colors[p.look % 6],
    hair = ["#583929", "#8b4e29", "#b66432", "#4b3732"][p.look % 4]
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
  if (p.look % 3 !== 1) {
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
  shape(c, "#73432c", -60, -66, -32, -110, 43, -110, 58, -65, 56, -58, -59, -58)
  for (let i = 0; i < 12; i++) {
    const x = -59 + i * 9.8,
      u = -32 + i * 6.3
    shape(c, ["#ae6945", "#c37c4a", "#b67143"][i % 3], x, -66, u, -109, u + 6.6, -109, x + 10, -66)
    line(c, "#ecac6d", 1, x, -66, u, -109)
  }
  line(c, "#edc782", 5, -59, -65, 57, -65)
  line(c, "#ac7445", 5, -32, -110, 44, -110)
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
