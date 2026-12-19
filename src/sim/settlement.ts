import { cultivate, finishField, grow, plotAt, survey, tiles } from "./agriculture"
import {
  berryDays,
  capacity,
  centers,
  generations as cfg,
  counters,
  dailyFood,
  day,
  defaultHours,
  empty,
  forest,
  goods,
  harvest,
  plans,
  roadSpeed,
  roadTime,
  sawTime,
  step,
  teardownTime,
} from "./content"
import {
  arrivalTime,
  assignHomes,
  freeStock,
  migration,
  pantrySize,
  reserve,
  room,
  salvage,
  warehouse,
} from "./economy"
import { advanceSociety } from "./generations"
import { adult, portions, record, stage } from "./history"
import { occupancy } from "./households"
import { regrow } from "./land"
import { converse, freeTime, socialPath } from "./leisure"
import { hour, phase, practice, relaxing, skill, wakeDelay, workOrder } from "./life"
import {
  dist,
  type Good,
  type Job,
  type Kind,
  key,
  type Person,
  type Pos,
  round,
  type Site,
  type State,
  type Trade,
} from "./model"
import { adjacent, inside, open, perimeter, reachable, route, steps } from "./navigation"
import {
  assign,
  cutTime,
  demand,
  eligible,
  mills,
  outlet,
  pickupAmount,
  professionalSpeed,
  quantity,
  rectangle,
  space,
  specialist,
  supplyAreas,
  target,
  workers,
} from "./production"
import { createResident, newPerson } from "./resident"
import { hash, World } from "./world"

export { reserve }

export function fresh(seed: string): State {
  const founder = newPerson(1, seed, { x: 0, y: 0 })
  return {
    version: 6,
    families: [],
    departed: [],
    hours: defaultHours(),
    plots: [],
    counters: counters(),
    plants: {},
    generator: 3,
    goals: empty(),
    gathered: empty(),
    zones: [],
    roads: {},
    regrowth: {},
    harvested: 0,
    eaten: 0,
    seed,
    clock: 0,
    next: 3,
    speed: 1,
    people: [founder],
    stores: [{ x: -1, y: 1, id: 2, stock: empty() }],
    orders: [],
    sites: [],
    cleared: {},
    welcome: 0,
    events: [{ clock: 0, key: "found", detail: founder.name, actors: [founder.id] }],
  }
}
export { hour }
export function needs(b: Site, g: "wood" | "stone") {
  return plans[b.kind][g] - b.delivered[g]
}
const nearest = (p: Pos) => (a: Pos, b: Pos) => dist(p, a) - dist(p, b)
const same = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y

export class Game {
  world: World
  readonly blocked = new Set<number>()
  constructor(public s: State) {
    this.world = new World(s)
    assignHomes(s)
  }
  private log(key: State["events"][number]["key"], detail: string) {
    this.s.events.unshift({ clock: this.s.clock, key, detail })
  }
  paintHour(n: number, period: State["hours"][number]) {
    if (this.s.hours[n] !== period) this.setHours(this.s.hours.map((k, i) => (i === n ? period : k)))
  }
  setHours(hours: State["hours"]) {
    const s = this.s
    s.hours = hours
    for (const p of s.people)
      if (p.rest > 0) {
        const delay = wakeDelay(p, s.clock, hours)
        p.rest =
          phase(p, s.clock, hours) === "sleep"
            ? delay
            : Math.min(p.rest, Math.max(step, (85 - p.energy) / 3.5))
      }
  }
  rename(id: number, value: string) {
    const b = this.s.sites.find((t) => t.id === id)
    if (b) b.name = value.trim().slice(0, 36)
  }
  plot(a: Pos, end: Pos, farm: number, id = 0) {
    const s = this.s,
      b = s.sites.find((t) => t.id === farm && t.kind === "field" && t.finished && t.demolition === null)
    if (!b) return
    const existing = s.plots.filter((t) => t.farm === farm)
    if (existing.length ? !existing.some((t) => t.id === id) : id) return
    const area = survey(this.world, a, end, farm)
    if (
      !area ||
      !route(this.world, b, area, 1, 1, true) ||
      s.plots.length - existing.length + area.w * area.h > 5000
    )
      return
    const cells = [...tiles(area)]
    const keep = new Set(cells.map(key))
    for (const t of existing) if (!keep.has(key(t))) this.removeCell(t.id)
    for (const t of cells)
      if (!existing.some((q) => same(q, t)))
        s.plots.push({
          ...t,
          farm,
          id: s.next++,
          w: 1,
          h: 1,
          fertility: this.world.fertility(t),
          crop: "prepare",
          fieldWork: 0,
          growth: 0,
          produce: 0,
          cared: false,
          legacy: false,
        })
    return s.plots.find((t) => t.farm === farm)
  }
  removePlot(id: number) {
    const farm = this.s.plots.find((t) => t.id === id)?.farm
    for (const t of this.s.plots) if (t.farm === farm) this.removeCell(t.id)
  }
  private removeCell(id: number) {
    const s = this.s,
      t = s.plots.find((a) => a.id === id)
    if (!t) return
    for (const p of s.people) if (p.job?.target === id) p.job = null
    if (t.produce) s.stores.push({ id: s.next++, x: t.x, y: t.y, stock: { ...empty(), food: t.produce } })
    s.plots = s.plots.filter((a) => a !== t)
  }
  zone(a: Pos, end: Pos, mill: number, id = 0, plant = false) {
    const b = this.s.sites.find(
      (t) =>
        t.id === mill && t.finished && t.demolition === null && (t.kind === "mill" || t.kind === "quarry"),
    )
    if (plant || !b || Math.max(Math.abs(end.x - a.x), Math.abs(end.y - a.y)) >= forest.maxCut) return
    if (id && !this.s.zones.some((t) => t.id === id && t.mill === mill)) return
    if (b.kind === "quarry" && this.s.zones.some((z) => z.mill === mill && z.id !== id)) return
    if (id) this.removeZone(id)
    const z = { id: id || this.s.next++, x: a.x, y: a.y, end: { x: end.x, y: end.y }, mill, plant: false }
    this.s.zones.push(z)
    return z
  }
  removeZone(id: number) {
    this.s.zones = this.s.zones.filter((z) => z.id !== id)
    for (const o of this.s.orders) if (o.zone === id) this.cancel(o.id)
  }
  goal(g: Good, n: number, mill = 0) {
    const b = mills(this.s).find((t) => t.id === mill)
    const value = Math.max(0, Math.min(9999, Math.floor(n) || 0))
    if (b) b.goal = value
    else this.s.goals[g] = value
    this.releaseExcess(g)
  }
  private releaseExcess(g: Good) {
    // A cancelled plan or a smaller goal withdraws only superfluous
    // automatic requests. Logs already cut remain in the carrier's bag.
    for (const o of [...this.s.orders].reverse())
      if (o.auto && o.item === g && demand(this.s, g, o.id) <= 0) this.cancel(o.id)
  }
  designate(p: Pos) {
    const item = this.world.item(p)
    const existing = this.s.orders.find((o) => same(o, p))
    if (existing?.auto || existing?.clear) {
      existing.clear = 0
      existing.auto = false
      existing.zone = 0
      return true
    }
    if (!item || existing || this.s.orders.length >= 5000) return false
    this.s.orders.push({
      id: this.s.next++,
      x: p.x,
      y: p.y,
      item,
      progress: 0,
      clear: 0,
      auto: false,
      zone: 0,
    })
    return true
  }
  cancel(id: number) {
    const s = this.s,
      b = s.sites.find((t) => t.id === id)
    if (b?.finished) return
    const order = s.orders.find((o) => o.id === id)
    if (order) {
      const site = s.sites.find((t) => !t.finished && inside(order, t))
      if (site) {
        order.clear = site.id
        order.auto = false
        order.zone = 0
        return
      }
    }
    const seed = Object.values(s.plants).find((t) => t.id === id && t.planted === null)
    if (seed) delete s.plants[key(seed)]
    this.blocked.clear()
    s.orders = s.orders.filter((o) => o.id !== id)
    if (b) {
      s.sites = s.sites.filter((t) => t.id !== id)
      for (const o of s.orders) if (o.clear === id) this.cancel(o.id)
      for (const t of s.plots) if (t.farm === id) this.removePlot(t.id)
      if (b.delivered.wood + b.delivered.stone) {
        s.stores.push({ x: b.x, y: b.y, id: s.next++, stock: { ...b.delivered } })
      }
      this.releaseExcess("wood")
      this.releaseExcess("stone")
    }
    for (const p of s.people)
      if (p.job?.target === id) {
        p.job = null
        p.idle = 0
      }
  }
  placement(kind: Kind, p: Pos) {
    const b = { ...p, kind, finished: true } as Site
    const { w, h } = plans[kind]
    const s = this.s
    if (s.stores.some((t) => inside(t, b)) || s.orders.length + w * h > 5000) return "occupied"
    for (const t of tiles({ ...p, w, h })) {
      const k = key(t)
      if (
        s.roads[k] ||
        plotAt(s, t) ||
        s.sites.some((a) => inside(t, a)) ||
        this.world.cell(t.x, t.y).water ||
        (s.plants[k] && !this.world.item(t))
      )
        return "occupied"
    }
    return this.canClose(b) ? null : "access"
  }
  private canClose(b: Site) {
    const s = this.s,
      p = b,
      { w, h } = plans[b.kind]
    // All walkable neighbors must remain connected after blocking the footprint.
    const rim = perimeter(p, w, h)
    const free = rim.filter(
      (t) => open(this.world, t) && route(this.world, s.people[0] ?? { x: 0, y: 0 }, t, 1, 1, true, 500),
    )
    const preview = !s.sites.includes(b)
    if (preview) s.sites.push(b)
    const finished = b.finished
    b.finished = true
    const reachable =
      free.length &&
      Object.values(s.plants).every(
        (t) =>
          t.planted !== null ||
          !adjacent(t, p, w, h) ||
          steps.some((d) => open(this.world, { x: t.x + d.x, y: t.y + d.y })),
      ) &&
      free.every((t) => route(this.world, free[0], t, 1, 1, true, 500)) &&
      s.people.every((a) => inside(round(a), b) || route(this.world, a, b, w, h)) &&
      s.stores.every(
        (t) => s.sites.some((site) => same(site, t)) || route(this.world, s.people[0] ?? free[0], t),
      ) &&
      s.sites.every((site) => {
        const size = plans[site.kind]
        return route(this.world, s.people[0] ?? free[0], site, size.w, size.h)
      })
    b.finished = finished
    if (preview) s.sites.pop()
    return !!reachable
  }
  private closeSite(b: Site) {
    if (b.work) return true
    const s = this.s
    for (const a of s.people)
      if (inside(round(a), b)) {
        if (!a.rest && (!a.job || (relaxing(a.job) && a.job.action !== "chat"))) {
          a.idle = 0
          this.take(a, "walk", b, 0, 0)
        }
        return false
      }
    if (!this.canClose(b)) {
      this.blocked.add(b.id)
      return false
    }
    this.blocked.delete(b.id)
    b.work = Number.EPSILON
    for (const a of s.people) {
      const j = a.job
      if (!j?.route.some((t) => inside(t, b))) continue
      const end = j.route.at(-1)
      const path = end && open(this.world, end) && route(this.world, a, end, 1, 1, true)
      if (path) j.route = path
      else {
        if (j.action === "chat") {
          const partner = s.people.find((q) => q.id === j.target)
          if (partner) partner.job = null
        }
        a.job = null
      }
    }
    return true
  }
  place(kind: Kind, p: Pos) {
    if (this.placement(kind, p)) return
    const b: Site = {
      x: p.x,
      y: p.y,
      id: this.s.next++,
      kind,
      serial: ++this.s.counters[kind],
      name: "",
      work: 0,
      goal: 0,
      produced: 0,
      output: 0,
      delivered: empty(),
      finished: false,
      pantry: 0,
      refused: [],
      demolition: null,
    }
    this.blocked.clear()
    this.s.sites.push(b)
    for (const t of tiles({ ...p, ...plans[kind] })) {
      if (!this.world.item(t)) continue
      const existing = this.s.orders.find((o) => same(o, t))
      if (!existing || existing.auto) {
        this.designate(t)
        const o = this.s.orders.find((a) => same(a, t))
        if (o) o.clear = b.id
      }
    }
    return b
  }
  filter(id: number, item: Good) {
    const b = this.s.sites.find((b) => b.id === id && b.kind === "store")
    if (!b) return
    if (b.refused.includes(item)) {
      b.refused = b.refused.filter((g) => g !== item)
      return
    }
    b.refused.push(item)
    const t = this.s.stores.find((t) => same(t, b))
    for (const p of this.s.people)
      if (p.job?.action === "unload" && p.job.target === t?.id && p.job.item === item) p.job = null
  }
  demolish(id: number) {
    const s = this.s,
      b = s.sites.find((t) => t.id === id && t.finished)
    if (!b) return
    if (b.demolition !== null) {
      b.demolition = null
      for (const p of s.people) if (p.job?.action === "dismantle" && p.job.target === id) p.job = null
    } else {
      b.demolition = 0
      if (b.kind === "mill" || b.kind === "field" || b.kind === "quarry") {
        for (const a of workers(s, id)) assign(s, a.id, 0)
        for (const z of s.zones) if (z.mill === id) this.removeZone(z.id)
      }
      const t = s.stores.find((t) => same(b, t))
      for (const p of s.people) {
        if (p.home === id) {
          p.rest = 0
          p.indoors = false
        }
        if (p.job && (p.job.target === id || p.job.source === t?.id || p.job.target === t?.id)) p.job = null
      }
    }
    assignHomes(s)
  }
  private dismantle(b: Site) {
    const s = this.s,
      stock = salvage(b)
    stock.wood += b.output
    stock.food += b.pantry
    for (const t of s.plots)
      if (t.farm === b.id) {
        stock.food += t.produce
        t.produce = 0
        this.removeCell(t.id)
      }
    const store = s.stores.find((t) => same(t, b))
    if (store) for (const g of goods) store.stock[g] += stock[g]
    else s.stores.push({ x: b.x, y: b.y, id: s.next++, stock })
    s.sites = s.sites.filter((t) => t !== b)
    this.blocked.clear()
    this.log("demolished", b.kind)
  }
  private storage(p: Pos, item: Good) {
    const s = this.s
    return s.stores
      .filter((t) => room(s, t, item) > 0)
      .sort((a, b) => (a.id === 2 ? 1 : b.id === 2 ? -1 : nearest(p)(a, b)))
  }
  private path(p: Pos, to: Pos, exact = false) {
    const b = this.s.sites.find((b) => same(b, to))
    const size = b ? plans[b.kind] : { w: 1, h: 1 }
    return route(this.world, p, to, size.w, size.h, exact)
  }
  private take(
    p: Person,
    action: Job["action"],
    to: Pos,
    target: number,
    duration: number,
    item: Good = "wood",
    amount = 0,
    source = 0,
  ) {
    const path =
      action === "visit" || action === "homeTime"
        ? socialPath(this.world, p, to, action === "visit" ? plans.fire : plans.hut)
        : action === "collect"
          ? route(this.world, p, to)
          : action === "walk" && "kind" in to
            ? this.path(p, to)
            : this.path(p, to, action === "walk" || action === "play" || action === "shore")
    if (!path) return false
    p.job = { action, target, route: path, duration, progress: 0, source, item, amount }
    return true
  }
  private transport(p: Person, g: Good) {
    const s = this.s
    const stores = this.storage(p, g)
    if (g !== "food") {
      const sites = s.sites
        .filter(
          (b) =>
            !b.finished &&
            !s.orders.some((o) => inside(o, b)) &&
            needs(b, g) > 0 &&
            !s.people.some((a) => a.job?.target === b.id),
        )
        .sort(nearest(p))
      for (const b of sites) {
        const path = this.path(p, b)
        if (!path) continue
        const depot = stores[0]
        const toDepot = depot ? this.path(p, depot) : null
        if (toDepot && path.length > toDepot.length + 12 && dist(depot, b) < path.length) continue
        if (this.take(p, "deliver", b, b.id, 1.5, g, Math.min(p.bag[g], needs(b, g)))) return
      }
    }
    for (const t of stores)
      if (this.take(p, "unload", t, t.id, 1.5, g, Math.min(p.bag[g], room(s, t, g)))) return
    // A changed filter or a full warehouse must not strand the carrier.
    const point = round(p)
    if (!s.sites.some((b) => inside(point, b)) && !s.roads[key(point)] && !plotAt(s, point)) {
      const pile = s.stores.find((t) => same(t, point))
      if (!pile) {
        s.stores.push({ ...point, id: s.next++, stock: { ...p.bag } })
        p.bag = empty()
      } else if (!warehouse(s, pile)) {
        pile.stock[g] += p.bag[g]
        p.bag[g] = 0
      }
    } else {
      for (const k of reachable(this.world, point)) {
        const [x, y] = k.split(",").map(Number)
        if (s.roads[k] || plotAt(s, { x, y }) || s.sites.some((b) => inside({ x, y }, b))) continue
        if (this.take(p, "walk", { x, y }, 0, 0)) return
      }
    }
    p.idle = 2
  }
  private available(t: State["stores"][number], item: Good) {
    const b = warehouse(this.s, t)
    return b && b.demolition !== null ? 0 : freeStock(this.s, t, item)
  }
  private clearPiles(p: Person) {
    const s = this.s
    for (const b of mills(s)) {
      const n = pickupAmount(s, b)
      if (n > 0 && outlet(s, "wood") && this.take(p, "pickup", b, b.id, 1, "wood", n)) return true
    }
    for (const t of [...s.stores].sort(nearest(p))) {
      if (warehouse(this.s, t)) continue
      if (
        t.logs &&
        !s.people.some((a) => a.job?.target === t.id) &&
        this.take(p, "logs", t, t.id, 1, "wood", t.logs)
      )
        return true
      for (const g of goods) {
        if (!t.stock[g]) continue
        const space = this.storage(t, g).find((a) => a !== t)
        if (!space) continue
        const amount = Math.min(capacity, room(s, space, g), this.available(t, g))
        if (amount > 0 && this.take(p, "recover", t, t.id, 1.5, g, amount, t.id)) return true
      }
    }
    return false
  }
  private collect(p: Person, item?: Good, mill?: Site) {
    const s = this.s
    const authorized = (id: number) =>
      (!id && !mill) ||
      s.zones.some((z) => z.id === id && (mill ? z.mill === mill.id : eligible(s, p, z.mill)))
    const reserved = (id: number) => s.people.some((a) => a.job?.target === id)
    const candidates = s.orders.filter(
      (o) =>
        (!item || o.item === item) &&
        (!o.auto || authorized(o.zone)) &&
        !reserved(o.id) &&
        !this.blocked.has(o.id),
    )
    for (const o of candidates
      .sort((a, b) => Number(!!b.clear) - Number(!!a.clear) || nearest(p)(a, b))
      .slice(0, 4)) {
      if (o.auto && demand(s, o.item, o.id) <= 0) {
        this.cancel(o.id)
        continue
      }
      if (o.auto && !outlet(s, o.item)) {
        this.cancel(o.id)
        continue
      }
      if (this.take(p, "collect", o, o.id, cutTime(o.item), o.item)) {
        if (p.job) p.job.progress = Math.min(o.progress, p.job.duration)
        return true
      }
      this.blocked.add(o.id)
    }
    if (!item || s.orders.length >= 5000 || !outlet(s, item)) return false
    if (item === "food" && this.blocked.has(-1)) return false
    const deficit = demand(s, item)
    if (deficit <= 0) return false
    const building = item !== "food" && s.sites.some((b) => !b.finished && needs(b, item) > 0)
    if (!building && space(s, item) < harvest[item].amount) return false
    const nearby: (Pos & { zone: number })[] = []
    const zones = supplyAreas(s, item).filter((z) => authorized(z.id))
    const taken = new Set(s.orders.map(key))
    for (const z of zones) {
      if (!mill && "mill" in z && z.mill) {
        const team = workers(s, Number(z.mill)).filter(
          (a) => a !== p && !a.rest && (!a.job || a.job.action === "walk"),
        )
        if (team.length && deficit <= team.length * harvest[item].amount) continue
      }
      for (const t of rectangle(z, z.end)) {
        if (!taken.has(key(t)) && this.world.item(t) === item && (item !== "wood" || this.world.mature(t))) {
          nearby.push({ ...t, zone: z.id })
          taken.add(key(t))
        }
      }
    }
    nearby.sort((a, b) => quantity(s, b, item) - quantity(s, a, item) || nearest(p)(a, b))
    // When the closest stand is on the other bank, one bounded flood is
    // cheaper than repeatedly running A* for each inaccessible tree.
    const options = nearby.slice(0, 1)
    for (let i = 0; i < options.length; i++) {
      const t = options[i]
      if (this.take(p, "collect", t, s.next, cutTime(item), item)) {
        s.orders.push({ ...t, clear: 0, id: s.next++, item, progress: 0, auto: true })
        return true
      }
      if (!i && nearby.length > 1) {
        const access = reachable(this.world, p)
        options.push(
          ...nearby
            .slice(1)
            .filter((t) => steps.some((d) => access.has(key({ x: t.x + d.x, y: t.y + d.y }))))
            .slice(0, 3),
        )
      }
    }
    if (item === "food") this.blocked.add(-1)
    return false
  }
  private work(p: Person, trade: Trade) {
    const s = this.s
    if (trade === "farm") return cultivate(this.world, p, space(s, "food"))
    if (trade === "gather") {
      // Satisfy outstanding site costs before cutting extra stock.
      const supplies = (g: Good) => g !== "food" && demand(s, g) > target(s, g)
      return (
        goods.some((g) => supplies(g) && this.collect(p, g)) ||
        this.collect(p) ||
        goods.some((g) => !supplies(g) && this.collect(p, g))
      )
    }
    if (trade === "build") {
      for (const b of s.sites)
        if (
          b.demolition !== null &&
          !s.people.some((a) => a.job?.target === b.id) &&
          this.take(p, "dismantle", b, b.id, teardownTime - b.demolition)
        )
          return true
      for (const t of Object.values(s.roads))
        if (
          (!t.done || t.remove) &&
          !this.blocked.has(t.id) &&
          !s.people.some((a) => a.job?.target === t.id)
        ) {
          if (this.take(p, "road", t, t.id, roadTime - t.work)) return true
          this.blocked.add(t.id)
        }
    }
    for (const b of [...s.sites].sort((a, b) => Number(!!b.work) - Number(!!a.work) || nearest(p)(a, b))) {
      if (b.demolition !== null) continue
      if (this.blocked.has(b.id) || s.people.some((a) => a.job?.target === b.id)) continue
      if (s.orders.some((o) => inside(o, b))) continue
      if ((trade !== "build" && trade !== "transport") || b.finished) continue
      if (!needs(b, "wood") && !needs(b, "stone")) {
        if (trade === "build" && this.take(p, "build", b, b.id, plans[b.kind].time - b.work)) return true
        continue
      }
      if (trade !== "transport") continue
      for (const g of ["wood", "stone"] as const) {
        if (needs(b, g) <= 0) continue
        for (const t of [...s.stores].sort(nearest(b))) {
          const n = Math.min(this.available(t, g), needs(b, g), capacity)
          if (n > 0 && this.take(p, "fetch", t, b.id, 1.8, g, n, t.id)) return true
        }
      }
    }
    return trade === "transport" && this.clearPiles(p)
  }
  private meal(p: Person, home?: Site) {
    const s = this.s
    const stores = s.stores.filter((t) => this.available(t, "food") > 0).sort(nearest(p))
    const reserved = s.people.filter((a) => a.job?.action === "eat" && a.job.target === home?.id).length
    const atHome = () => home && home.pantry > reserved && this.take(p, "eat", home, home.id, 4, "food", 1)
    if (stage(p) === "baby" && home && atHome()) return true
    if (home && (!stores.length || dist(p, home) <= dist(p, stores[0]) + 6) && atHome()) return true
    for (const t of stores) if (this.take(p, "eat", t, t.id, 4, "food", 1, t.id)) return true
    if (atHome()) return true
    // A house may be empty after a cancelled demolition and a move.
    for (const b of s.sites) {
      if (!b.pantry || b.demolition !== null || (p.hunger < 75 && s.people.some((a) => a.home === b.id)))
        continue
      const eating = s.people.filter((a) => a.job?.action === "eat" && a.job.target === b.id).length
      if (b.pantry > eating && this.take(p, "eat", b, b.id, 4, "food", 1)) return true
    }
    return false
  }
  private refill(p: Person, home: Site) {
    const s = this.s,
      missing = pantrySize(s, home) - home.pantry
    if (
      (missing < capacity && home.pantry >= dailyFood) ||
      s.people.some((a) => a.job?.target === home.id && ["supply", "stock"].includes(a.job.action))
    )
      return false
    for (const t of [...s.stores].sort(nearest(p))) {
      const n = Math.min(capacity, missing, this.available(t, "food"))
      if (n > 0 && this.take(p, "supply", t, home.id, 1.5, "food", n, t.id)) return true
    }
    return false
  }
  private needsSleep(p: Person, home?: Site) {
    const speed = p.raw || goods.some((g) => p.bag[g]) ? 1 : 1.5
    const trip = home ? dist(p, home) / speed : 0
    const now = this.s.clock
    return (
      p.energy <= 15 + Math.max(0, p.age - cfg.elder) * 0.6 + trip * 0.21 ||
      phase(p, now, this.s.hours) === "sleep" ||
      phase(p, now + Math.min(trip + 1, day / 8), this.s.hours) === "sleep"
    )
  }
  private plan(p: Person) {
    const s = this.s,
      home = s.sites.find((b) => b.id === p.home)
    if (this.needsSleep(p, home)) {
      if (p.hunger >= 41 && this.meal(p, home)) return
      if (home && this.take(p, "return", home, home.id, 1)) return
      p.rest = wakeDelay(p, s.clock, s.hours)
      return
    }
    const center = specialist(s, p),
      mill = center?.kind === "mill" ? center : undefined
    if (p.raw) {
      if (mill && this.take(p, "saw", mill, mill.id, sawTime)) return
      p.job = {
        action: "saw",
        target: 0,
        source: 0,
        route: [],
        progress: 0,
        duration: sawTime,
        item: "wood",
        amount: 0,
      }
      return
    }
    const cargo = goods.find((g) => p.bag[g] > 0)
    if (
      cargo === "food" &&
      p.bag.food < capacity &&
      center?.kind === "field" &&
      p.hunger < 62 &&
      phase(p, s.clock, s.hours) === "work" &&
      this.work(p, "farm")
    )
      return
    if (cargo) return this.transport(p, cargo)
    const when = phase(p, s.clock, s.hours)
    const mealTime = when === "morning" || when === "lunch" || (when === "evening" && hour(s.clock) >= 19)
    if (p.hunger >= (mealTime ? 39 : 62) && this.meal(p, home)) return
    if (!adult(p)) {
      if (stage(p) === "baby") {
        if (home && this.take(p, "homeTime", home, home.id, 12)) return
        p.idle = 5
        return
      }
      if (
        stage(p) === "teen" &&
        when === "work" &&
        hash(p.id, Math.floor(s.clock / 10), this.world.seed) < 0.58
      ) {
        const mentor = s.people.find(
          (a) => adult(a) && a.job && !a.job.route.length && skill(a.job) && dist(p, a) < 7,
        )
        if (mentor && this.take(p, "observe", round(mentor), mentor.id, 5)) return
      }
      freeTime(this.world, p, (action, to, id, duration) =>
        this.take(p, action === "walk" ? "play" : action, to, id, duration),
      )
      return
    }
    if (home && (when !== "work" || home.pantry < dailyFood) && this.refill(p, home)) return
    if (p.hunger >= 55 && reserve(s).food === 0 && (this.work(p, "farm") || this.collect(p, "food"))) return
    // Allow a short commute before the start of each shift.
    const commute = Math.min(5, 2 + p.traits.duty * 3)
    const starts = when !== "work" && phase(p, s.clock + commute, s.hours) === "work"
    if (when === "work" || starts) {
      const hungry = p.hunger >= 36 && reserve(s).food <= s.people.length
      if (hungry && this.work(p, "farm")) {
        p.lastWork.farm = s.clock
        return
      }
      if (hungry && this.collect(p, "food")) {
        p.lastWork.gather = s.clock
        return
      }
      if (center?.kind === "field" && this.work(p, "farm")) {
        p.lastWork.farm = s.clock
        return
      }
      // A material shortfall takes precedence over discretionary extraction.
      const essential = (["wood", "stone"] as const)
        .filter((g) => demand(s, g) > target(s, g))
        .sort((a, b) => demand(s, b) / harvest[b].amount - demand(s, a) / harvest[a].amount)
      if (
        essential.length &&
        !s.sites.some(
          (b) =>
            !b.finished &&
            ((!needs(b, "wood") && !needs(b, "stone")) ||
              s.stores.some(
                (t) =>
                  (needs(b, "wood") && this.available(t, "wood")) ||
                  (needs(b, "stone") && this.available(t, "stone")),
              )),
        ) &&
        essential.some((g) => this.collect(p, g))
      ) {
        p.lastWork.gather = s.clock
        return
      }
      // With no generalist, rotate back to essential jobs between batches.
      const cover =
        s.people.every((a) => !adult(a) || a.workplace) &&
        p.lastWork.gather > Math.max(p.lastWork.farm, p.lastWork.build, p.lastWork.transport)
      if (
        center?.kind === "quarry" &&
        !cover &&
        !essential.includes("wood") &&
        this.collect(p, "stone", center)
      ) {
        p.lastWork.gather = s.clock
        return
      }
      if (mill && !cover && !essential.includes("stone") && this.collect(p, "wood", mill)) {
        p.lastWork.gather = s.clock
        return
      }
      for (const trade of workOrder(s, p))
        if (this.work(p, trade)) {
          p.lastWork[trade] = s.clock
          return
        }
    }
    freeTime(this.world, p, (action, to, id, duration) => this.take(p, action, to, id, duration))
  }
  private finish(p: Person, j: Job) {
    const s = this.s,
      b = s.sites.find((t) => t.id === j.target)
    const t = s.stores.find((t) => t.id === (j.source || j.target))
    const g = j.item
    p.job = null

    switch (j.action) {
      case "collect": {
        const o = s.orders.find((t) => t.id === j.target)
        if (!o || this.world.item(o) !== g) return
        this.blocked.clear()
        const n = quantity(s, o, g)
        s.gathered[g] += n
        const post = specialist(s, p)
        if (post?.kind === "quarry" && g === "stone") post.produced += n
        if (s.plants[key(o)]) delete s.plants[key(o)]
        else s.cleared[key(o)] = g
        if (g === "food")
          s.regrowth[key(o)] =
            s.clock + day * berryDays * (1 + hash(o.x, o.y, this.world.seed) * forest.berrySpread)
        else delete s.regrowth[key(o)]
        if (g === "wood") p.raw = n
        else p.bag[g] += n
        s.orders = s.orders.filter((t) => t !== o)
        break
      }
      case "saw": {
        const n = p.raw
        p.raw = 0
        if (b && b.kind === "mill" && b.demolition === null) {
          b.produced += n
          if (b.output + n <= centers.mill.limit) {
            b.output += n
            if (outlet(s, "wood")) this.take(p, "pickup", b, b.id, 1, "wood", n)
            break
          }
        }
        p.bag.wood += n
        break
      }
      case "pickup":
        if (b && b.output >= j.amount) {
          b.output -= j.amount
          p.bag.wood += j.amount
        }
        break
      case "road": {
        const r = Object.values(s.roads).find((t) => t.id === j.target)
        if (r?.remove) delete s.roads[key(r)]
        else if (r) {
          r.done = true
          r.work = 0
        }
        break
      }
      case "unload":
        if (t) {
          const n = Math.min(p.bag[g], j.amount, room(s, t, g))
          t.stock[g] += n
          p.bag[g] -= n
        }
        break
      case "stock":
        if (b && b.id === p.home) {
          const n = Math.min(p.bag.food, Math.max(0, pantrySize(s, b) - b.pantry))
          b.pantry += n
          p.bag.food -= n
        }
        break
      case "return":
        if (b && b.id === p.home) {
          p.indoors = true
          p.rest = wakeDelay(p, s.clock, s.hours)
        }
        break
      case "dismantle":
        if (b && b.demolition !== null) this.dismantle(b)
        break
      case "logs":
        if (t?.logs) {
          p.raw = t.logs
          delete t.logs
        }
        break
      case "observe": {
        const mentor = s.people.find((a) => a.id === j.target)
        if (mentor && dist(p, mentor) < 3) {
          const k = mentor.job && skill(mentor.job)
          if (k) p.skills[k] += Math.max(0, mentor.skills[k] - p.skills[k]) * 0.02
        }
        break
      }
      case "recover":
      case "supply":
      case "fetch":
        if ((b || j.action === "recover") && t && t.stock[g] >= j.amount) {
          t.stock[g] -= j.amount
          p.bag[g] += j.amount
          if (b) this.take(p, j.action === "supply" ? "stock" : "deliver", b, b.id, 1.5, g, j.amount)
        }
        break
      case "deliver":
        if (b && g !== "food") {
          const n = Math.min(p.bag[g], needs(b, g))
          b.delivered[g] += n
          p.bag[g] -= n
        }
        break
      case "build":
        if (b && !b.finished) {
          b.finished = true
          b.work = plans[b.kind].time
          if (b.kind === "store") {
            s.stores.push({ id: s.next++, x: b.x, y: b.y, stock: empty() })
            for (const a of s.people)
              if (a.job?.action === "unload" && a.job.target === 2 && !b.refused.includes(a.job.item))
                a.job = null
          }
          if (b.kind === "mill") for (const z of s.zones) if (!z.mill) z.mill = b.id
          if (b.kind === "hut") assignHomes(s)
          this.log("built", b.kind)
        }
        break
      case "prepare":
      case "sow":
      case "tend":
      case "reap":
      case "carryCrop": {
        const plot = s.plots.find((t) => t.id === j.target)
        if (plot) finishField(s, p, plot)
        break
      }
      case "eat":
        if (b && b.pantry > 0) b.pantry--
        else if (t && t.stock.food > 0) t.stock.food--
        else break
        s.eaten++
        p.sated = Math.max(0, 50 - p.hunger)
        p.hunger = Math.max(0, p.hunger - 50)
        break
      case "walk":
        p.idle = 2
        break
      case "arrive":
        record(s, "arrived", p)
        break
    }
    // A meal can also take the final unit from a recovery pile.
    if (t && !t.logs && t.id !== 2 && goods.every((item) => !t.stock[item]) && !warehouse(s, t)) {
      s.stores = s.stores.filter((store) => store !== t)
    }
  }
  private advance(p: Person) {
    const hunger = (step * portions(p) * 50) / day
    p.hunger = Math.min(100, p.hunger + Math.max(0, hunger - p.sated))
    p.sated = Math.max(0, p.sated - hunger)
    p.leisure = Math.max(0, p.leisure - step * 0.11)
    p.strain = Math.max(0, p.strain - step * 0.15)
    if (p.rest > 0) {
      p.energy = Math.min(100, p.energy + step * 3.5)
      p.rest = Math.max(0, p.rest - step)
      if (!p.rest) p.indoors = false
      return
    }
    if (p.idle > 0) {
      p.idle = Math.max(0, p.idle - step)
      return
    }
    if (!p.job) this.plan(p)
    const j = p.job
    if (!j) return
    const atRest = relaxing(j) && !j.route.length
    if (atRest) {
      p.leisure = Math.min(100, p.leisure + step * 0.9)
      p.energy = Math.min(100, p.energy + step * (j.action === "homeTime" ? 0.35 : 0.12))
    } else {
      p.energy = Math.max(0, p.energy - step * (0.32 - 0.12 * p.traits.vigor))
      if (skill(j)) p.strain = Math.min(100, p.strain + step * 0.38)
    }
    if (!["return", "arrive"].includes(j.action) && Math.round(this.s.clock / step) % 10 === 0) {
      const home = this.s.sites.find((b) => b.id === p.home)
      const remain = j.duration - j.progress
      const soon = remain + j.route.length < 3 + 6 * p.traits.duty
      const off =
        phase(p, this.s.clock, this.s.hours) !== "work" && phase(p, this.s.clock + 5, this.s.hours) !== "work"
      const resumable = [
        "collect",
        "build",
        "dismantle",
        "road",
        "plant",
        "reap",
        "tend",
        "prepare",
        "sow",
      ].includes(j.action)
      const subsistence = j.item === "food" && p.hunger >= 55 && reserve(this.s).food === 0
      // A long approach need not be abandoned for a short lunch break.
      const commuting = j.route.length > 0 && phase(p, this.s.clock, this.s.hours) === "lunch"
      const breakTime = off && resumable && !subsistence && !commuting
      const urgent =
        p.hunger > 78 &&
        (resumable || relaxing(j)) &&
        (this.s.stores.some((t) => this.available(t, "food") > 0) ||
          this.s.sites.some(
            (b) =>
              b.demolition === null &&
              b.pantry > this.s.people.filter((a) => a.job?.action === "eat" && a.job.target === b.id).length,
          ))
      if (
        j.action !== "chat" &&
        j.action !== "eat" &&
        !soon &&
        (this.needsSleep(p, home) || breakTime || urgent)
      ) {
        p.job = null
        return
      }
    }
    const d = j.route[0]
    if (d) {
      if (!open(this.world, d)) {
        p.job = null
        return
      }
      const distance = Math.hypot(d.x - p.x, d.y - p.y)
      const fraction = Math.min(
        1,
        (step *
          (this.s.roads[key(d)]?.done ? roadSpeed : 1) *
          (p.raw + p.bag.wood + p.bag.food + p.bag.stone ? 1.05 : 1.55)) /
          distance,
      )
      if (fraction === 1) {
        p.x = d.x
        p.y = d.y
        j.route.shift()
      } else {
        p.x += (d.x - p.x) * fraction
        p.y += (d.y - p.y) * fraction
      }
      return
    }
    if (j.action === "chat") {
      converse(this.world, p, j)
      return
    }
    if (j.action === "build") {
      const site = this.s.sites.find((b) => b.id === j.target)
      if (!site || !this.closeSite(site)) {
        p.job = null
        p.idle = 1
        return
      }
    }
    const boost = professionalSpeed(this.s, p, j)
    const amount = practice(p, j, boost > 1) * boost
    if (["reap", "tend", "prepare", "sow"].includes(j.action)) {
      const b = this.s.plots.find((b) => b.id === j.target)
      if (b) b.fieldWork += amount
    }
    j.progress += amount
    if (j.action === "road") {
      const r = Object.values(this.s.roads).find((t) => t.id === j.target)
      if (r) r.work += amount
    }
    if (j.action === "collect") {
      const o = this.s.orders.find((o) => o.id === j.target)
      if (o) o.progress = j.progress
    }
    if (j.action === "dismantle") {
      const b = this.s.sites.find((b) => b.id === j.target)
      if (b && b.demolition !== null) b.demolition = Math.min(teardownTime, b.demolition + amount)
    }
    if (j.action === "build") {
      const b = this.s.sites.find((b) => b.id === j.target)
      if (b) b.work = Math.min(plans[b.kind].time, b.work + amount)
    }
    if (j.progress >= j.duration) this.finish(p, j)
  }
  private invite() {
    const s = this.s
    if (migration(s) !== "welcome") return
    s.welcome += 1
    if (s.welcome < arrivalTime(s)) return
    const house = s.sites.find(
      (b) => b.kind === "hut" && b.finished && b.demolition === null && occupancy(s, b).free > 0,
    )
    if (!house) return
    for (let r = 12; r >= 4; r--)
      for (const dir of steps) {
        const point = { x: house.x + dir.x * r, y: house.y + dir.y * r }
        if (!open(this.world, point)) continue
        const p = createResident(s, point)
        if (this.take(p, "arrive", house, 0, 1)) {
          s.next++
          s.people.push(p)
          assignHomes(s)
          s.welcome = 0
          return
        }
      }
    s.welcome -= 10
  }
  tick() {
    const s = this.s
    s.clock += step
    grow(s, step)
    if (this.blocked.size && Math.floor(s.clock / 30) !== Math.floor((s.clock - step) / 30))
      this.blocked.clear()
    for (const p of s.people) this.advance(p)
    if (Math.round(s.clock / step) % 10 === 0) {
      advanceSociety(this.world)
      this.invite()
      const depot = s.stores.find((t) => t.id === 2)
      if (
        depot &&
        goods.every((g) => !depot.stock[g]) &&
        s.sites.some(
          (b) => b.finished && b.kind === "store" && b.demolition === null && b.refused.length < 3,
        ) &&
        !s.people.some((p) => p.job?.source === 2 || p.job?.target === 2)
      )
        s.stores = s.stores.filter((t) => t !== depot)
    }
    if (Math.round(s.clock / step) % 100 === 0) {
      regrow(this.world)
      this.blocked.delete(-1)
    }
  }
}
export class Timer {
  private carry = 0
  update(game: Game, seconds: number) {
    this.carry += Math.min(0.25, seconds) * game.s.speed
    while (this.carry >= step - 1e-8) {
      game.tick()
      this.carry -= step
    }
  }
}
