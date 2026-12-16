import { plans } from "./content"
import { dist, key, type Pos, round, type Site } from "./model"
import type { World } from "./world"

export const steps = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
]
export function inside(p: Pos, b: Site) {
  const { w, h } = plans[b.kind]
  return p.x >= b.x && p.x < b.x + w && p.y >= b.y && p.y < b.y + h
}
export function adjacent(p: Pos, to: Pos, w = 1, h = 1) {
  return Math.max(to.x - p.x, 0, p.x - to.x - w + 1) + Math.max(to.y - p.y, 0, p.y - to.y - h + 1) === 1
}
export function open(world: World, p: Pos) {
  return !world.cell(p.x, p.y).water && !world.item(p) && !world.state.sites.some((b) => inside(p, b))
}
type Node = Pos & { cost: number; score: number; prev?: Node }
// A bounded A* search. Failed jobs stay available for a later planning pass.
export function route(world: World, start: Pos, to: Pos, w = 1, h = 1, exact = false, limit = 2400) {
  const origin = round(start)
  const queue: Node[] = [{ ...origin, cost: 0, score: 0 }]
  const costs = new Map([[key(origin), 0]])
  while (queue.length && limit-- > 0) {
    let best = 0
    for (let i = 1; i < queue.length; i++) if (queue[i].score < queue[best].score) best = i
    const cur = queue[best]
    queue[best] = queue[queue.length - 1]
    queue.pop()
    if (exact ? dist(cur, to) === 0 : adjacent(cur, to, w, h)) {
      const path: Pos[] = []
      for (let n: Node | undefined = cur; n?.prev; n = n.prev) path.push({ x: n.x, y: n.y })
      return path.reverse()
    }
    for (const d of steps) {
      const p = { x: cur.x + d.x, y: cur.y + d.y },
        cost = cur.cost + 1
      if (cost >= (costs.get(key(p)) ?? Infinity) || !open(world, p)) continue
      costs.set(key(p), cost)
      const score =
        cost + Math.max(to.x - p.x, 0, p.x - to.x - w + 1) + Math.max(to.y - p.y, 0, p.y - to.y - h + 1)
      queue.push({ ...p, cost, score, prev: cur })
    }
  }
  return null
}
