import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { decode } from "../src/save"
import { cropTime, forecast } from "../src/sim/agriculture"
import { capacity, day, goods, plans, storeLimit } from "../src/sim/content"
import { assignHomes, availableDays, freeStock, pantrySize, room, used } from "../src/sim/economy"
import { type Good, type Kind, key } from "../src/sim/model"
import { adjacent, open } from "../src/sim/navigation"
import { fresh, Game, reserve } from "../src/sim/settlement"
import { chunkSize } from "../src/sim/world"
import { farm, starter } from "./scenario"

const legacy = () => JSON.parse(readFileSync("tests/fixtures/v0.1.json", "utf8"))
const game = () => new Game(fresh("Valle"))
function until(g: Game, done: () => boolean, seconds = 300) {
  for (let i = 0; i < seconds * 10; i++) {
    if (done()) return
    g.tick()
  }
  assert.fail(JSON.stringify(g.s.people))
}
function complete(g: Game, kind: Kind, x: number, y: number) {
  const b = g.place(kind, { x, y })
  assert.ok(b)
  b.finished = true
  b.work = plans[kind].time
  b.delivered.wood = plans[kind].wood
  b.delivered.stone = plans[kind].stone
  if (kind === "store") g.s.stores.push({ id: g.s.next++, x, y, stock: { wood: 0, stone: 0, food: 0 } })
  assignHomes(g.s)
  return b
}
function pair() {
  const g = game()
  const second = structuredClone(g.s.people[0])
  second.id = g.s.next++
  second.x = 1
  g.s.people.push(second)
  return g
}
function total(g: Game, item: Good) {
  return reserve(g.s)[item] + g.s.people.reduce((sum, p) => sum + p.bag[item], 0)
}
test("El archivo real de la v0.1 conserva geografía, inventarios, cultivos y edificios", () => {
  const old = legacy(),
    s = decode(old)
  assert.equal(s.generator, 1)
  assert.equal(s.version, 6)
  assert.deepEqual(s.cleared, old.cleared)
  assert.deepEqual(s.stores.slice(0, old.stores.length), old.stores)
  assert.deepEqual(
    s.sites.map((b) => b.id),
    old.sites.map((b: { id: number }) => b.id),
  )
  assert.ok(s.people.every((p) => p.home === 8))
  assert.equal(
    s.events.some((e) => String(e.key) === "crop"),
    false,
  )
  const g = new Game(s)
  assert.equal(g.world.cell(9, 0).water, true)
  assert.equal(g.world.cell(51, 0).water, true)
  assert.deepEqual(decode(JSON.parse(JSON.stringify(s))), s)
})
test("Geografías distintas cerca del origen, sin discontinuidades al pasar fronteras de chunk", () => {
  const worlds = ["Valle", "Bosque", "Lima", "Mar", "Colina"].map((seed) => new Game(fresh(seed)).world)
  const water = worlds.map((w) => {
    const mask: boolean[] = []
    for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) mask.push(w.cell(x, y).water)
    for (let i = -3; i <= 3; i++)
      for (let j = -20; j <= 20; j++) {
        const k = i * chunkSize
        assert.ok(Math.abs(w.edge(k - 0.0001, j) - w.edge(k + 0.0001, j)) < 0.01)
        assert.ok(Math.abs(w.edge(j, k - 0.0001) - w.edge(j, k + 0.0001)) < 0.01)
        assert.equal(w.cell(k, j).water, w.edge(k, j) < 0)
      }
    return mask
  })
  for (let i = 0; i < water.length; i++)
    for (let j = 0; j < i; j++) assert.ok(water[i].filter((v, k) => v !== water[j][k]).length > 60)
})
test("Entrega desde el árbol a la obra, con devolución del excedente", () => {
  const g = game(),
    p = g.s.people[0]
  const b = g.place("fire", { x: 1, y: 0 })
  assert.ok(b)
  g.designate({ x: -4, y: -2 })
  until(g, () => p.job?.action === "deliver")
  assert.equal(p.bag.wood, 4)
  assert.equal(p.job?.amount, 3)
  assert.equal(reserve(g.s).wood, 0)
  until(g, () => reserve(g.s).wood === 1)
  assert.equal(b.delivered.wood, 3)
})
test("Dos personas no reservan la misma entrega, ni desbordan el almacén", () => {
  const g = pair(),
    s = g.s
  complete(g, "store", -2, -2)
  const t = s.stores[1]
  t.stock.stone = storeLimit - 3
  const b = g.place("fire", { x: 0, y: -2 })
  assert.ok(b)
  for (const p of s.people) p.bag.wood = 5
  g.tick()
  assert.equal(s.people.filter((p) => p.job?.target === b.id).length, 1)
  assert.equal(room(s, t, "wood"), 0)
  g.cancel(b.id)
  until(g, () => reserve(s).wood === 10)
  assert.equal(used(t.stock), storeLimit)
})
test("Cambiar filtros en tránsito conserva el contenido y redirige las entregas", () => {
  const g = game(),
    p = g.s.people[0]
  const b = complete(g, "store", -2, -2),
    t = g.s.stores[1]
  t.stock.wood = 7
  p.bag.wood = 3
  g.tick()
  assert.equal(p.job?.target, t.id)
  g.filter(b.id, "wood")
  assert.equal(p.job, null)
  until(g, () => !p.bag.wood)
  assert.equal(t.stock.wood, 7)
  assert.equal(g.s.stores[0].stock.wood, 3)
  assert.equal(decode(g.s).sites[0].refused[0], "wood")
})
test("Desmontaje físico conserva existencias, redondea por material y deja el terreno transitable", () => {
  const g = game(),
    s = g.s
  const b = complete(g, "store", -2, -2),
    t = s.stores[1]
  t.stock = { wood: 8, stone: 9, food: 7 }
  g.demolish(b.id)
  assert.equal(open(g.world, b), false)
  until(g, () => !!b.demolition)
  assert.equal(s.sites.length, 1)
  g.demolish(b.id)
  assert.equal(b.demolition, null)
  g.demolish(b.id)
  until(g, () => s.sites.length === 0)
  assert.equal(open(g.world, b), true)
  assert.deepEqual(t.stock, { wood: 15, stone: 12, food: 7 })
  until(g, () => s.stores.length === 1 && s.people[0].bag.stone === 0 && s.people[0].bag.food === 0)
  assert.deepEqual(s.stores[0].stock, { wood: 15, stone: 12, food: 7 })
})
test("Una vivienda ocupada reasigna residentes y conserva la despensa al desmontarla", () => {
  const g = pair()
  const h = complete(g, "hut", -2, -2)
  const other = complete(g, "hut", -1, 2)
  h.pantry = 5
  assert.equal(pantrySize(g.s, h), 12)
  g.demolish(h.id)
  assert.ok(g.s.people.every((p) => p.home === other.id))
  until(g, () => !g.s.sites.includes(h))
  assert.equal(total(g, "food"), 5)
  assert.equal(total(g, "wood"), 13)
  assert.equal(total(g, "stone"), 3)
})
test("El cansancio interrumpe la tala y permite retomar el progreso tras dormir en casa", () => {
  const g = pair(),
    p = g.s.people[0]
  const home = complete(g, "hut", 1, -1)
  g.s.stores[0].stock.food = 20
  g.s.people[1].rest = 130
  g.designate({ x: -4, y: -2 })
  until(g, () => g.s.orders[0]?.progress > 5)
  p.energy = 16
  until(g, () => p.job?.action === "return")
  const progress = g.s.orders[0].progress
  until(g, () => p.indoors)
  assert.ok(adjacent(p, home, 2, 2))
  assert.ok(p.energy > 0)
  until(g, () => p.job?.action === "collect" && !p.indoors)
  assert.ok((p.job?.progress ?? 0) >= progress)
  until(g, () => reserve(g.s).wood === 4)
})
test("Abastecimiento exclusivo y consumo de dos adultos durante ocho días", () => {
  const g = pair(),
    s = g.s
  const h = complete(g, "hut", -2, -2)
  s.stores[0].stock.food = 60
  assert.equal(availableDays(s), 15)
  g.tick()
  assert.equal(s.people.filter((p) => p.job?.action === "supply").length, 1)
  assert.equal(freeStock(s, s.stores[0], "food"), 55)
  until(g, () => h.pantry > 0)
  let homeMeals = 0
  for (let i = 0; i < 8 * day * 10; i++) {
    g.tick()
    if (s.people.some((p) => p.job?.action === "eat" && p.job.target === h.id)) homeMeals++
    assert.ok(h.pantry <= 12 && h.pantry >= 0)
    assert.equal(total(g, "food") + s.eaten, 60)
  }
  assert.ok(homeMeals > 0)
  assert.equal(s.eaten, 32)
})
test("Ciclo de cultivo y cosecha real por casilla, sin anotaciones rutinarias", () => {
  const g = pair(),
    s = g.s
  complete(g, "field", -1, 2)
  const field = farm(g)
  const amount = s.plots.reduce((sum, c) => sum + forecast(c), 0)
  s.stores[0].stock.food = 20
  until(g, () => field.crop === "grow")
  for (let i = 0; i < Math.floor(cropTime(field) * 10) - 1; i++) g.tick()
  assert.equal(field.crop, "grow")
  until(g, () => s.harvested === amount, day * 3)
  assert.equal(field.produce, 0)
  until(g, () => !field.produce && s.people.every((p) => !p.bag.food))
  assert.equal(reserve(s).food + s.eaten, 20 + amount)
  assert.equal(s.events.length, 1)
  for (const p of s.people) {
    assert.ok(used(p.bag) <= capacity)
    for (const item of goods) assert.ok(p.bag[item] >= 0)
  }
  assert.equal(s.cleared[key(field)], undefined)
})
test("La demolición de una despensa en pleno traslado libera la tarea y conserva la carga", () => {
  const g = game(),
    s = g.s,
    p = s.people[0]
  const b = complete(g, "hut", 1, -1)
  s.stores[0].stock.food = 5
  until(g, () => p.job?.action === "stock")
  assert.equal(p.bag.food, 5)
  assert.equal(total(g, "food"), 5)
  g.demolish(b.id)
  assert.equal(p.home, 0)
  assert.equal(p.job, null)
  assert.equal(total(g, "food"), 5)
  const loaded = new Game(decode(s))
  until(loaded, () => !loaded.s.sites.length)
  assert.equal(total(loaded, "food"), 5)
})
test("Dos obras comparten el stock sin retirar dos veces la misma unidad", () => {
  const g = pair(),
    s = g.s
  const a = g.place("field", { x: -1, y: 2 }),
    b = g.place("hut", { x: -2, y: -2 })
  assert.ok(a && b)
  s.stores[0].stock.wood = 5

  g.tick()
  assert.equal(freeStock(s, s.stores[0], "wood"), 0)
  assert.deepEqual(
    s.people.map((p) => p.job?.amount),
    [4, 1],
  )
  until(g, () => a.delivered.wood + b.delivered.wood === 5)
  assert.equal(total(g, "wood"), 0)
  assert.equal(a.delivered.wood, 4)
  assert.equal(b.delivered.wood, 1)
})
test("Una parcela desmontada tras la primera carga conserva lo que falta por retirar", () => {
  const g = game(),
    s = g.s,
    b = complete(g, "field", -1, 2)
  const plot = farm(g)
  plot.crop = "ripe"
  until(g, () => s.harvested > 0)
  assert.equal(total(g, "food"), forecast(plot))
  g.demolish(b.id)
  until(g, () => !s.sites.length)
  assert.equal(total(g, "food"), forecast(plot))
})
test("Las partidas antiguas conservan el porcentaje de crecimiento y el generador al volver a guardar", () => {
  const raw = legacy()
  const field = raw.sites.find((b: { kind: string }) => b.kind === "field")
  field.growth = 82.5
  field.crop = "grow"
  for (const p of raw.people) p.job = null
  const restored = decode(JSON.parse(JSON.stringify(decode(raw))))
  assert.equal(restored.generator, 1)
  assert.equal(restored.plots[0].growth, cropTime(restored.plots[0]) / 2)
  assert.equal(fresh(raw.seed).generator, 3)
})
test("Dos residentes y una parcela mantienen el balance alimentario durante veinte días", () => {
  const g = game()
  starter(g)
  for (const [kind, x, y] of [
    ["hut", 1, -1],
    ["field", -1, 2],
    ["store", -2, -2],
    ["fire", 0, -2],
  ] as const)
    assert.ok(g.place(kind, { x, y }))
  for (let i = 0; i < day * 200; i++) {
    g.tick()
    if (!g.s.plots.length && g.s.sites.some((b) => b.kind === "field" && b.finished)) farm(g, 3)
    if (i % 300 === 0) {
      const wild = g.s.gathered.food
      assert.equal(total(g, "food") + g.s.eaten, wild + g.s.harvested)
      if (i > day * 70) assert.ok(g.s.people.every((p) => p.hunger < 85))
    }
  }
  assert.equal(g.s.people.length, 2)
  assert.ok(g.s.sites.every((b) => b.finished))
  assert.ok(g.s.harvested >= 45)
  assert.ok(availableDays(g.s) > 0)
})
