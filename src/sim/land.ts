import { arable, plotAt } from "./agriculture"
import { day, plans } from "./content"
import { key, type Pos, round } from "./model"
import { adjacent, inside, open, route, steps } from "./navigation"
import type { World } from "./world"

export function* segment(a: Pos, b: Pos) {
  const p = { ...a }
  yield { ...p }
  const dx = Math.abs(b.x - a.x),
    dy = Math.abs(b.y - a.y)
  while (p.x !== b.x || p.y !== b.y) {
    if (p.y === b.y || (p.x !== b.x && Math.abs(p.x - a.x) * dy <= Math.abs(p.y - a.y) * dx))
      p.x += Math.sign(b.x - a.x)
    else p.y += Math.sign(b.y - a.y)
    yield { ...p }
  }
}
export function road(world: World, p: Pos, remove: boolean) {
  const s = world.state,
    k = key(p),
    r = s.roads[k]
  if (r) {
    if (r.remove === remove) return
    for (const a of s.people) if (a.job?.target === r.id) a.job = null
    if (!r.done) delete s.roads[k]
    else {
      r.remove = remove
      r.work = 0
    }
  } else if (!remove && arable(world, p)) {
    s.roads[k] = { x: p.x, y: p.y, id: s.next++, done: false, remove: false, work: 0 }
  }
}
export function regrow(world: World) {
  const s = world.state
  for (const [k, due] of Object.entries(s.regrowth)) {
    if (s.clock < due) continue
    const item = s.cleared[k]
    if (!item || item === "wood") {
      delete s.regrowth[k]
      continue
    }
    const [x, y] = k.split(",").map(Number)
    s.regrowth[k] = s.clock + day
    if (
      s.roads[k] ||
      plotAt(s, { x, y }) ||
      s.sites.some((b) => inside({ x, y }, b)) ||
      s.stores.some((t) => key(t) === k) ||
      !open(world, { x, y }) ||
      s.people.some((p) => key(round(p)) === k || p.job?.route.some((t) => key(t) === k))
    )
      continue
    const neighbors = steps.map((d) => ({ x: x + d.x, y: y + d.y })).filter((t) => open(world, t))
    delete s.cleared[k]
    const blocksEntrance = s.sites.some((b) => {
      const { w, h } = plans[b.kind]
      return (
        adjacent({ x, y }, b, w, h) && (!neighbors.length || !route(world, neighbors[0], b, w, h, false, 120))
      )
    })
    const blocksPlant = Object.values(s.plants).some(
      (t) =>
        t.planted === null &&
        adjacent({ x, y }, t) &&
        !steps.some((d) => open(world, { x: t.x + d.x, y: t.y + d.y })),
    )
    if (
      blocksPlant ||
      blocksEntrance ||
      neighbors.some((t) => !route(world, neighbors[0], t, 1, 1, true, 120))
    ) {
      s.cleared[k] = item
      continue
    }
    delete s.regrowth[k]
  }
}
