import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { decode } from "../src/save"
import { day, goods, plans, roadSpeed, step, storeLimit } from "../src/sim/content"
import { assignHomes, migration, used } from "../src/sim/economy"
import { road, segment } from "../src/sim/land"
import { type Kind, key, type Pos } from "../src/sim/model"
import { route } from "../src/sim/navigation"
import { assign, target } from "../src/sim/production"
import { fresh, Game, reserve } from "../src/sim/settlement"
import { starter } from "./scenario"

const tree = { x: -4, y: -2 }
const game = () => new Game(fresh("Valle"))
function advance(g: Game, seconds: number) {
  for (let i = 0; i < Math.round(seconds / step); i++) g.tick()
}
function until(g: Game, f: () => boolean, limit = 250) {
  for (let i = 0; i < limit / step; i++) {
    if (f()) return
    g.tick()
  }
  assert.fail(JSON.stringify(g.s.people))
}
function mill(g: Game, x = 1) {
  const b = g.place("mill", { x, y: -1 })
  assert.ok(b)
  b.finished = true
  b.work = plans.mill.time
  b.delivered = { wood: plans.mill.wood, stone: plans.mill.stone, food: 0 }
  return b
}
function add(g: Game) {
  const p = structuredClone(g.s.people[0])
  p.id = g.s.next++
  p.workplace = 0
  g.s.people.push(p)
  assignHomes(g.s)
  return p
}
test("Una partida real de formato 2 conserva su generador y las cuatro construcciones", () => {
  const raw = JSON.parse(readFileSync("tests/fixtures/v0.1.1.json", "utf8"))
  const s = decode(raw)
  assert.equal(s.generator, 2)
  assert.equal(s.version, 6)
  assert.deepEqual(s.cleared, raw.cleared)
  assert.equal(s.sites.length, 4)
  assert.deepEqual(s.stores.slice(0, raw.stores.length), raw.stores)
  const g = new Game(s)
  const old = g.world.cell(8, 3)
  assert.deepEqual(new Game(decode(s)).world.cell(8, 3), old)
  advance(g, 100)
  assert.deepEqual(s, decode(s))
})
test("Cuencas extensas, mayoría de tierra, continuidad entre chunks y claro abastecido", () => {
  for (const seed of ["Valle", "Bosque", "Lima", "Mar", "Colina", "Peña", "Selva"]) {
    const w = new Game(fresh(seed)).world
    let water = 0
    for (let y = -200; y < 200; y += 2)
      for (let x = -200; x < 200; x += 2) {
        if (w.edge(x, y) < 0) water++
        if (x % 16 === 0) assert.ok(Math.abs(w.edge(x - 0.0001, y) - w.edge(x + 0.0001, y)) < 0.01)
      }
    assert.ok(water > 2400 && water < 15000, `${seed} ${water}`)
    const items = []
    for (let x = -5; x <= 5; x++)
      for (let y = -4; y <= 4; y++) {
        const c = w.cell(x, y)
        assert.ok(!c.water)
        items.push(c.resource)
      }
    assert.equal(items.filter((v) => v === "wood").length, 13)
  }
})
test("El filtro del plano persiste. El depósito espera al último traslado y no reaparece", () => {
  const g = game(),
    s = g.s
  const b = g.place("store", { x: 1, y: -1 })
  assert.ok(b)
  g.filter(b.id, "wood")
  s.stores[0].stock = { wood: 16, stone: 8, food: 12 }
  const depot = s.stores[0]
  until(g, () => b.finished)
  advance(g, 55)
  assert.equal(depot.stock.wood, 6)
  assert.equal(depot.stock.stone, 0)
  assert.ok(s.stores.includes(depot))
  assert.deepEqual(decode(s).sites[0].refused, ["wood"])
  g.filter(b.id, "wood")
  until(g, () => s.people[0].job?.action === "recover")
  assert.ok(s.stores.includes(depot))
  until(g, () => !s.stores.includes(depot) && !s.people[0].bag.wood)
  assert.equal(s.stores.length, 1)
  assert.equal(s.stores[0].stock.wood, 6)
  assert.equal(s.stores[0].stock.stone, 4)
  assert.equal(s.stores[0].stock.food + s.eaten, 12)
  assert.deepEqual(decode(s), s)
})
test("Sin zona no hay tala automática. Editar y borrar libera las reservas. La orden manual prepara troncos a mano", () => {
  const g = game(),
    s = g.s,
    p = s.people[0]
  s.stores[0].stock.food = 10
  g.goal("wood", 10)
  advance(g, 45)
  assert.equal(s.gathered.wood, 0)
  const center = mill(g)
  const z = g.zone(tree, tree, center.id)
  assert.ok(z)
  until(g, () => s.orders.some((o) => o.progress > 2))
  assert.equal(key(s.orders[0]), key(tree))
  g.zone({ x: 1, y: 0 }, { x: 1, y: 0 }, center.id, z.id)
  assert.equal(s.orders.length, 0)
  g.removeZone(z.id)
  g.designate(tree)
  until(g, () => p.raw > 0)
  assert.equal(p.raw, 4)
  assert.equal(p.bag.wood, 0)
  const restored = new Game(decode(s))
  restored.tick()
  assert.equal(restored.s.people[0].job?.action, "saw")
  until(restored, () => reserve(restored.s).wood === 4)
  assert.equal(restored.s.gathered.wood, 4)
})
test("La ventaja del leñador se aplica tanto a la tala como a la preparación. La madera llega directamente a obra", () => {
  function sample(pro: boolean) {
    const g = game(),
      s = g.s,
      p = s.people[0],
      b = mill(g)
    const fire = g.place("fire", { x: 0, y: -2 })
    assert.ok(fire)
    s.stores[0].stock.food = 15
    if (pro) assert.ok(assign(s, p.id, b.id))
    g.designate(tree)
    const increments = []
    for (const action of ["collect", "saw"]) {
      until(g, () => p.job?.action === action && p.job.route.length === 0)
      p.skills.wood = 0.1
      const previous = p.job?.progress ?? 0
      g.tick()
      increments.push((p.job?.progress ?? 0) - previous)
      assert.deepEqual(decode(s), s)
    }
    if (pro) {
      until(g, () => b.output === 4)
      assert.equal(p.raw, 0)
      assert.equal(b.produced, 4)
      assert.deepEqual(decode(s), s)
    }
    until(g, () => p.job?.action === "deliver" && p.job.item === "wood")
    assert.equal(p.bag.wood, 4)
    assert.equal(reserve(s).wood, 0)
    assert.equal(p.job?.target, fire.id)
    return increments
  }
  const a = sample(false),
    b = sample(true)
  assert.ok(b.every((v, i) => v / a[i] > 1.95 && v / a[i] <= 3))
})
test("Dos centros coordinan la reserva sin sumarla. Cambio de puesto y demolición conservan la producción", () => {
  const g = game(),
    s = g.s,
    a = mill(g),
    b = mill(g, -2),
    p = s.people[0],
    q = add(g),
    r = add(g)
  s.stores[0].stock.food = 30
  assert.ok(assign(s, p.id, a.id))
  assert.ok(assign(s, q.id, a.id))
  assert.ok(!assign(s, r.id, a.id))
  assert.ok(assign(s, r.id, a.id, q.id))
  assert.equal(q.workplace, 0)
  assert.ok(assign(s, r.id, b.id))

  g.zone(tree, tree, a.id)
  g.zone({ x: 4, y: -3 }, { x: 4, y: -3 }, b.id)
  g.goal("wood", 10, a.id)
  g.goal("wood", 10, b.id)
  assert.equal(target(s, "wood"), 10)
  g.tick()
  assert.equal(new Set(s.orders.map(key)).size, 2)
  g.goal("wood", 0, a.id)
  g.goal("wood", 0, b.id)
  assert.equal(s.orders.length, 0)
  g.goal("wood", 10)
  until(g, () => a.output > 0)
  assert.equal(a.output, 4)
  g.demolish(a.id)
  assert.equal(p.workplace, 0)
  assert.ok(s.zones.every((z) => z.mill !== a.id))
  until(g, () => !s.sites.includes(a))
  assert.equal(reserve(s).wood + s.people.reduce((n, a) => n + a.bag.wood + a.raw, 0), s.gathered.wood + 9)
  assert.equal(reserve(s).stone + s.people.reduce((n, a) => n + a.bag.stone, 0), 3)
  assert.deepEqual(decode(s), s)
})
test("Un leñador sin demanda colabora en la recolección general", () => {
  const g = game(),
    s = g.s,
    p = s.people[0],
    b = mill(g)
  assign(s, p.id, b.id)
  s.stores[0].stock.food = 10
  g.designate({ x: -3, y: 2 })
  until(g, () => s.gathered.stone === 4)
  assert.ok(assign(s, p.id, 0))
  assert.equal(p.workplace, 0)
})
test("Piedra y bayas responden a objetivos independientes y no vuelven a producirse tras desactivarlos", () => {
  const g = game(),
    s = g.s
  g.goal("stone", 7)
  g.goal("food", 12)
  until(g, () => reserve(s).stone >= 7 && reserve(s).food >= 12)
  assert.equal(s.gathered.stone, 8)
  assert.equal(s.gathered.food, 15)
  g.goal("food", 0)
  g.goal("stone", 0)
  advance(g, 300)
  assert.equal(s.gathered.food, 15)
  assert.equal(s.gathered.stone, 8)
})
test("Regeneración por reloj, crecimiento y exclusión de caminos incluso al restaurar", () => {
  const g = game(),
    s = g.s,
    k = key(tree)
  s.stores[0].stock.food = 80
  g.designate(tree)
  g.designate({ x: 3, y: 2 })
  until(g, () => s.gathered.wood === 4 && s.gathered.food === 5)
  const restored = new Game(decode(s))
  for (let i = 0; i < 150; i++) restored.world.cell(i * 16, 6)
  assert.equal(restored.world.item(tree), undefined)
  road(restored.world, tree, false)
  advance(g, day * 10)
  advance(restored, day * 10)
  assert.equal(g.world.item({ x: 3, y: 2 }), undefined)
  advance(g, day * 12)
  assert.equal(g.world.item({ x: 3, y: 2 }), "food")
  assert.equal(g.world.item(tree), undefined)
  assert.ok(!g.zone(tree, tree, mill(g).id, 0, true))
  advance(g, day * 22)
  assert.equal(g.world.item(tree), undefined)
  assert.equal(restored.world.item(tree), undefined)
  assert.ok(restored.s.roads[k].done)
  assert.deepEqual(decode(s), s)
  advance(g, day * 28)
  assert.equal(g.world.item(tree), undefined)
})
test("Los caminos requieren obra y modifican el coste de navegación y desplazamiento", () => {
  const g = game(),
    s = g.s,
    p = s.people[0]
  s.stores[0].stock.food = 10
  const a = { x: -2, y: 0 },
    b = { x: 2, y: 0 }
  for (const t of segment(a, b)) road(g.world, t, false)
  assert.ok(Object.values(s.roads).every((r) => !r.done))
  until(g, () => Object.values(s.roads).every((r) => r.done))
  assert.ok(g.placement("fire", a))
  p.x = -2
  p.y = 0
  p.job = {
    action: "walk",
    target: 0,
    source: 0,
    item: "wood",
    amount: 0,
    route: route(g.world, p, b, 1, 1, true) ?? [],
    duration: 1,
    progress: 0,
  }
  assert.equal(p.job.route.length, 4)
  g.tick()
  assert.ok(Math.abs(p.x + 2 - step * 1.55 * roadSpeed) < 0.001)
  assert.deepEqual(decode(s), s)
  for (const t of segment(a, b)) road(g.world, t, true)
  until(g, () => Object.keys(s.roads).length === 0)
})
test("De un fundador a diez habitantes sin inventarios gratuitos, con cinco hogares, agricultura y trabajo especializado", () => {
  const g = game(),
    s = g.s
  starter(g, 5)
  g.goal("food", 35)
  const types: Kind[] = ["mill", "hut", "field", "store", "field", "hut", "hut", "hut", "hut", "fire"]
  const pos: Pos[] = []
  for (let x = -8; x < 9; x++) for (let y = -8; y < 9; y++) pos.push({ x, y })
  pos.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
  const arrivals = new Set<number>()
  let sustained = 0
  const activities = new Set<string>()
  for (let i = 0; i < (64 * day) / step; i++) {
    if (i % 300 === 0 && types.length && s.sites.filter((b) => !b.finished).length < 2) {
      for (const a of pos)
        if (
          (s.sites.length < 5 ||
            s.sites.every((b) => Math.abs(a.x - b.x) >= 3 || Math.abs(a.y - b.y) >= 3)) &&
          g.place(types[0], a)
        ) {
          types.shift()
          break
        }
    }
    if (i % 300 === 0 && i < (38 * day) / step)
      for (const b of s.sites.filter((b) => b.finished)) {
        if (b.kind === "mill" && !s.zones.length) g.zone({ x: -17, y: -17 }, { x: 17, y: 17 }, b.id)
        const count = s.plots.filter((t) => t.farm === b.id).length
        if (b.kind === "field" && count === 0) {
          const size = 5
          for (const a of pos) if (g.plot(a, { x: a.x + size, y: a.y + size }, b.id)) break
        }
        if (
          (b.kind === "field" || (b.kind === "mill" && s.people.length >= 3)) &&
          s.people.filter((p) => p.workplace === b.id).length <
            (s.people.length >= 6 && b.kind === "field" ? 2 : 1)
        ) {
          const free = s.people.find((p) => !p.workplace)
          if (free) assign(s, free.id, b.id)
        }
      }
    g.tick()
    for (const p of s.people) if (p.job?.action === "arrive" && p.job.route.length) arrivals.add(p.id)
    if (s.people.filter((a) => a.age >= 18).length === 10 && i % 10 === 0) {
      for (const p of s.people) {
        if (p.job && !p.job.route.length) activities.add(p.job.action)
        if (p.indoors) activities.add("sleep")
      }
      if (
        s.sites.every((b) => b.finished) &&
        s.people.every((p) => p.home && p.hunger < 85) &&
        reserve(s).food >= 20
      )
        sustained++
      else sustained = 0
    }
    if (i % 1000 === 0) {
      assert.deepEqual(decode(JSON.parse(JSON.stringify(s))), s)
      for (const item of goods) {
        const supply = s.gathered[item] + (item === "food" ? s.harvested : 0)
        const accounted =
          reserve(s)[item] +
          s.people.reduce((n, p) => n + p.bag[item] + (item === "wood" ? p.raw : 0), 0) +
          s.sites.reduce((n, b) => n + b.delivered[item], 0) +
          (item === "food" ? s.eaten : 0)
        assert.equal(accounted, supply)
      }
    }
  }
  assert.ok(sustained >= day * 10)
  assert.equal(s.plots.length, 72)
  for (const b of s.sites.filter((b) => b.kind === "field")) {
    assert.equal(s.people.filter((a) => a.workplace === b.id).length, 2)
    assert.ok(b.produced > 0)
  }
  for (const a of ["chat", "walk", "homeTime", "shore", "eat", "stock", "return", "sleep", "reap"])
    assert.ok(activities.has(a), a)
  assert.ok(s.people.every((p) => Object.keys(p.affinity).length))
  assert.equal(arrivals.size, 9)
  assert.equal(s.people.filter((a) => a.age >= 18).length, 10)
  assert.equal(new Set(s.people.map((p) => p.name)).size, s.people.length)
  assert.ok(s.people.every((p) => p.home && p.hunger < 80))
  assert.equal(migration(s), "housing")
  assert.ok(s.sites.some((b) => b.produced > 0))
  assert.ok(s.sites.every((b) => b.finished))
  assert.ok(s.eaten > 200 && s.harvested > 200)
  assert.equal(s.stores.length, 1)
  assert.ok(used(s.stores[0].stock) <= storeLimit)
})

test("A* prefiere un desvío de tierra si su tiempo compensa los dos pasos adicionales", () => {
  const g = game()
  for (let x = -5; x <= 5; x++)
    for (let y = -1; y <= 0; y++) {
      const item = g.world.item({ x, y })
      if (item) g.s.cleared[key({ x, y })] = item
    }
  const a = { x: -5, y: 0 },
    b = { x: 5, y: 0 }
  assert.equal(route(g.world, a, b, 1, 1, true)?.length, 10)
  for (let x = -5; x <= 5; x++) {
    const p = { x, y: -1 }
    road(g.world, p, false)
    g.s.roads[key(p)].done = true
  }
  const path = route(g.world, a, b, 1, 1, true)
  assert.equal(path?.length, 12)
  assert.equal(path?.[0].y, -1)
})
test("La restauración rechaza puestos inexistentes, troncos duplicados, zonas inválidas y vías sobre edificios", () => {
  const g = game(),
    s = g.s,
    p = s.people[0]
  p.workplace = 99
  assert.throws(() => decode(s))
  p.workplace = 0
  p.raw = 5
  p.bag.stone = 1
  assert.throws(() => decode(s))
  p.raw = 0
  const center = mill(g)
  const z = g.zone(tree, tree, center.id)
  assert.ok(z)
  z.mill = 999
  assert.throws(() => decode(s))
  g.removeZone(z.id)
  const b = center
  s.roads[key(b)] = { x: b.x, y: b.y, id: s.next++, work: 0, done: false, remove: false }
  assert.throws(() => decode(s))
})

test("Cancelar la única obra retira su petición de tala y mantiene las marcas manuales", () => {
  const g = game(),
    s = g.s
  s.stores[0].stock.food = 10
  const b = g.place("hut", { x: 1, y: -1 })
  assert.ok(b)
  g.zone(tree, tree, mill(g, -2).id)
  until(g, () => s.orders.some((o) => o.auto && o.progress > 3))
  assert.ok(g.designate({ x: 4, y: -3 }))
  g.cancel(b.id)
  assert.equal(s.orders.length, 1)
  assert.equal(s.orders[0].auto, false)
  assert.equal(g.world.item(tree), "wood")
})
test("Los troncos sobreviven a la demolición durante la preparación y se terminan a mano", () => {
  const g = game(),
    s = g.s,
    p = s.people[0],
    b = mill(g)
  s.stores[0].stock.food = 10
  assign(s, p.id, b.id)
  g.designate(tree)
  until(g, () => p.job?.action === "saw" && p.job.progress > 1)
  g.demolish(b.id)
  const resumed = new Game(decode(s))
  assert.equal(resumed.s.people[0].raw, 4)
  assert.equal(resumed.s.people[0].workplace, 0)
  until(resumed, () => !resumed.s.sites.length)
  assert.equal(reserve(resumed.s).wood, 13)
  assert.equal(resumed.s.gathered.wood, 4)
})
