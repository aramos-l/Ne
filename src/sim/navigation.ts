import { plans, roadSpeed } from "./content"
import { dist, key, type Pos, round, type Site } from "./model"
import type { World } from "./world"

export const steps = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
]
export function perimeter(p: Pos, w = 1, h = 1) {
  const rim: Pos[] = []
  for (let i = 0; i < w; i++) rim.push({ x: p.x + i, y: p.y - 1 }, { x: p.x + i, y: p.y + h })
  for (let i = 0; i < h; i++) rim.push({ x: p.x - 1, y: p.y + i }, { x: p.x + w, y: p.y + i })
  return rim
}
export function inside(p: Pos, b: Site) {
  const { w, h } = plans[b.kind]
  return p.x >= b.x && p.x < b.x + w && p.y >= b.y && p.y < b.y + h
}
export function adjacent(p: Pos, to: Pos, w = 1, h = 1) {
  return Math.max(to.x - p.x, 0, p.x - to.x - w + 1) + Math.max(to.y - p.y, 0, p.y - to.y - h + 1) === 1
}
export const solid = (b: Site) => b.finished || b.work > 0
export function open(world: World, p: Pos) {
  return (
    !world.state.plants[key(p)] &&
    !world.cell(p.x, p.y).water &&
    !world.item(p) &&
    !world.state.sites.some((b) => solid(b) && inside(p, b))
  )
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
        cost = cur.cost + (world.state.roads[key(p)]?.done ? 1 / roadSpeed : 1)
      if (cost >= (costs.get(key(p)) ?? Infinity) || !open(world, p)) continue
      costs.set(key(p), cost)
      const score =
        cost +
        (Math.max(to.x - p.x, 0, p.x - to.x - w + 1) + Math.max(to.y - p.y, 0, p.y - to.y - h + 1)) /
          roadSpeed
      queue.push({ ...p, cost, score, prev: cur })
    }
  }
  return null
}

export function reachable(world: World, start: Pos) {
  const queue = [round(start)],
    seen = new Set([key(queue[0])])
  for (let i = 0; i < queue.length && i < 2400; i++) {
    const a = queue[i]
    for (const d of steps) {
      const p = { x: a.x + d.x, y: a.y + d.y }
      if (!seen.has(key(p)) && open(world, p)) {
        seen.add(key(p))
        queue.push(p)
      }
    }
  }
  return seen
}
