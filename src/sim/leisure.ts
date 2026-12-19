import { day, step } from "./content"
import { adult, stage } from "./history"
import { phase, relaxing } from "./life"
import { dist, type Job, key, type Person, type Pos, round } from "./model"
import { open, perimeter, route, steps } from "./navigation"
import { hash } from "./noise"
import { encounter, preference } from "./relationships"
import type { World } from "./world"

export function socialPath(world: World, p: Person, to: Pos, { w, h } = { w: 1, h: 1 }) {
  const occupied = new Set(
    world.state.people.filter((a) => a !== p && !a.indoors).map((a) => key(a.job?.route.at(-1) ?? round(a))),
  )
  const rim = perimeter(to, w, h)
  for (const t of rim.sort((a, b) => dist(p, a) - dist(p, b))) {
    if (!open(world, t) || occupied.has(key(t))) continue
    const path = route(world, p, t, 1, 1, true, 500)
    if (path) return path
  }
  return null
}
function join(p: Person, other: Person, path: Pos[], duration: number): Job {
  p.idle = 0
  return {
    action: "chat",
    route: path,
    target: other.id,
    item: "food",
    progress: 0,
    duration,
    source: 0,
    amount: 0,
  }
}
export function socialize(world: World, p: Person) {
  const s = world.state
  for (const q of [...s.people].sort((a, b) => preference(p, b) - preference(p, a))) {
    if (
      q === p ||
      stage(q) === "baby" ||
      (p.affinity[q.id] ?? 0) < -12 ||
      (q.affinity[p.id] ?? 0) < -12 ||
      (adult(q) && phase(q, s.clock, s.hours) === "work") ||
      phase(q, s.clock + 10, s.hours) === "sleep" ||
      q.rest ||
      !q.job ||
      !relaxing(q.job) ||
      q.job.action === "chat" ||
      q.job.route.length ||
      dist(p, q) > 6 ||
      q.hunger >= 39 ||
      q.raw ||
      q.bag.food + q.bag.wood + q.bag.stone
    )
      continue
    const path = socialPath(world, p, round(q))
    if (!path || path.length > 7) continue
    const duration = 6 + 6 * (p.traits.social + q.traits.social)
    p.job = join(p, q, path, duration)
    q.job = join(q, p, [], duration)
    return true
  }
  return false
}
// The pair shares one clock. Nobody gains familiarity during approach.
export function converse(world: World, p: Person, j: Job) {
  const s = world.state,
    q = s.people.find((a) => a.id === j.target)
  if (q?.job?.action !== "chat" || q.job.target !== p.id) {
    p.job = null
    return
  }
  if ([p, q].some((a) => a.hunger > 75 || phase(a, s.clock, s.hours) === "sleep" || a.energy < 15)) {
    p.job = q.job = null
    return
  }
  if (p.id > q.id || q.job.route.length || j.route.length) return
  if (dist(p, q) > 1.05) {
    p.job = q.job = null
    return
  }
  j.progress += step
  q.job.progress = j.progress
  if (j.progress >= j.duration) {
    encounter(s, p, q, 8)
    p.job = q.job = null
    p.idle = q.idle = 1
  }
}
export function destination(world: World, p: Person, water: boolean) {
  const s = world.state,
    base = s.sites.find((b) => b.id === p.home) ?? { x: 0, y: 0 }
  const radius = stage(p) === "child" ? 3 : water ? 14 : 3 + Math.floor(p.traits.curiosity * 4)
  const angle = hash(p.id, Math.floor(s.clock), world.seed) * Math.PI * 2
  let best: Pos | undefined,
    min = Infinity
  for (let x = base.x - radius; x <= base.x + radius; x++)
    for (let y = base.y - radius; y <= base.y + radius; y++) {
      const point = { x, y },
        d = dist(p, point)
      if (
        d < 2 ||
        s.people.some((a) => a !== p && key(a.job?.route.at(-1) ?? round(a)) === key(point)) ||
        d > radius * 1.5 ||
        !open(world, point)
      )
        continue
      if (water && !steps.some((a) => world.cell(x + a.x, y + a.y).water)) continue
      const cost = water
        ? d
        : Math.hypot(
            x - base.x - radius * Math.cos(angle) * 0.65,
            y - base.y - radius * Math.sin(angle) * 0.65,
          )
      if (cost < min) {
        min = cost
        best = point
      }
    }
  return best
}
export function freeTime(
  world: World,
  p: Person,
  take: (action: Job["action"], to: Pos, id: number, duration: number) => boolean,
) {
  const s = world.state,
    h = s.sites.find((b) => b.id === p.home)
  const phaseNow = phase(p, s.clock, s.hours)
  const r = hash(p.id, Math.floor(s.clock * 10), world.seed)
  const span = phaseNow === "work" ? 4 : phaseNow === "morning" || phaseNow === "lunch" ? 6 : 11 + 8 * r
  if (
    (phaseNow !== "work" || !adult(p)) &&
    phase(p, s.clock + 10, s.hours) !== "sleep" &&
    r < 0.18 + p.traits.social * 0.68 &&
    socialize(world, p)
  )
    return
  const fire = s.sites.find((b) => b.kind === "fire" && b.finished && b.demolition === null)
  if (fire && r < 0.2 + p.traits.social * 0.4 && take("visit", fire, fire.id, span)) return
  if (h && (r > 0.62 + p.traits.curiosity * 0.22 || p.energy < 42) && take("homeTime", h, h.id, span)) return
  const water =
    stage(p) !== "child" &&
    phaseNow === "evening" &&
    r < 0.15 + p.traits.curiosity * 0.48 &&
    phase(p, s.clock + day / 9, s.hours) === "evening"
  const place = destination(world, p, water)
  if (place && take(water ? "shore" : "walk", place, 0, span)) return
  if (h && take("homeTime", h, h.id, span)) return
  p.idle = 3
}
