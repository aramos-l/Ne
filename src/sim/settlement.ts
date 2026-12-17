import {
  beds,
  capacity,
  centers,
  dailyFood,
  day,
  empty,
  goods,
  growth,
  growthDays,
  harvest,
  names,
  plans,
  priority,
  roadSpeed,
  roadTime,
  sawTime,
  step,
  teardownTime,
  trades,
  yieldPerField,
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
import { regrow } from "./land"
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
import { inside, open, reachable, route, steps } from "./navigation"
import {
  assign,
  cutTime,
  demand,
  mills,
  outlet,
  pickupAmount,
  professionalSpeed,
  quantity,
  rectangle,
  space,
  specialist,
  workers,
} from "./production"
import { hash, seedOf, World } from "./world"

export { reserve }

function newPerson(id: number, seed: string, p: Pos): Person {
  const look = (Math.abs(seedOf(seed)) + id * 5) % names.length
  return {
    ...p,
    id,
    name: names[look],
    look,
    age: 21 + look,
    trait: trades[look % 3],
    priorities: { ...priority },
    job: null,
    bag: empty(),
    hunger: 10,
    energy: 95,
    home: 0,
    raw: 0,
    workplace: 0,
    secondary: true,
    indoors: false,
    rest: 0,
    idle: 0,
  }
}
export function fresh(seed: string): State {
  const founder = newPerson(1, seed, { x: 0, y: 0 })
  return {
    version: 3,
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
    events: [{ clock: 0, key: "found", detail: founder.name }],
  }
}
export function hour(clock: number) {
  return (8 + (clock * 24) / day) % 24
}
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
    if (this.s.events.length > 40) this.s.events.pop()
  }
  zone(a: Pos, end: Pos, mill = 0, id = 0) {
    if (
      Math.abs(end.x - a.x) > 63 ||
      Math.abs(end.y - a.y) > 63 ||
      (mill && !mills(this.s).some((b) => b.id === mill))
    )
      return
    if (id) this.removeZone(id)
    const z = { id: id || this.s.next++, x: a.x, y: a.y, end: { x: end.x, y: end.y }, mill }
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
    if (existing?.auto) {
      existing.auto = false
      existing.zone = 0
      return true
    }
    if (!item || existing || this.s.orders.length >= 5000) return false
    this.s.orders.push({ id: this.s.next++, x: p.x, y: p.y, item, progress: 0, auto: false, zone: 0 })
    return true
  }
  cancel(id: number) {
    const s = this.s,
      b = s.sites.find((t) => t.id === id)
    if (b?.finished) return
    this.blocked.clear()
    s.orders = s.orders.filter((o) => o.id !== id)
    if (b) {
      s.sites = s.sites.filter((t) => t.id !== id)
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
    const b = { ...p, kind } as Site
    const { w, h } = plans[kind]
    const s = this.s
    if (s.people.some((a) => inside(round(a), b) || a.job?.route.some((t) => inside(t, b)))) return "path"
    if (s.stores.some((t) => inside(t, b))) return "occupied"
    for (let x = p.x; x < p.x + w; x++)
      for (let y = p.y; y < p.y + h; y++) {
        if (s.roads[key({ x, y })] || !open(this.world, { x, y })) return "occupied"
      }
    // All walkable neighbors must remain connected after blocking the footprint.
    const rim: Pos[] = []
    for (let i = 0; i < w; i++) rim.push({ x: p.x + i, y: p.y - 1 }, { x: p.x + i, y: p.y + h })
    for (let i = 0; i < h; i++) rim.push({ x: p.x - 1, y: p.y + i }, { x: p.x + w, y: p.y + i })
    const free = rim.filter((t) => open(this.world, t) && route(this.world, s.people[0], t, 1, 1, true, 500))
    s.sites.push(b)
    const reachable =
      free.length &&
      free.every((t) => route(this.world, free[0], t, 1, 1, true, 500)) &&
      s.people.every((a) => route(this.world, a, b, w, h)) &&
      s.stores.every((t) => s.sites.some((site) => same(site, t)) || route(this.world, s.people[0], t)) &&
      s.sites.every((site) => {
        const size = plans[site.kind]
        return route(this.world, s.people[0], site, size.w, size.h)
      })
    s.sites.pop()
    return reachable ? null : "access"
  }
  place(kind: Kind, p: Pos) {
    if (this.placement(kind, p)) return
    const b: Site = {
      x: p.x,
      y: p.y,
      id: this.s.next++,
      kind,
      work: 0,
      goal: 0,
      produced: 0,
      output: 0,
      delivered: empty(),
      finished: false,
      crop: "prepare",
      growth: 0,
      pantry: 0,
      produce: 0,
      refused: [],
      demolition: null,
    }
    this.blocked.clear()
    this.s.sites.push(b)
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
      if (b.kind === "mill") {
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
    stock.food += b.produce + b.pantry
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
    const path = this.path(p, to, action === "walk")
    if (!path) return false
    p.job = { action, target, route: path, duration, progress: 0, source, item, amount }
    return true
  }
  private transport(p: Person, g: Good) {
    const s = this.s
    const stores = this.storage(p, g)
    if (g !== "food" && p.priorities.transport) {
      const sites = s.sites
        .filter((b) => !b.finished && needs(b, g) > 0 && !s.people.some((a) => a.job?.target === b.id))
        .sort(nearest(p))
      for (const b of sites) {
        const path = this.path(p, b)
        if (!path) continue
        const depot = stores[0]
        const toDepot = depot ? this.path(p, depot) : null
        // Lower-priority builders leave long trips to a dedicated carrier.
        if (toDepot && p.priorities.transport < p.priorities.gather && path.length > toDepot.length + 2)
          continue
        if (toDepot && path.length > toDepot.length + 12 && dist(depot, b) < path.length) continue
        if (this.take(p, "deliver", b, b.id, 1.5, g, Math.min(p.bag[g], needs(b, g)))) return
      }
    }
    for (const t of stores)
      if (this.take(p, "unload", t, t.id, 1.5, g, Math.min(p.bag[g], room(s, t, g)))) return
    // A changed filter or a full warehouse must not strand the carrier.
    const point = round(p)
    if (!s.sites.some((b) => inside(point, b)) && !s.roads[key(point)]) {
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
        if (s.roads[k]) continue
        const [x, y] = k.split(",").map(Number)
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
      !id ||
      s.zones.some(
        (z) => z.id === id && (mill ? z.mill === mill.id : !p.workplace || !z.mill || z.mill === p.workplace),
      )
    const reserved = (id: number) => s.people.some((a) => a.job?.target === id)
    const candidates = s.orders.filter(
      (o) =>
        (!item || o.item === item) &&
        (!o.auto || authorized(o.zone)) &&
        !reserved(o.id) &&
        !this.blocked.has(o.id),
    )
    for (const o of candidates.sort(nearest(p)).slice(0, 4)) {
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
    const deficit = demand(s, item)
    if (deficit <= 0) return false
    const building = item !== "food" && s.sites.some((b) => !b.finished && needs(b, item) > 0)
    if (!building && space(s, item) < harvest[item].amount) return false
    const nearby: (Pos & { zone: number })[] = []
    const zones =
      item === "wood"
        ? s.zones.filter((z) => authorized(z.id))
        : [{ x: -14, y: -14, end: { x: 14, y: 14 }, id: 0 }]
    const taken = new Set(s.orders.map(key))
    for (const z of zones) {
      if (!mill && "mill" in z && z.mill) {
        const team = workers(s, Number(z.mill)).filter(
          (a) => a !== p && a.priorities.gather && !a.rest && (!a.job || a.job.action === "walk"),
        )
        if (team.length && deficit <= team.length * harvest.wood.amount) continue
      }
      for (const t of rectangle(z, z.end)) {
        if (!taken.has(key(t)) && this.world.item(t) === item) {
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
        s.orders.push({ ...t, id: s.next++, item, progress: 0, auto: true })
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
    return false
  }
  private work(p: Person, trade: Trade) {
    const s = this.s
    if (trade === "gather") return this.collect(p) || goods.some((g) => this.collect(p, g))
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
    for (const b of s.sites) {
      if (b.demolition !== null) continue
      if (s.people.some((a) => a.job?.target === b.id)) continue
      if (trade === "farm" && b.finished && b.kind === "field" && b.crop !== "grow") {
        if ((b.produce || b.crop === "ripe") && space(s, "food") < capacity) continue
        if (b.produce) {
          if (this.take(p, "carryCrop", b, b.id, 1.5, "food", Math.min(capacity, b.produce))) return true
          continue
        }
        if (this.take(p, b.crop === "ripe" ? "reap" : b.crop, b, b.id, 9, "food")) return true
      }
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
    return p.energy <= 15 + trip * 0.23 || (hour(this.s.clock) >= 22 && p.energy < 65)
  }
  private plan(p: Person) {
    const s = this.s,
      home = s.sites.find((b) => b.id === p.home)
    if (this.needsSleep(p, home)) {
      if (home && this.take(p, "return", home, home.id, 1)) return
      p.rest = 26
      return
    }
    const mill = specialist(s, p)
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
    if (cargo) return this.transport(p, cargo)
    if (p.hunger >= 50 && this.meal(p, home)) return
    if (home && this.refill(p, home)) return
    if (mill && p.priorities.gather && this.collect(p, "wood", mill)) return
    if (!mill || p.secondary) {
      if (p.priorities.gather && p.hunger >= 42 && reserve(s).food === 0 && this.collect(p, "food")) return
      const ranked: Trade[] = ["build", "farm", "transport", "gather"]
      ranked.sort((a, b) => p.priorities[b] - p.priorities[a])
      for (const trade of ranked) if (p.priorities[trade] && this.work(p, trade)) return
    }
    const r = hash(p.id, Math.floor(s.clock), this.world.seed)
    const fire = s.sites.find((b) => b.kind === "fire" && b.finished && b.demolition === null)
    if (
      fire &&
      (hour(s.clock) > 18 || hour(s.clock) < 6) &&
      r < 0.6 &&
      this.take(p, "visit", fire, fire.id, 9)
    )
      return
    const dest = {
      x: (home?.x ?? 0) + Math.floor(r * 7) - 3,
      y: (home?.y ?? 0) + Math.floor(((r * 59) % 1) * 5) - 2,
    }
    if (!open(this.world, dest) || !this.take(p, "walk", dest, 0, 2)) p.idle = 3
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
        s.cleared[key(o)] = g
        if (g !== "stone")
          s.regrowth[key(o)] = s.clock + day * growthDays[g] * (1 + hash(o.x, o.y, this.world.seed) * 0.45)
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
          p.rest = 26
        }
        break
      case "dismantle":
        if (b && b.demolition !== null) this.dismantle(b)
        break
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
          if (b.kind === "hut") assignHomes(s)
          this.log("built", b.kind)
        }
        break
      case "prepare":
        if (b) b.crop = "sow"
        break
      case "sow":
        if (b) {
          b.crop = "grow"
          b.growth = 0
        }
        break
      case "carryCrop":
      case "reap":
        if (b) {
          if (j.action === "reap") {
            b.crop = "sow"
            b.produce = yieldPerField
            s.harvested += yieldPerField
          }
          const n = Math.min(capacity, b.produce)
          p.bag.food += n
          b.produce -= n
        }
        break
      case "eat":
        if (b && b.pantry > 0) b.pantry--
        else if (t && t.stock.food > 0) t.stock.food--
        else break
        s.eaten++
        p.hunger = Math.max(0, p.hunger - 50)
        break
      case "walk":
        p.idle = 2
        break
      case "arrive":
        this.log("arrived", p.name)
        break
    }
    // A meal can also take the final unit from a recovery pile.
    if (t && t.id !== 2 && goods.every((item) => !t.stock[item]) && !warehouse(s, t)) {
      s.stores = s.stores.filter((store) => store !== t)
    }
  }
  private advance(p: Person) {
    p.hunger = Math.min(100, p.hunger + (step * dailyFood * 50) / day)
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
    p.energy = Math.max(0, p.energy - step * 0.23)
    if (!["return", "arrive"].includes(j.action) && Math.round(this.s.clock / step) % 10 === 0) {
      const home = this.s.sites.find((b) => b.id === p.home)
      if (
        this.needsSleep(p, home) &&
        (j.route.length > 4 ||
          (["collect", "build", "dismantle", "visit"].includes(j.action) && j.duration - j.progress > 4))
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
    const trade =
      j.action === "collect" || j.action === "saw"
        ? "gather"
        : ["sow", "reap", "prepare"].includes(j.action)
          ? "farm"
          : "build"
    const amount = step * (p.hunger >= 85 ? 0.72 : 1) * (p.trait === trade ? 1.12 : 1)
    const boost = professionalSpeed(this.s, p, j)
    j.progress += amount * boost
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
      (b) =>
        b.kind === "hut" &&
        b.finished &&
        b.demolition === null &&
        s.people.filter((p) => p.home === b.id).length < beds,
    )
    if (!house) return
    for (let r = 12; r >= 4; r--)
      for (const dir of steps) {
        const point = { x: house.x + dir.x * r, y: house.y + dir.y * r }
        if (!open(this.world, point)) continue
        const p = newPerson(s.next, s.seed, point)
        if (this.take(p, "arrive", house, 0, 1)) {
          for (let k = 0; k < names.length; k++) {
            if (!s.people.some((a) => a.name === names[p.look])) break
            p.look = (p.look + 1) % names.length
          }
          p.name = names[p.look]
          if (s.people.some((a) => a.name === p.name)) p.name += ` ${p.id}`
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
    for (const b of s.sites)
      if (b.crop === "grow" && b.demolition === null) {
        b.growth += step
        if (b.growth >= growth) b.crop = "ripe"
      }
    if (this.blocked.size && Math.floor(s.clock / 30) !== Math.floor((s.clock - step) / 30))
      this.blocked.clear()
    for (const p of s.people) this.advance(p)
    if (Math.round(s.clock / step) % 10 === 0) {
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
    if (Math.round(s.clock / step) % 100 === 0) regrow(this.world)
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
