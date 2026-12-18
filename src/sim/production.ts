import { expected } from "./agriculture"
import { capacity, centers, dailyFood, forest, goods, harvest, maturity, plans, sawTime } from "./content"
import { reserve, room } from "./economy"
import { type Good, key, type Person, type Pos, type Site, type State } from "./model"

// Workplaces are sites. The sole source of truth for occupation is the worker.
export const centerSpec = (b: Site) =>
  b.kind in centers ? centers[b.kind as keyof typeof centers] : undefined
export const workplaces = (s: State) =>
  s.sites.filter((b) => centerSpec(b) && b.finished && b.demolition === null)
export const mills = (s: State) => workplaces(s).filter((b) => b.kind === "mill")
export const workers = (s: State, id: number) => s.people.filter((p) => p.workplace === id)
export function assign(s: State, person: number, id: number, replace = 0) {
  const p = s.people.find((a) => a.id === person)
  const old = s.people.find((a) => a.id === replace && a.workplace === id)
  if (person && !p) return false
  const site = workplaces(s).find((b) => b.id === id)
  const spec = site && centerSpec(site)
  if (id && (!spec || (!old && workers(s, id).length >= spec.slots))) return false
  for (const a of [old, p])
    if (a) {
      a.workplace = a === p ? id : 0
      if (
        a.job &&
        ["saw", "collect", "plant", "prepare", "sow", "tend", "reap", "carryCrop"].includes(a.job.action)
      )
        a.job = null
      a.idle = 0
    }
  return true
}
export const specialist = (s: State, p: Person) =>
  p.workplace ? workplaces(s).find((b) => b.id === p.workplace) : undefined
export function professionalSpeed(s: State, p: Person, j: NonNullable<Person["job"]>) {
  const b = specialist(s, p),
    spec = b && centerSpec(b)
  if (!spec || j.item !== spec.item || !spec.tasks.some((task) => task === j.action)) return 1
  return j.action === "saw" && j.target !== p.workplace ? 1 : spec.speed
}
export const target = (s: State, item: Good) =>
  item === "wood" ? Math.max(s.goals.wood, ...mills(s).map((b) => b.goal)) : s.goals[item]
export const contains = (a: Pos, b: Pos, p: Pos) =>
  p.x >= Math.min(a.x, b.x) &&
  p.x <= Math.max(a.x, b.x) &&
  p.y >= Math.min(a.y, b.y) &&
  p.y <= Math.max(a.y, b.y)
export function* rectangle(a: Pos, b: Pos) {
  for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++)
    for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) yield { x, y }
}
export const quantity = (s: State, p: Pos, item: Good) =>
  item === "wood" &&
  ((s.regrowth[key(p)] && !s.cleared[key(p)]) ||
    s.clock - (s.plants[key(p)]?.planted ?? -maturity) < maturity)
    ? forest.young
    : harvest[item].amount
export const cutTime = (item: Good) => harvest[item].time - (item === "wood" ? sawTime : 0)

export function demand(s: State, item: Good, ignore = 0) {
  const stock = reserve(s)[item]
  let pending = 0
  for (const p of s.people) pending += p.bag[item] + (item === "wood" ? p.raw : 0)
  for (const o of s.orders)
    if (
      o.id !== ignore &&
      o.item === item &&
      (o.clear || o.auto || s.people.some((p) => p.job?.target === o.id))
    )
      pending += quantity(s, o, item)
  const need = item === "food" ? 0 : s.sites.reduce((n, b) => n + plans[b.kind][item] - b.delivered[item], 0)
  const crops = item === "food" ? expected(s) : 0
  const min = item === "food" ? Math.max(3, dailyFood * s.people.length) : 0
  const desired = need + Math.max(min, target(s, item) - crops)
  return desired - stock - pending
}
export function space(s: State, item: Good) {
  // Leave room for batches already cut or on the way, without counting unloads twice.
  let free = s.stores.reduce((n, t) => n + room(s, t, item), 0)
  for (const p of s.people)
    if (p.job?.action !== "unload" && p.job?.action !== "deliver")
      free -= p.raw + goods.reduce((n, k) => n + p.bag[k], 0)
  for (const o of s.orders) if (o.auto) free -= quantity(s, o, o.item)
  for (const p of s.people) if (p.job?.action === "reap" || p.job?.action === "carryCrop") free -= capacity
  return free
}
export const outlet = (s: State, item: Good) =>
  s.stores.some((t) => room(s, t, item) > 0) ||
  (item !== "food" && s.sites.some((b) => b.delivered[item] < plans[b.kind][item]))
export const pickupAmount = (s: State, b: Site) =>
  Math.min(
    capacity,
    b.output -
      s.people.reduce(
        (n, p) => (p.job?.action === "pickup" && p.job.target === b.id ? n + p.job.amount : n),
        0,
      ),
  )
export function millState(s: State, b: Site) {
  if (!workers(s, b.id).length) return "staff"

  if (
    s.people.some(
      (p) => p.workplace === b.id && (p.raw || (p.job?.action === "collect" && p.job.item === "wood")),
    )
  )
    return "working"
  if (demand(s, "wood") <= 0) return "enough"
  if (
    !s.zones.some((z) => !z.plant && z.mill === b.id) &&
    !s.orders.some((o) => o.item === "wood" && !o.auto)
  )
    return "zone"
  if (
    !outlet(s, "wood") ||
    (space(s, "wood") < harvest.wood.amount &&
      !s.sites.some((b) => !b.finished && b.delivered.wood < plans[b.kind].wood))
  )
    return "space"
  return "waiting"
}
export function supplyAreas(s: State, item: Good) {
  return item === "wood"
    ? s.zones.filter((z) => !z.plant && z.mill)
    : [{ x: -14, y: -14, end: { x: 14, y: 14 }, id: 0, mill: 0 }]
}

export const eligible = (s: State, worker: Person, mill: number) =>
  !worker.workplace ||
  !mill ||
  worker.workplace === mill ||
  s.sites.some((b) => b.kind === "field" && b.id === worker.workplace)
