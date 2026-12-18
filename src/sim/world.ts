import { basins } from "./basins"
import { agriculture, maturity } from "./content"
import { type Good, key, type Pos, type State } from "./model"
export const chunkSize = 16
export type Cell = Pos & {
  water: boolean
  fertility?: number
  lush: number
  resource?: Good
  variant: number
}

import { hash, noise, seedOf } from "./noise"

export { hash, noise, seedOf }

const start: Record<string, Good> = {
  "-5,-4": "wood",
  "-3,-4": "wood",
  "-4,3": "wood",
  "2,4": "wood",
  "3,4": "wood",
  "-5,0": "wood",
  "1,-4": "stone",
  "-2,4": "stone",
  "-5,3": "stone",
  "-4,-2": "wood",
  "-5,-1": "wood",
  "-5,2": "wood",
  "-4,4": "wood",
  "0,-4": "wood",
  "4,-3": "wood",
  "5,2": "wood",
  "-3,2": "stone",
  "3,-3": "stone",
  "4,3": "stone",
  "-2,-3": "food",
  "3,2": "food",
  "-4,0": "food",
}
export class World {
  readonly seed: number
  private drainage: ReturnType<typeof basins>
  private opening = { ...start }
  private lake = { x: 0, y: 0, ratio: 1 }
  private chunks = new Map<string, Cell[]>()
  constructor(public state: State) {
    this.seed = seedOf(state.seed)
    this.drainage = basins(this.seed)
    if (state.generator >= 2) {
      const angle = hash(81, 35, this.seed) * Math.PI * 2
      this.lake = {
        x: 10 * Math.cos(angle),
        y: 10 * Math.sin(angle),
        ratio: 0.66 + hash(12, 5, this.seed) * 0.8,
      }
      // Keep the walkable core and starting supply, permute the outer ring.
      const ring: string[] = []
      for (let x = -5; x <= 5; x++)
        for (let y = -4; y <= 4; y++) if (Math.abs(x) === 5 || Math.abs(y) === 4) ring.push(key({ x, y }))
      const shuffled = [...ring].sort((a, b) => hash(seedOf(a), 3, this.seed) - hash(seedOf(b), 3, this.seed))
      ring.forEach((id, i) => {
        this.opening[id] = start[shuffled[i]]
      })
    }
  }
  // Continuous river edge, also used to paint the banks between tile centers.
  edge(x: number, y: number) {
    const s = this.seed
    if (this.state.generator === 3) return this.drainage(x, y)
    if (this.state.generator === 2) {
      const low = noise(x / 14, y / 14, s + 72)
      const medium = noise(x / 6, y / 6, s - 15)
      const detail = (noise(x / 2, y / 2, s + 43) - 0.5) * 1.25 + (noise(x, y, s + 98) - 0.5) * 0.43
      const pools = (low * 0.69 + medium * 0.31 - 0.32) * 12
      const lake = Math.hypot(x - this.lake.x, (y - this.lake.y) * this.lake.ratio) - 3.4 + (medium - 0.5) * 3
      const clearing = 6.9 - Math.hypot(x, y)
      return Math.max(clearing, Math.min(pools, lake) + detail)
    }
    const river = 9.6 + Math.sin(y * 0.33) * 1.6 + (noise(0, y / 7, s) - 0.5) * 2.5
    const d = Math.abs(x - river - 42 * Math.round((x - river) / 42))
    return d - 1.6 - noise(x / 4, y / 5, s + 34) * 1.2 + (noise(x * 1.3, y * 1.3, s + 11) - 0.5) * 0.45
  }
  coast(x: number, y: number) {
    return this.state.generator === 3 ? this.drainage(x, y, true) : 10
  }
  private generate(x: number, y: number): Cell {
    const s = this.seed,
      variant = hash(x, y, s),
      lush = noise(x / 6, y / 6, s + 1)
    const water = this.edge(x, y) < 0
    const cell: Cell = { x, y, water, lush, variant }
    if (water) return cell
    if (Math.abs(x) <= 5 && Math.abs(y) <= 4) cell.resource = this.opening[key(cell)]
    else if (variant < (this.state.generator === 3 ? 0.03 + lush ** 4 * 0.88 : 0.085 + lush ** 3 * 0.81))
      cell.resource = "wood"
    else if (hash(x, y, s - 6) < 0.052) cell.resource = "stone"
    else if (hash(x, y, s - 5) < 0.055) cell.resource = "food"
    return cell
  }
  cell(x: number, y: number) {
    const n = chunkSize,
      cx = Math.floor(x / n),
      cy = Math.floor(y / n),
      id = `${cx},${cy}`
    let chunk = this.chunks.get(id)
    if (!chunk) {
      if (this.chunks.size >= 96) this.chunks.delete(this.chunks.keys().next().value as string)
      chunk = Array.from({ length: n * n }, (_, i) =>
        this.generate(cx * n + (i % n), cy * n + Math.floor(i / n)),
      )
      this.chunks.set(id, chunk)
    }
    return chunk[(y - cy * n) * n + x - cx * n]
  }
  fertility(p: Pos) {
    const c = this.cell(p.x, p.y)
    if (c.water) return 0
    if (c.fertility !== undefined) return c.fertility
    const radius = agriculture.shoreRadius
    let nearest = radius
    for (let i = -radius; i <= radius; i++)
      for (let j = -radius; j <= radius; j++) {
        const d = i * i + j * j
        if (d < nearest * nearest && this.cell(p.x + i, p.y + j).water) nearest = Math.sqrt(d)
      }
    const soil = noise(p.x / 10, p.y / 10, this.seed + 304)
    c.fertility = Math.round(
      agriculture.soilBase +
        agriculture.vegetation * c.lush +
        agriculture.soilVariation * soil +
        (agriculture.riverBonus * (radius - nearest)) / (radius - 1),
    )
    return c.fertility
  }
  stage(p: Pos) {
    const t = this.state.plants[key(p)]
    if (!t) return
    if (t.planted === null) return "plant"
    const fraction = (this.state.clock - t.planted) / maturity
    return fraction < 0.1 ? "seedling" : fraction < 0.4 ? "shoot" : fraction < 1 ? "young" : "adult"
  }
  mature(p: Pos) {
    const stage = this.stage(p)
    return stage ? stage === "adult" : !this.state.regrowth[key(p)]
  }
  item(p: Pos) {
    const stage = this.stage(p)
    if (stage) return stage === "adult" || stage === "young" ? "wood" : undefined
    return this.state.cleared[key(p)] ? undefined : this.cell(p.x, p.y).resource
  }
}
