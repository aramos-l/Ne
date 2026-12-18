import assert from "node:assert/strict"
import { test } from "node:test"
import { goods } from "../src/sim/content"
import { key } from "../src/sim/model"
import { open } from "../src/sim/navigation"
import { fresh, Game, reserve, Timer } from "../src/sim/settlement"
import { farm, starter } from "./scenario"

const create = () => new Game(fresh("Valle"))
function until(g: Game, condition: () => boolean, max = 40000) {
  for (let i = 0; i < max; i++) {
    if (condition()) return
    g.tick()
  }
  assert.fail(JSON.stringify(g.s))
}
test("La semilla y las talas sobreviven al descarte de chunks", () => {
  const a = create(),
    b = create(),
    tile = { x: -4, y: -2 }
  assert.ok(a.designate(tile))
  assert.equal(a.designate(tile), false)
  until(a, () => reserve(a.s).wood > 0)
  for (let i = 0; i < 200; i++) a.world.cell(i * 16, 4)
  assert.deepEqual(a.world.cell(-4, -2), b.world.cell(-4, -2))
  assert.equal(a.world.item(tile), undefined)
  assert.equal(b.world.item(tile), "wood")
  assert.ok(a.s.cleared[key(tile)])
})
test("Ciclo completo con transporte, cultivo, segundo habitante y balance de materiales", () => {
  const g = create()
  starter(g)
  for (const p of [
    { x: -4, y: -2 },
    { x: 4, y: 3 },
    { x: 3, y: 2 },
  ])
    g.designate(p)
  assert.ok(g.place("hut", { x: 1, y: -1 }))
  assert.equal(g.place("store", { x: 1, y: -1 }), undefined)
  const onStone = g.place("fire", { x: -3, y: 2 })
  assert.ok(onStone)
  g.cancel(onStone.id)
  assert.ok(g.place("store", { x: -2, y: -2 }))
  assert.ok(g.place("field", { x: -1, y: 2 }))
  assert.ok(g.place("fire", { x: 0, y: -2 }))
  until(
    g,
    () =>
      (g.s.plots.length > 0 || !g.s.sites.some((b) => b.kind === "field" && b.finished) || !!farm(g)) &&
      g.s.people.length === 2 &&
      g.s.sites.every((b) => b.finished) &&
      g.s.harvested > 0 &&
      g.s.events.some((e) => e.key === "arrived"),
  )
  assert.ok(g.s.events.some((e) => e.key === "arrived"))
  for (const p of g.s.people) assert.ok(open(g.world, { x: Math.round(p.x), y: Math.round(p.y) }))
  for (const item of ["wood", "stone"] as const) {
    const extracted = g.s.gathered[item]
    assert.equal(
      extracted,
      reserve(g.s)[item] +
        g.s.people.reduce((n, p) => n + p.bag[item] + (item === "wood" ? p.raw : 0), 0) +
        g.s.sites.reduce((n, b) => n + b.delivered[item], 0),
    )
  }
  for (const t of g.s.stores) for (const item of goods) assert.ok(t.stock[item] >= 0)
})
test("Cancelar con entrega parcial y carga en tránsito recupera todos los materiales", () => {
  const g = create()
  starter(g)
  const b = g.place("hut", { x: 1, y: -1 })
  assert.ok(b)
  until(g, () => b.delivered.wood > 0 && g.s.people[0].job?.action === "deliver")
  g.cancel(b.id)
  until(g, () => g.s.people[0].bag.wood === 0)
  assert.equal(reserve(g.s).wood, 8)
})
test("Pausa y velocidades independientes de la frecuencia de dibujo", () => {
  for (const speed of [0, 1, 2, 5, 10] as const) {
    const g = create(),
      timer = new Timer()
    g.s.speed = speed
    for (let i = 0; i < 60; i++) timer.update(g, 1 / 60)
    assert.ok(Math.abs(g.s.clock - speed) < 1e-6)
  }
})
test("La misma semilla reproduce terreno y recursos con cualquier orden de visita", () => {
  const a = create(),
    b = create(),
    c = new Game(fresh("Otro lugar"))
  const points = Array.from({ length: 140 }, (_, i) => ({ x: i * 15 - 1400, y: 47 - i * 27 }))
  const trace = (game: Game, p: (typeof points)[number]) => game.world.cell(p.x, p.y)
  const original = points.map((p) => trace(a, p))
  assert.deepEqual(
    original,
    [...points]
      .reverse()
      .map((p) => trace(b, p))
      .reverse(),
  )
  assert.notDeepEqual(
    original,
    points.map((p) => trace(c, p)),
  )
})
test("La persona retoma una orden al volver la jornada", () => {
  const g = create()
  g.s.clock = 160
  const point = { x: -3, y: 2 }
  g.designate(point)
  for (let i = 0; i < 500; i++) g.tick()
  assert.equal(reserve(g.s).stone, 0)
  until(g, () => reserve(g.s).stone === 4)
  assert.equal(g.world.item(point), undefined)
})
test("La ribera opuesta no impide cumplir una orden accesible ni permite construir al otro lado", () => {
  const g = create()
  g.s.generator = 1
  let x = 16
  while (!g.world.item({ x, y: 0 })) x++
  g.designate({ x, y: 0 })
  g.s.people[0].hunger = 0
  g.tick()
  assert.ok(g.blocked.size)
  assert.ok(g.placement("fire", { x: 17, y: 0 }))
  g.designate({ x: -3, y: 2 })
  until(g, () => reserve(g.s).stone === 4)
  assert.equal(
    g.s.orders.some((o) => o.x === x),
    true,
  )
})
test("El fundador puede establecer una comunidad sin recursos gratuitos en distintas semillas", () => {
  for (let i = 0; i < 10; i++) {
    const g = new Game(fresh(`Ne-test-${i}`))
    starter(g)
    assert.ok(g.place("hut", { x: 1, y: -1 }))
    until(g, () => g.s.events.some((e) => e.key === "arrived"), 27000)
    assert.ok(g.s.clock > 22)
    assert.equal(g.s.people.length, 2)
    assert.notEqual(g.s.people[0].look, g.s.people[1].look)
  }
})
