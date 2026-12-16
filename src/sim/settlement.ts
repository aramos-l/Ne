import { capacity, day, empty, goods, growth, harvest, names, plans, priority, step, trades } from "./content"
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
import { inside, open, route, steps } from "./navigation"
import { hash, seedOf, World } from "./world"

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
    rest: 0,
    idle: 0,
  }
}
export function fresh(seed: string): State {
  const founder = newPerson(1, seed, { x: 0, y: 0 })
  return {
    version: 1,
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
export function reserve(s: State) {
  const total = empty()
  for (const store of s.stores) for (const g of goods) total[g] += store.stock[g]
  return total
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
  }
  private log(key: State["events"][number]["key"], detail: string) {
    this.s.events.unshift({ clock: this.s.clock, key, detail })
    if (this.s.events.length > 40) this.s.events.pop()
  }
  designate(p: Pos) {
    const item = this.world.item(p)
    if (!item || this.s.orders.some((o) => same(o, p)) || this.s.orders.length >= 5000) return false
    this.s.orders.push({ id: this.s.next++, x: p.x, y: p.y, item })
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
      this.log("cancel", b.kind)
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
        if (!open(this.world, { x, y })) return "occupied"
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
      delivered: empty(),
      finished: false,
      crop: "prepare",
      growth: 0,
    }
    this.blocked.clear()
    this.s.sites.push(b)
    return b
  }
  private storage(p: Pos) {
    const s = this.s
    // A warehouse becomes the preferred destination. Recovered piles are sources only.
    return s.stores
      .filter((t) => t === s.stores[0] || s.sites.some((b) => same(b, t)))
      .sort((a, b) => (a === s.stores[0] ? 1 : b === s.stores[0] ? -1 : nearest(p)(a, b)))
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
    const site = this.s.sites.find((b) => same(b, to))
    const size = site ? plans[site.kind] : { w: 1, h: 1 }
    const path = route(this.world, p, to, size.w, size.h, action === "walk" || action === "arrive")
    if (!path) return false
    p.job = { action, target, route: path, duration, progress: 0, source, item, amount }
    return true
  }
  private freeStock(source: number, item: Good) {
    const store = this.s.stores.find((t) => t.id === source)
    let n = store?.stock[item] ?? 0
    for (const { job } of this.s.people)
      if (job?.source === source && job.item === item && (job.action === "fetch" || job.action === "eat"))
        n -= job.amount
    return n
  }
  private collect(p: Person, item?: Good) {
    const s = this.s
    const reserved = (id: number) => s.people.some((a) => a.job?.target === id)
    for (const o of s.orders
      .filter((o) => (!item || o.item === item) && !reserved(o.id) && !this.blocked.has(o.id))
      .sort(nearest(p))
      .slice(0, 4)) {
      if (this.take(p, "collect", o, o.id, harvest[o.item].time, o.item)) return true
      this.blocked.add(o.id)
    }
    if (!item) return false
    // Local subsistence and blueprint requirements can initiate nearby harvesting.
    const nearby: Pos[] = []
    const home = s.stores[0]
    for (let x = home.x - 10; x <= home.x + 10; x++)
      for (let y = home.y - 10; y <= home.y + 10; y++) {
        if (this.world.item({ x, y }) === item && !s.orders.some((o) => o.x === x && o.y === y))
          nearby.push({ x, y })
      }
    for (const t of nearby.sort(nearest(p)).slice(0, 15)) {
      if (route(this.world, p, t) && this.designate(t))
        return this.take(p, "collect", t, s.next - 1, harvest[item].time, item)
    }
    return false
  }
  private work(p: Person, trade: Trade) {
    const s = this.s
    if (trade === "gather") return this.collect(p)
    for (const b of s.sites) {
      if (s.people.some((a) => a.job?.target === b.id)) continue
      if (trade === "farm" && b.finished && b.kind === "field" && b.crop !== "grow") {
        if (this.take(p, b.crop === "ripe" ? "reap" : b.crop, b, b.id, 9, "food")) return true
      }
      if (trade !== "build" || b.finished) continue
      if (!needs(b, "wood") && !needs(b, "stone")) {
        if (this.take(p, "build", b, b.id, plans[b.kind].time - b.work)) return true
        continue
      }
      for (const g of ["wood", "stone"] as const) {
        if (needs(b, g) <= 0) continue
        for (const t of [...s.stores].sort(nearest(b))) {
          const n = Math.min(this.freeStock(t.id, g), needs(b, g), capacity)
          if (n > 0 && this.take(p, "fetch", t, b.id, 1.8, g, n, t.id)) return true
        }
      }
    }
    return false
  }
  private plan(p: Person) {
    const s = this.s
    const cargo = goods.find((g) => p.bag[g] > 0)
    if (cargo) {
      for (const t of this.storage(p)) if (this.take(p, "unload", t, t.id, 1.5, cargo, p.bag[cargo])) return
      p.idle = 2
      return
    }
    if (p.energy < 15 || (hour(s.clock) >= 22 && p.energy < 65)) {
      p.rest = 26
      return
    }
    if (p.hunger > 48) {
      for (const t of [...s.stores].sort(nearest(p)))
        if (this.freeStock(t.id, "food") >= 1 && this.take(p, "eat", t, t.id, 4, "food", 1, t.id)) return
    }
    const stock = reserve(s)
    if (p.priorities.gather && stock.food === 0 && p.hunger >= 42 && this.collect(p, "food")) return
    const ranked: Trade[] = ["build", "farm", "gather"]
    ranked.sort((a, b) => p.priorities[b] - p.priorities[a])
    for (const trade of ranked) if (p.priorities[trade] && this.work(p, trade)) return
    if (p.priorities.gather) {
      const b = s.sites.find((b) => !b.finished)
      if (b)
        for (const g of ["wood", "stone"] as const) if (needs(b, g) > stock[g] && this.collect(p, g)) return
      if (stock.food < 3 && this.collect(p, "food")) return
    }
    const r = hash(p.id, Math.floor(s.clock), this.world.seed)
    const dest = { x: Math.floor(r * 7) - 3, y: Math.floor(((r * 59) % 1) * 5) - 2 }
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
        s.cleared[key(o)] = g
        p.bag[g] += harvest[g].amount
        s.orders = s.orders.filter((t) => t !== o)
        break
      }
      case "unload":
        if (t) {
          t.stock[g] += p.bag[g]
          p.bag[g] = 0
        }
        break
      case "fetch":
        if (b && t && t.stock[g] >= j.amount) {
          t.stock[g] -= j.amount
          if (
            t !== s.stores[0] &&
            goods.every((item) => !t.stock[item]) &&
            !s.sites.some((b) => same(b, t))
          ) {
            s.stores = s.stores.filter((store) => store !== t)
          }
          p.bag[g] += j.amount
          this.take(p, "deliver", b, b.id, 1.5, g, j.amount)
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
          if (b.kind === "store") s.stores.push({ id: s.next++, x: b.x, y: b.y, stock: empty() })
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
      case "reap":
        if (b) {
          b.crop = "sow"
          p.bag.food += 5
          this.log("crop", p.name)
        }
        break
      case "eat":
        if (t && t.stock.food > 0) {
          t.stock.food--
          p.hunger = 0
        }
        break
      case "walk":
        p.idle = 2
        break
      case "arrive":
        this.log("arrived", p.name)
        break
    }
  }
  private advance(p: Person) {
    p.hunger = Math.min(100, p.hunger + step * 0.18)
    if (p.rest > 0) {
      p.energy = Math.min(100, p.energy + step * 3.5)
      p.rest = Math.max(0, p.rest - step)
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
    const d = j.route[0]
    if (d) {
      if (!open(this.world, d)) {
        p.job = null
        return
      }
      const distance = Math.hypot(d.x - p.x, d.y - p.y)
      const fraction = Math.min(1, (step * (p.bag.wood + p.bag.food + p.bag.stone ? 1.05 : 1.55)) / distance)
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
      j.action === "collect" ? "gather" : ["sow", "reap", "prepare"].includes(j.action) ? "farm" : "build"
    const amount = step * (p.hunger >= 85 ? 0.72 : 1) * (p.trait === trade ? 1.12 : 1)
    j.progress += amount
    if (j.action === "build") {
      const b = this.s.sites.find((b) => b.id === j.target)
      if (b) b.work = Math.min(plans[b.kind].time, b.work + amount)
    }
    if (j.progress >= j.duration) this.finish(p, j)
  }
  private invite() {
    const s = this.s
    if (!s.sites.some((b) => b.kind === "hut" && b.finished) || reserve(s).food < 2) {
      s.welcome = 0
      return
    }
    s.welcome += step
    if (s.welcome < 22) return
    for (let r = 9; r >= 3; r--)
      for (const dir of steps) {
        const point = { x: dir.x * r, y: dir.y * r }
        if (!open(this.world, point)) continue
        const p = newPerson(s.next, s.seed, point)
        if (p.look === s.people[0].look) {
          p.look = (p.look + 1) % names.length
          p.name = names[p.look]
        }
        if (this.take(p, "arrive", s.stores[0], 0, 1)) {
          s.next++
          s.people.push(p)
          return
        }
      }
    s.welcome = 15
  }
  tick() {
    const s = this.s
    s.clock += step
    for (const b of s.sites)
      if (b.crop === "grow") {
        b.growth += step
        if (b.growth >= growth) b.crop = "ripe"
      }
    if (this.blocked.size && Math.floor(s.clock / 30) !== Math.floor((s.clock - step) / 30))
      this.blocked.clear()
    for (const p of s.people) this.advance(p)
    if (s.people.length === 1) this.invite()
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
