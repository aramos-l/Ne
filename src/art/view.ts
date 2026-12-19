import { arable, bounds, effort, plotAt, survey } from "../sim/agriculture"
import { growth, type Period, plans, teardownTime } from "../sim/content"
import { segment } from "../sim/land"
import { type Kind, key, type Person, type Pos, round, type Site } from "../sim/model"
import { type Game, hour } from "../sim/settlement"
import { hash } from "../sim/world"
import { box, type Ctx, dice, light, line, oval, stamp, tau, tile } from "./brush"
import { Ground } from "./ground"
import { drawRoad, indicators } from "./infrastructure"
import { bush, stone, stump, tree } from "./nature"
import { building, drawPlot, fence, person, pile } from "./village"

export type Tool = "gather" | "crop" | "zone" | "road" | "erase" | Kind | null
export class View {
  x = 0
  y = 0
  zoom = 1
  target = 1
  follow = 0
  hover?: Pos
  drag?: Pos
  selected?: Pos
  active = 0
  ageFilter = "all"
  soil = false
  brush: Period = "work"
  get showSoil() {
    return this.soil || this.tool === "crop" || this.tool === "field"
  }
  zoneMill = 0
  zoneId = 0
  tool: Tool = null
  reason: string | null = null
  motion = true
  private positions = new Map<number, Pos>()
  ground: Ground
  constructor(
    public game: Game,
    public menu = false,
  ) {
    this.ground = new Ground(game.world)
  }
  point(x: number, y: number) {
    return {
      x: (x - innerWidth / 2) / this.zoom / tile + this.x,
      y: (y - innerHeight / 2) / this.zoom / tile + this.y,
    }
  }
  center(p: Pos = { x: 0, y: 0 }) {
    this.follow = 0
    this.x = p.x
    this.y = p.y
  }
  update(dt: number) {
    for (const p of this.game.s.people) {
      const last = this.positions.get(p.id) ?? { x: p.x, y: p.y }
      const fraction = this.game.s.speed ? 1 - Math.exp(-dt * 20) : 1
      last.x += (p.x - last.x) * fraction
      last.y += (p.y - last.y) * fraction
      this.positions.set(p.id, last)
    }
    this.zoom += (this.target - this.zoom) * (1 - Math.exp(-dt * 12))
    const a = this.game.s.people.find((p) => p.id === this.follow)
    if (a) {
      this.x += (a.x - this.x) * Math.min(1, dt * 6)
      this.y += (a.y - this.y) * Math.min(1, dt * 6)
    }
  }
  hit(p: Pos) {
    return this.game.s.people.find(
      (a) => !a.indoors && Math.abs(p.x - a.x) < 0.38 && p.y - a.y > -1 && p.y - a.y < 0.2,
    )
  }
  resource(p: Pos) {
    const cell = round(p)
    if (this.game.world.item(cell)) return cell
    for (let i = 1; i <= 2; i++) {
      const a = { x: cell.x, y: cell.y + i }
      if (a.y - p.y < 1.6 && this.game.world.item(a) === "wood") return a
    }
    return cell
  }
  draw(c: Ctx, width: number, height: number, animation: number) {
    const t = this.motion ? animation : 0
    const g = this.game,
      world = g.world,
      s = g.s
    if (this.menu) {
      this.zoom = Math.max(width / 910, height / 570)
      this.x = -0.8
      this.y = 0.1
    }
    const a = width / this.zoom / tile / 2,
      b = height / this.zoom / tile / 2
    const x0 = Math.floor(this.x - a) - 1,
      x1 = Math.ceil(this.x + a) + 1,
      y0 = Math.floor(this.y - b) - 1,
      y1 = Math.ceil(this.y + b) + 3
    const dark = this.menu ? 0 : Math.min(1, Math.max(0, (Math.cos((hour(s.clock) * tau) / 24) + 0.05) * 2))
    c.save()
    c.translate(width / 2, height / 2)
    c.scale(this.zoom, this.zoom)
    c.translate(-this.x * tile, -this.y * tile)
    this.ground.draw(c, x0, y0, x1, y1)
    if (this.showSoil) {
      c.save()
      c.globalAlpha = 0.54
      for (let x = x0; x <= x1; x++)
        for (let y = y0; y <= y1; y++) {
          const point = { x, y }
          if (!arable(world, point, this.zoneId ? this.zoneMill : 0)) continue
          c.fillStyle = ["#b56b37", "#ebc445", "#aed05e", "#4caa50", "#146545"][
            Math.min(4, Math.floor(world.fertility(point) / 20))
          ]
          c.fillRect((x - 0.5) * tile, (y - 0.5) * tile, tile + 0.3, tile + 0.3)
        }
      c.restore()
    }
    for (let layer = 0; layer <= 1; layer++)
      for (let x = x0; x <= x1; x++)
        for (let y = y0; y <= y1; y++) if (s.roads[key({ x, y })]) drawRoad(c, s, x, y, layer)
    if (this.menu) {
      c.save()
      c.translate(110, 135)
      stamp(c, "path", (q) => {
        const r = dice(912)
        for (let i = 0; i < 180; i++) {
          const y = r() * 143 - 27,
            x = 10 + Math.sin(y * 0.033) * 16 - y * 0.32
          oval(q, "#dfc38499", x, y - 100, 19 + r() * 11, 7)
        }
        for (let i = 0; i < 130; i++) {
          const y = r() * 140 - 30,
            x = 10 + Math.sin(y * 0.033) * 16 - y * 0.32
          oval(q, i % 2 ? "#b7996599" : "#f9e3b2bb", x + r() * 42 - 21, y - 100, r() * 4, 1 + r())
        }
      })
      c.restore()
    }
    const rows: { y: number; x: number; paint: () => void }[] = []
    function add(x: number, y: number, paint: () => void) {
      rows.push({ x, y, paint })
    }
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const cell = world.cell(x, y),
          px = x * tile,
          py = y * tile
        const v = Math.floor(hash(x, y, world.seed + 493) * 36)
        if (cell.water) {
          const k = Math.sin(t * 1.1 + v)
          oval(
            c,
            `rgba(244,255,235,${0.34 + k * 0.27})`,
            px + Math.sin(v) * 18 + k * 6,
            py + Math.cos(v) * 21,
            6 + k * 4,
            1,
          )
          if (v % 4 === 0) oval(c, "#e1fff2bd", px + k * 5, py + 6, 3, 0.8)
          continue
        }
        let item = world.item(cell)
        if (this.menu) {
          if (x >= -1 && x <= 5 && y >= -2 && y <= 3) item = undefined
          if (
            (x === -1 && y === -2) ||
            (x === 5 && y === -1) ||
            (y === -3 && x !== 2) ||
            (x === -2 && y === 1) ||
            (x === 5 && y === 3) ||
            (y === 4 && x !== 2 && x !== 0 && x !== -3)
          )
            item = "wood"
          if ((x === 0 && y === 0) || (x === 4 && y === 0)) item = "food"
        }
        if (!item) {
          const stage = world.stage(cell)
          if (stage)
            add(px, py, () => {
              oval(c, "#ab784c", 0, 3, 12, 6)
              oval(c, "#c28d57", -1, 0, 10, 5)
              if (stage === "plant") {
                line(c, "#865738", 3, -4, 3, -4, -15)
                line(c, "#fff1c4", 4, -3, -14, 6, -12)
              } else if (stage === "shoot") {
                line(c, "#617742", 2, 0, 0, 0, -13)
                oval(c, "#639442", 5, -11, 7, 3, -0.6)
                oval(c, "#b7d05c", -4, -8, 6, 3, 0.6)
              }
            })
          else if (s.cleared[key(cell)] === "wood" && !s.roads[key(cell)] && !plotAt(s, cell))
            add(px, py, () => stump(c))
          continue
        }
        add(px + Math.sin(v) * 6, py + 8 + Math.cos(v) * 5, () => {
          if (item === "wood") {
            if (!this.menu && s.people.some((a) => Math.abs(a.x - x) < 0.8 && a.y < y && a.y > y - 2))
              c.globalAlpha = 0.5
            if (!world.mature(cell)) c.scale(0.54, 0.56)
            tree(c, v, t)
          } else stamp(c, item + v, (q) => (item === "stone" ? stone(q, v) : bush(q, v)))
        })
      }
    if (this.menu) {
      add(112, 6, () => {
        fence(c, -125, -15, 3)
        fence(c, 56, -15, 3)
        c.scale(1.48, 1.48)
        building(c, { kind: "hut", finished: true } as Site, t, dark)
      })
      add(213, 125, () => {
        c.scale(0.87, 0.86)
        drawPlot(c, {
          x: 0,
          y: 0,
          w: 3,
          h: 2,
          crop: "grow",
          growth: growth * 0.88,
          legacy: true,
          fieldWork: 0,
          id: 1,
          farm: 1,
          cared: true,
          produce: 0,
          fertility: 50,
        })
      })
      add(20, 99, () => {
        c.scale(1.28, 1.28)
        building(c, { kind: "fire", finished: true } as Site, t, dark)
      })
      add(72, 79, () => {
        c.scale(1.2, 1.2)
        person(c, { ...s.people[0], look: 0 }, t)
      })
      add(-36, 70, () => pile(c))
    } else {
      for (const plot of s.plots) {
        if (plot.x + plot.w < x0 || plot.x > x1 || plot.y + plot.h < y0 || plot.y > y1) continue
        c.save()
        c.translate((plot.x + (plot.w - 1) / 2) * tile, (plot.y + plot.h - 0.5) * tile)
        c.globalAlpha = plot.farm === this.zoneMill && this.zoneId ? 0.33 : 1
        drawPlot(c, plot)
        c.restore()
      }
      for (const store of s.stores)
        if (!s.sites.some((b) => b.x === store.x && b.y === store.y))
          add(store.x * tile, store.y * tile + 8, () => pile(c))
      for (const site of s.sites) {
        if (site.x < x0 - 3 || site.y < y0 - 2 || site.x > x1 || site.y > y1) continue
        const size = plans[site.kind]
        const x = (site.x + (size.w - 1) / 2) * tile,
          y = (site.y + size.h - 0.5) * tile
        add(x, y, () =>
          building(
            c,
            site,
            t,
            dark,
            site.kind === "store" ? s.stores.find((a) => key(a) === key(site))?.stock : undefined,
          ),
        )
      }
      for (const p of s.people) {
        if (p.indoors) continue
        const position = this.positions.get(p.id) ?? p
        add(position.x * tile, position.y * tile, () => {
          if (this.active === p.id) ring(c, p)
          person(c, p, animation)
          if (p.rest > 0) {
            c.fillStyle = "#fff9de"
            c.font = "bold 14px sans-serif"
            c.fillText("z Z", 10, -46)
          }
        })
      }
    }
    rows.sort((a, b) => a.y - b.y)
    for (const row of rows) {
      c.save()
      c.translate(row.x, row.y)
      row.paint()
      c.restore()
    }
    if (dark > 0) {
      c.fillStyle = `rgba(36,51,101,${dark * 0.36})`
      c.fillRect(x0 * tile, y0 * tile, (x1 - x0) * tile, (y1 - y0) * tile)
      for (const site of s.sites)
        if (site.finished && site.kind === "fire") {
          const size = plans[site.kind]
          light(c, "#ffb94565", (site.x + (size.w - 1) / 2) * tile, (site.y + size.h - 1) * tile, 120 * dark)
        }
    }
    for (let i = 0; i < 85; i++) {
      const x = (x0 + hash(i, 6, 17) * (x1 - x0)) * tile + Math.sin(i + t * 0.4) * 22
      const y = (y0 + hash(i, 46, 87) * (y1 - y0)) * tile + Math.sin(i + t * 0.8) * 9
      c.globalAlpha = 0.45 + 0.4 * Math.sin(i + t)
      oval(c, "#fff7b2", x, y, 1.8, 1.8)
      if (dark) light(c, "#fff66b9a", x, y, 8)
    }
    c.globalAlpha = 1
    if (!this.menu) {
      this.overlay(c)
      // Screen-readable marks always follow all depth-sorted sprites and lighting.
      for (const o of s.orders) {
        if (o.x < x0 || o.y < y0 || o.x > x1 || o.y > y1) continue
        const job = s.people.find((p) => p.job?.target === o.id)?.job
        const x = o.x * tile,
          y = o.y * tile + 8
        if (job && !job.route.length) {
          box(c, "#384638", x - 24, y - 5, 48, 10, 5)
          box(c, "#ffe080", x - 22, y - 3, (44 * job.progress) / job.duration, 6, 3)
        } else {
          if (o.clear) {
            oval(c, "#945b35", x, y, 9, 9)
            line(c, "#fff2bd", 2, x - 4, y + 4, x + 2, y - 2)
            line(c, "#fff2bd", 3, x - 1, y - 5, x + 5, y + 1)
          } else {
            oval(c, "#325745", x, y, 9, 9)
            line(c, "#fff2bd", 2, x - 4, y - 1, x - 1, y + 3, x + 5, y - 4)
          }
        }
      }
      for (const t of s.plots)
        if (t.fieldWork && s.people.some((a) => a.job?.target === t.id && !a.job.route.length)) {
          const x = (t.x + (t.w - 1) / 2) * tile,
            y = t.y * tile
          box(c, "#405239", x - 26, y + 18, 52, 9, 5)
          box(c, "#f5d47e", x - 24, y + 20, (48 * t.fieldWork) / effort(t), 5, 3)
        }
      for (const b of s.sites) {
        const x = (b.x + (plans[b.kind].w - 1) / 2) * tile,
          y = b.y * tile
        if (b.kind === "store" && this.zoom >= 0.8 && b.demolition === null) indicators(c, b, x, y + 5)
        if (b.demolition !== null) {
          box(c, "#734133", x - 22, y - 4, 44, 8, 4)
          box(c, "#ffbf74", x - 20, y - 2, (40 * b.demolition) / teardownTime, 4, 2)
        } else if (s.people.some((p) => p.indoors && p.home === b.id)) {
          oval(c, "#33574e", x, y - 21, 17, 11)
          c.fillStyle = "#fff6d7"
          c.font = "bold 13px Nunito"
          c.fillText("z Z", x - 9, y - 17)
        }
      }
    }
    c.restore()
    const vignette = c.createRadialGradient(
      width * 0.52,
      height * 0.48,
      height * 0.35,
      width * 0.53,
      height * 0.51,
      Math.hypot(width, height) * 0.58,
    )
    vignette.addColorStop(0, "#2f512500")
    vignette.addColorStop(1, "#2248314d")
    c.fillStyle = vignette
    c.fillRect(0, 0, width, height)
  }
  private overlay(c: Ctx) {
    const { hover, drag, selected, tool } = this
    const rect = (x: number, y: number, w: number, h: number, bad = false) => {
      box(c, bad ? "#da684340" : "#fff4bf3a", (x - 0.5) * tile, (y - 0.5) * tile, w * tile, h * tile, 5)
      c.strokeStyle = bad ? "#ed7154" : "#fff7cf"
      c.lineWidth = 2.3
      c.stroke()
    }
    if (selected && !tool) {
      const b = this.game.s.sites.find((b) => b.id === this.active)
      if (b) rect(b.x, b.y, plans[b.kind].w, plans[b.kind].h)
      else rect(selected.x, selected.y, 1, 1)
    }
    const owner = this.zoneMill || this.active
    if (owner) {
      const areas = [
        ...this.game.s.zones
          .filter((z) => z.mill === owner)
          .map((z) => ({ ...bounds(z, z.end), plant: z.plant })),
      ]
      for (const t of this.game.s.plots)
        if (t.farm === owner) {
          c.fillStyle = "#effeb72b"
          c.fillRect((t.x - 0.5) * tile, (t.y - 0.5) * tile, tile, tile)
          c.strokeStyle = "#fff6c1"
          c.lineWidth = 2
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            if (plotAt(this.game.s, { x: t.x + dx, y: t.y + dy })?.farm !== owner) {
              c.beginPath()
              c.moveTo((t.x + (dx + dy) / 2) * tile, (t.y + (dy + dx) / 2) * tile)
              c.lineTo((t.x + (dx - dy) / 2) * tile, (t.y + (dy - dx) / 2) * tile)
              c.stroke()
            }
        }
      areas.forEach((a, i) => {
        rect(a.x, a.y, a.w, a.h)
        const x = a.x * tile,
          y = a.y * tile
        oval(c, "plant" in a && !a.plant ? "#9e623e" : "#325b45", x, y, 13, 13)
        c.fillStyle = "#fff6d8"
        c.font = "bold 14px Nunito"
        c.textAlign = "center"
        c.fillText(String(i + 1), x, y + 5)
        c.textAlign = "start"
      })
    }
    if (!hover || !tool) return
    if (tool === "road" || tool === "erase") {
      for (const p of segment(drag ?? hover, hover))
        oval(c, tool === "road" ? "#ffe298bb" : "#dd886aaa", p.x * tile, p.y * tile, 18, 17)
    } else if (tool === "gather" || tool === "zone" || tool === "crop") {
      const start = drag ?? hover
      rect(
        Math.min(hover.x, start.x),
        Math.min(hover.y, start.y),
        Math.abs(hover.x - start.x) + 1,
        Math.abs(hover.y - start.y) + 1,
        tool === "crop" && !survey(this.game.world, start, hover, this.zoneId ? this.zoneMill : 0),
      )
    } else {
      const { w, h } = plans[tool]
      for (let x = -2; x < w + 2; x++)
        for (let y = -2; y < h + 2; y++) {
          c.strokeStyle = "#fff9d656"
          c.lineWidth = 0.9
          c.strokeRect((hover.x + x - 0.5) * tile, (hover.y + y - 0.5) * tile, tile, tile)
        }
      c.save()
      c.translate((hover.x + (w - 1) / 2) * tile, (hover.y + h - 0.5) * tile)
      c.globalAlpha = 0.58
      building(c, { kind: tool, finished: true } as Site, 0, 0)
      c.restore()
      rect(hover.x, hover.y, w, h, !!this.reason)
    }
  }
}
function ring(c: Ctx, p: Person) {
  oval(c, "#fff6bd5c", 0, 0, 22, 10)
  c.strokeStyle = "#fff3c0"
  c.lineWidth = 2
  c.stroke()
  const y = -65 + Math.sin(p.energy) * 2
  line(c, "#fff5b9", 4, -5, y - 5, 0, y, 5, y - 5)
}
