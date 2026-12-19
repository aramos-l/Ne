import { forecast } from "./agriculture"
import { capacity, goods, harvest, plans } from "./content"
import { freeStock, reserve, room, warehouse } from "./economy"
import { adult } from "./history"
import { type Good, key, type Pos, type Site } from "./model"
import { inside, reachable, route, steps } from "./navigation"
import { demand, eligible, rectangle, space, supplyAreas, target, workers } from "./production"
import type { World } from "./world"

export type Problem =
  | "clearing"
  | "plots"
  | "zone"
  | "forest"
  | "missing"
  | "full"
  | "storage"
  | "access"
  | "delivery"
  | "staff"
  | "site"
export type Report = {
  problem?: Problem
  status: "off" | "pending" | "working" | "enough" | "blocked"
  site?: number
}
const stopped = (problem: Problem, site?: number): Report => ({ problem, site, status: "blocked" })

export function accessible(world: World, p: Pos, w = 1, h = 1) {
  return world.state.people.some((a) => route(world, a, p, w, h) !== null)
}
function storageProblem(world: World, item: Good): Problem | undefined {
  const s = world.state
  const destinations = s.stores.filter((t) => {
    const b = warehouse(s, t)
    return t.id === 2 || (b && b.demolition === null && !b.refused.includes(item))
  })
  if (!destinations.length) return "storage"
  if (!destinations.some((t) => room(s, t, item) > 0)) return "full"
  if (
    !destinations.some(
      (t) => room(s, t, item) > 0 && accessible(world, t, t.id === 2 ? 1 : 2, t.id === 2 ? 1 : 2),
    )
  )
    return "delivery"
}
export function siteProblem(world: World, b: Site): Problem | undefined {
  const { w, h } = plans[b.kind]
  if (!accessible(world, b, w, h)) return "site"
  const s = world.state
  if (b.demolition !== null) return
  if (!b.finished) {
    const queue = s.orders.filter((o) => inside(o, b))
    if (queue.length) return queue.some((o) => accessible(world, o)) ? "clearing" : "access"
    return
  }
  if ((b.kind === "mill" || b.kind === "field" || b.kind === "quarry") && !workers(s, b.id).length)
    return "staff"
  if (b.kind === "field") {
    const plots = s.plots.filter((t) => t.farm === b.id)
    if (!plots.length) return "plots"
    if (
      plots.some(
        (t) =>
          (t.crop === "ripe" || t.produce) &&
          !s.people.some((a) => a.job?.target === t.id) &&
          space(s, "food") < Math.min(capacity, t.produce || forecast(t)),
      )
    )
      return storageProblem(world, "food") ?? "full"
  }
}
function sources(world: World, item: Good, manual: Pos[]): Problem | undefined {
  const s = world.state,
    areas = supplyAreas(s, item)
  if (!areas.length && !manual.length) return "zone"
  let unstaffed = false,
    found = false,
    access: Set<string> | undefined
  const check = (t: Pos) => {
    if (!found) {
      found = true
      return accessible(world, t)
    }
    access ??= reachable(world, world.state.people[0])
    return steps.some((d) => access?.has(key({ x: t.x + d.x, y: t.y + d.y })))
  }
  for (const t of manual) if (check(t)) return
  for (const z of areas) {
    const staffed = world.state.people.some((p) => eligible(s, p, z.mill))
    for (const t of rectangle(z, z.end)) {
      if (world.item(t) === item && (item !== "wood" || world.mature(t))) {
        if (!staffed) unstaffed = true
        else if (check(t)) return
      }
    }
  }
  return unstaffed ? "staff" : found ? "access" : item === "wood" ? "forest" : "missing"
}
export function diagnose(world: World, item: Good): Report {
  const s = world.state
  const plansWaiting =
    item === "food" ? [] : s.sites.filter((b) => !b.finished && plans[b.kind][item] > b.delivered[item])
  const orders = s.orders.filter((o) => o.item === item)
  const manual = orders.filter((o) => !o.auto)
  const work = s.people.some(
    (p) =>
      p.job?.item === item &&
      ["collect", "deliver", "fetch", "saw", "pickup", "carryCrop", "reap", "unload", "recover"].includes(
        p.job.action,
      ),
  )
  const transit = s.people.some(
    (p) => (p.bag[item] && p.job?.action !== "stock") || (item === "wood" && p.raw),
  )
  const delta = demand(s, item)
  const goal = target(s, item)
  const fields =
    item === "food"
      ? s.plots.filter((t) => s.sites.some((b) => b.id === t.farm && b.finished && b.demolition === null))
      : []
  const ready = fields.filter((t) => t.crop === "ripe" || t.produce)
  const crop = ready.length > 0
  const growing = fields.some((b) => b.crop === "grow")
  if (!s.people.some(adult)) return stopped("staff")
  for (const b of plansWaiting) {
    if (siteProblem(world, b) === "site") return stopped("site", b.id)
  }
  if (work) return { status: "working" }
  if (plansWaiting.length) {
    const stock = s.stores.filter((t) => freeStock(s, t, item) > 0)
    if (
      stock.length &&
      !stock.some((t) => accessible(world, t, warehouse(s, t) ? 2 : 1, warehouse(s, t) ? 2 : 1))
    )
      return stopped("delivery")
  }
  const requested = delta > 0 || orders.length > 0
  if (!plansWaiting.length && (requested || transit || crop)) {
    const reason = storageProblem(world, item)
    if (reason) return stopped(reason)
    if (
      !transit &&
      (requested || crop) &&
      space(s, item) < Math.min(harvest[item].amount, ...ready.map((t) => t.produce || forecast(t))) &&
      !s.people.some((a) => a.job?.action === "unload")
    )
      return stopped("full")
  }
  if (transit) return { status: "working" }
  if (
    requested &&
    item === "food" &&
    fields.length &&
    !fields.some((t) => workers(s, t.farm).length) &&
    !manual.length &&
    !s.orders.some((o) => o.item === "food") &&
    sources(world, "food", [])
  )
    return stopped("staff", fields[0].farm)
  if (requested) {
    const issue = sources(world, item, manual)
    if (issue && !(item === "food" && (growing || crop) && !goal && !manual.length)) {
      const mill =
        issue === "staff"
          ? s.zones.find((z) => !s.people.some((p) => eligible(s, p, z.mill)))?.mill
          : undefined
      return stopped(issue, mill)
    }
    return { status: "pending" }
  }
  if (plansWaiting.length || crop) return { status: "pending" }
  if (!goal) return { status: "off" }
  if (reserve(s)[item] >= goal) return { status: "enough" }
  return { status: growing ? "working" : "pending" }
}
export function reports(world: World) {
  return Object.fromEntries(goods.map((item) => [item, diagnose(world, item)])) as Record<Good, Report>
}
