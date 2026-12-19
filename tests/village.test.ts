import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { stacks } from "../src/art/shelters"
import { decode } from "../src/save"
import { arable, cropTime, forecast } from "../src/sim/agriculture"
import {
  berryDays,
  day,
  defaultHours,
  empty,
  goods,
  harvest,
  maturity,
  plans,
  step,
} from "../src/sim/content"
import { siteProblem } from "../src/sim/diagnostics"
import { housing } from "../src/sim/economy"
import { socialPath } from "../src/sim/leisure"
import { phase } from "../src/sim/life"
import { type Kind, key, round } from "../src/sim/model"
import { open } from "../src/sim/navigation"
import { assign, demand } from "../src/sim/production"
import { fresh, Game, reserve } from "../src/sim/settlement"
import { buildingName } from "../src/ui/panels"

const game = () => new Game(fresh("Valle"))
function complete(g: Game, kind: Kind, x: number, y: number) {
  const b = g.place(kind, { x, y })
  assert.ok(b)
  const spec = plans[kind]
  Object.assign(b, {
    work: spec.time,
    finished: true,
    delivered: { wood: spec.wood, stone: spec.stone, food: 0 },
  })
  return b
}
function run(g: Game, seconds: number) {
  for (let i = 0; i < seconds / step; i++) g.tick()
}
test("Una cabaña con madera suficiente obtiene primero la piedra, aunque haya marcas y oficio", () => {
  const g = game(),
    s = g.s,
    p = s.people[0]
  assert.deepEqual([plans.hut.wood, plans.hut.stone, harvest.wood.amount], [18, 4, 4])
  const mill = complete(g, "mill", -2, -2)
  assign(s, p.id, mill.id)
  const b = g.place("hut", { x: 1, y: 0 })
  assert.ok(b)
  b.delivered.wood = 18
  s.stores[0].stock.food = 30
  g.designate({ x: -4, y: -2 })
  g.tick()
  assert.equal(p.job?.item, "stone")
  assert.equal(p.job?.action, "collect")
  assert.equal(demand(s, "stone"), 0)
  assert.equal(demand(s, "wood"), 0)
  assert.equal(s.orders.filter((o) => o.auto).length, 1)
  g.cancel(s.orders.find((o) => !o.auto)?.id ?? 0)
  g.zone({ x: -8, y: -8 }, { x: 8, y: 8 }, mill.id)
  run(g, day * 2)
  assert.ok(b.finished)
  assert.equal(s.gathered.wood, 0)
  assert.equal(s.gathered.stone, 4)
})
test("El despeje de obra se cancela sin retirar una marca previa ni duplicar el recurso", () => {
  const g = game(),
    p = { x: -4, y: -2 }
  const a = g.place("fire", p)
  assert.ok(a)
  assert.equal(g.s.orders[0].clear, a.id)
  assert.equal(siteProblem(g.world, a), "clearing")
  assert.deepEqual(decode(g.s), g.s)
  g.cancel(a.id)
  assert.equal(g.s.orders.length, 0)
  assert.ok(g.designate(p))
  const b = g.place("fire", p)
  assert.ok(b)
  g.cancel(b.id)
  assert.equal(g.s.orders.length, 1)
  assert.equal(g.s.orders[0].clear, 0)
})
test("Planos sobre árbol, roca y arbusto esperan el despeje y contabilizan lo obtenido", () => {
  for (const t of [
    { x: -4, y: -2 },
    { x: 4, y: 3 },
    { x: -2, y: -3 },
  ]) {
    const g = game(),
      item = g.world.item(t)
    assert.ok(item)
    g.s.stores[0].stock = { wood: 3, stone: 2, food: 20 }
    const b = g.place("fire", t)
    assert.ok(b)
    for (let i = 0; i < 6000 && !b.finished; i++) {
      g.tick()
      if (g.world.item(t)) assert.equal(b.work, 0)
      if (i % 70 === 0) decode(g.s)
    }
    assert.ok(b.finished)
    assert.equal(g.s.gathered[item], harvest[item].amount)
    assert.equal(reserve(g.s)[item] + (item === "food" ? g.s.eaten - 20 : 0), harvest[item].amount)
  }
})
test("Una ruta puede cruzar el plano. Al iniciar obra se desvía y conserva el destino", () => {
  const g = game(),
    s = g.s,
    p = s.people[0]
  p.x = 0
  p.y = -1
  const q = structuredClone(p)
  q.id = s.next++
  q.x = -2
  q.y = 0
  s.people.push(q)
  q.job = {
    action: "walk",
    progress: 0,
    duration: 4,
    target: 0,
    source: 0,
    amount: 0,
    item: "wood",
    route: [-1, 0, 1, 2].map((x) => ({ x, y: 0 })),
  }
  const b = g.place("fire", { x: 0, y: 0 })
  assert.ok(b)
  assert.ok(open(g.world, b))
  b.delivered.wood = 3
  b.delivered.stone = 2
  p.job = {
    action: "build",
    target: b.id,
    duration: 12,
    progress: 0,
    source: 0,
    amount: 0,
    item: "wood",
    route: [],
  }
  g.tick()
  assert.ok(!open(g.world, b))
  assert.ok(!q.job.route.some((t) => key(t) === key(b)))
  assert.deepEqual(q.job.route.at(-1), { x: 2, y: 0 })
  assert.deepEqual(decode(s), s)
  run(g, 20)
  assert.ok(s.people.every((a) => open(g.world, round(a))))
})
test("Los nombres son independientes por tipo y las bajas no reutilizan números", () => {
  const g = game(),
    a = g.place("hut", { x: 1, y: -1 }),
    b = g.place("hut", { x: -3, y: -2 }),
    c = g.place("field", { x: -1, y: 2 })
  assert.ok(a && b && c)
  assert.deepEqual([a, b, c].map(buildingName), ["Cabaña 1", "Cabaña 2", "Granja 1"])
  g.rename(b.id, " El roble ")
  g.cancel(a.id)
  const h = new Game(decode(g.s)),
    d = h.place("hut", a)
  assert.ok(d)
  assert.equal(buildingName(d), "Cabaña 3")
  assert.equal(buildingName(h.s.sites[0]), "El roble")
  h.rename(b.id, "")
  assert.equal(buildingName(h.s.sites[0]), "Cabaña 2")
})
test("La superficie del almacén se reparte según la cantidad real, incluidos almacenes exclusivos", () => {
  for (const item of goods) {
    const stock = empty()
    stock[item] = 100
    assert.deepEqual(stacks(stock), Array(21).fill(item))
  }
  const mixed = stacks({ wood: 50, stone: 25, food: 25 })
  assert.equal(mixed.length, 21)
  assert.deepEqual(
    goods.map((g) => mixed.filter((t) => g === t).length),
    [11, 5, 5],
  )
  assert.equal(stacks(empty()).length, 0)
})
test("Las visitas reservan lugares diferentes y no convierten los asientos en obstáculos", () => {
  const g = game(),
    s = g.s,
    b = complete(g, "fire", 1, 0)
  const chosen = new Set<string>()
  for (let i = 0; i < 4; i++) {
    const a = i ? { ...structuredClone(s.people[0]), id: s.next++, job: null, x: -2 } : s.people[0]
    if (i) s.people.push(a)
    const path = socialPath(g.world, a, b)
    assert.ok(path)
    const t = path.at(-1) ?? round(a)
    assert.ok(open(g.world, t))
    chosen.add(key(t))
    a.job = {
      action: "visit",
      target: b.id,
      route: path,
      amount: 0,
      item: "wood",
      progress: 0,
      duration: 10,
      source: 0,
    }
  }
  assert.equal(chosen.size, 4)
})
test("La inmigración se espacia incluso sin comida ni granjas y reserva exactamente las camas disponibles", () => {
  const g = game(),
    s = g.s
  complete(g, "hut", -3, -2)
  complete(g, "hut", 1, -1)
  const h = new Game(s)
  s.hours.fill("free")
  run(h, 21)
  assert.equal(s.people.length, 1)
  run(h, 80)
  assert.equal(s.people.length, 2)
  run(h, day * 4)
  assert.equal(s.people.length, housing(s))
  for (const b of s.sites) assert.equal(s.people.filter((a) => a.home === b.id).length, 2)
  assert.equal(s.plots.length, 0)
})
test("El horario local persiste y orienta el trabajo incluso con turnos nocturnos", () => {
  const g = game(),
    s = g.s
  assert.deepEqual(defaultHours().slice(12, 19), ["meal", "meal", "work", "work", "work", "work", "free"])
  s.hours.fill("free")
  s.hours[23] = "work"
  s.hours[0] = "work"
  s.stores[0].stock.food = 10
  g.designate({ x: -4, y: -2 })
  run(g, 100)
  assert.equal(s.gathered.wood, 0)
  const h = new Game(decode(s))
  assert.equal(phase(s.people[0], (day * 16) / 24, h.s.hours), "work")
  run(h, day * 0.65)
  assert.ok(h.s.gathered.wood > 0)
  assert.throws(() => decode({ ...s, hours: ["work"] }))
})
test("Fertilidad continua, reproducible y con ventaja de ribera en tiempo y rendimiento", () => {
  const g = game(),
    h = new Game(decode(g.s))
  let low = 0,
    high = 0,
    n = 0,
    m = 0
  for (let x = -42; x <= 42; x++)
    for (let y = -42; y <= 42; y++) {
      const p = { x, y },
        v = g.world.fertility(p)
      if (!v) continue
      if (y % 13 === 0) assert.equal(h.world.fertility(p), v)
      if (g.world.cell(x + 1, y).water) {
        high += v
        n++
      } else if (
        x % 3 === 0 &&
        y % 3 === 0 &&
        !Array.from({ length: 17 * 17 }, (_, i) =>
          g.world.cell(x + (i % 17) - 8, y + Math.floor(i / 17) - 8),
        ).some((t) => t.water)
      ) {
        low += v
        m++
      }
    }
  assert.ok(n && m && high / n - low / m > 20)
  const a = { w: 4, h: 3, fertility: 20 },
    b = { ...a, fertility: 90 }
  assert.ok(cropTime(a) > cropTime(b) && forecast(a) < forecast(b))
  assert.equal(arable(g.world, { x: -4, y: -2 }), false)
})
test("Una sola zona por granja. Editar conserva las casillas comunes y retirar conserva la cosecha", () => {
  const g = game(),
    s = g.s,
    b = complete(g, "field", -1, 2)
  const t = g.plot({ x: 0, y: 0 }, { x: 2, y: 1 }, b.id)
  assert.ok(t)
  assert.equal(g.plot({ x: 2, y: 1 }, { x: 2, y: 2 }, b.id), undefined)
  assert.equal(g.place("fire", t), undefined)
  s.stores[0].stock.food = 20
  run(g, 20)
  assert.equal(t.fieldWork, 0)
  assign(s, 1, b.id)
  const r = g.plot({ x: 0, y: 0 }, { x: 2, y: 2 }, b.id, t.id)
  assert.ok(r)
  assert.equal(s.plots.length, 9)
  assert.equal(t, r)
  for (let i = 0; i < 14000 && !s.harvested; i++) g.tick()
  assert.ok(s.harvested > 0 && s.plots.some((c) => c.cared))
  const total = reserve(s).food
  assert.equal(g.plot(r, { x: r.x + 1, y: r.y + 1 }, b.id, r.id), r)
  assert.equal(s.plots.length, 4)
  assert.deepEqual(decode(s), s)
  g.removePlot(r.id)
  assert.equal(s.plots.length, 0)
  assert.equal(reserve(s).food, total)
  assert.deepEqual(decode(s), s)
})
test("El formato 4 conserva inventarios y trabajo agrícola y devuelve los antiguos costes excedentes", () => {
  const old = JSON.parse(readFileSync("tests/fixtures/v0.2.json", "utf8"))
  const s = decode(old)
  assert.equal(s.plots.length, 20)
  assert.equal(s.version, 6)
  for (const item of ["wood", "stone"] as const) {
    const count = (state: typeof s) =>
      state.stores.reduce((n, t) => n + t.stock[item], 0) +
      state.sites.reduce((n, t) => n + t.delivered[item], 0)
    assert.equal(count(old), count(s))
  }
  assert.ok(s.plots.some((t) => t.fieldWork > 0))
  assert.deepEqual(decode(s), s)
  const h = new Game(s)
  run(h, day * 3)
  assert.deepEqual(decode(s), s)
})
test("Un árbol plantado y maduro se puede despejar sin perder el plano al restaurar", () => {
  const g = game(),
    s = g.s,
    b = complete(g, "mill", -3, -2),
    tree = { x: 2, y: 0 }
  assert.ok(!g.zone(tree, tree, b.id, 0, true))
  s.plants[key(tree)] = { ...tree, id: s.next++, zone: 0, work: 12, planted: 0 }
  s.stores[0].stock.food = 30
  s.clock += maturity
  const fire = g.place("fire", tree)
  assert.ok(fire)
  const h = new Game(decode(s))
  run(h, day * 2)
  assert.equal(h.world.item(tree), undefined)
  assert.equal(h.s.gathered.wood, 4)
  assert.equal(h.s.sites.find((t) => t.id === fire.id)?.finished, true)
  assert.deepEqual(decode(h.s), h.s)
})
test("Los arbustos tardan al menos catorce días en rebrotar", () => {
  const g = game(),
    t = { x: -4, y: 0 }
  assert.equal(g.world.item(t), "food")
  assert.ok(g.designate(t))
  run(g, 18)
  assert.ok(berryDays >= 14 && g.s.regrowth[key(t)] >= 14 * day)
  run(g, day * 8)
  assert.equal(g.world.item(t), undefined)
})
test("Cambiar la jornada durante el sueño respeta el descanso necesario", () => {
  const g = game(),
    s = g.s,
    p = s.people[0]
  p.rest = 100
  p.energy = 25
  g.setHours(s.hours.map(() => "work"))
  run(g, 10)
  assert.ok(p.rest > 0 && p.energy >= 59)
  run(g, 10)
  assert.equal(p.rest, 0)
})
test("Las reservas de entrada comparten las cien plazas y el guardado rechaza excesos", () => {
  const g = game(),
    s = g.s,
    b = complete(g, "store", 2, 0),
    p = s.people[0]
  const t = { x: b.x, y: b.y, id: s.next++, stock: { wood: 95, stone: 1, food: 0 } }
  s.stores.push(t)
  p.bag.wood = 4
  g.tick()
  assert.equal(p.job?.action, "unload")
  assert.equal(p.job?.target, t.id)
  assert.deepEqual(decode(s), s)
  t.stock.food++
  assert.throws(() => decode(s))
  t.stock.food--
  g.filter(b.id, "wood")
  assert.equal(p.job, null)
  assert.equal(p.bag.wood, 4)
  assert.deepEqual(decode(s), s)
})
test("Dos granjas rechazan el solapamiento y la reasignación conserva el avance de la primera", () => {
  const g = game(),
    s = g.s,
    p = s.people[0],
    a = complete(g, "field", 2, 0),
    b = complete(g, "field", -3, -2)
  s.stores[0].stock.food = 20
  const t = g.plot({ x: 0, y: 0 }, { x: 1, y: 1 }, a.id)
  assert.ok(t)
  assert.equal(g.plot({ x: 1, y: 1 }, { x: 2, y: 2 }, b.id), undefined)
  assert.ok(g.plot({ x: 1, y: 2 }, { x: 2, y: 2 }, b.id))
  assert.ok(assign(s, p.id, a.id))
  for (let i = 0; i < 200 && !t.fieldWork; i++) g.tick()
  assert.ok(t.fieldWork > 0)
  const work = t.fieldWork
  assert.ok(assign(s, p.id, b.id))
  run(g, 6)
  assert.equal(t.fieldWork, work)
  assert.deepEqual(decode(s), s)
  const changed = structuredClone(s)
  changed.plots[0].fertility++
  assert.throws(() => decode(changed))
  g.demolish(b.id)
  assert.equal(p.workplace, 0)
  assert.ok(assign(s, p.id, a.id))
  run(g, day)
  assert.notEqual(t.crop, "prepare")
  assert.deepEqual(decode(s), s)
})
