import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { decode } from "../src/save"
import { cropTime, effort, forecast } from "../src/sim/agriculture"
import { day, empty, maturity, plans, routine, step, storeLimit } from "../src/sim/content"
import { diagnose, siteProblem } from "../src/sim/diagnostics"
import { assignHomes } from "../src/sim/economy"
import { regrow, road } from "../src/sim/land"
import { socialize } from "../src/sim/leisure"
import { phase, practice, profile, shift, wellbeing } from "../src/sim/life"
import { type Job, type Kind, key } from "../src/sim/model"
import { assign, quantity } from "../src/sim/production"
import { fresh, Game, reserve } from "../src/sim/settlement"
import { farm } from "./scenario"

const tree = { x: -4, y: -2 }
function game() {
  const g = new Game(fresh("Valle"))
  g.s.stores[0].stock.food = 20
  return g
}
function complete(g: Game, kind: Kind, x = 1, y = -1) {
  const b = g.place(kind, { x, y })
  assert.ok(b)
  const { wood, stone, time } = plans[kind]
  Object.assign(b, { finished: true, work: time, delivered: { wood, stone, food: 0 } })
  assignHomes(g.s)
  return b
}
function until(g: Game, test: () => boolean, seconds = day) {
  for (let i = 0; i < seconds / step; i++) {
    if (test()) return
    g.tick()
  }
  assert.fail(JSON.stringify(g.s.people))
}
test("Avisos de reserva, órdenes manuales, pausas, zonas agotadas y resolución", () => {
  const g = game()
  const report = () => diagnose(g.world, "wood")
  assert.equal(report().status, "off")
  g.goal("wood", 4)
  assert.equal(report().problem, "zone")
  g.zone({ x: 1, y: 0 }, { x: 2, y: 0 }, complete(g, "mill", -3, 0).id)
  assert.equal(report().problem, "forest")
  assert.ok(g.designate(tree))
  g.s.people[0].rest = 4
  assert.equal(report().status, "pending")
  until(g, () => report().status === "working")
  assert.equal(report().problem, undefined)
  until(g, () => reserve(g.s).wood === 4)
  assert.equal(report().status, "enough")
  g.goal("wood", 10)
  assert.equal(report().problem, "forest")
  g.goal("wood", 0)
  assert.equal(report().status, "off")
  const hut = g.place("hut", { x: 1, y: -1 })
  assert.ok(hut)
  assert.equal(report().problem, "forest")
  g.cancel(hut.id)
  assert.equal(report().status, "off")
})
test("Solo falta personal cuando nadie puede atender la zona de otro aserradero", () => {
  const g = game(),
    a = complete(g, "mill"),
    b = complete(g, "mill", -3, 0)
  g.goal("wood", 4)
  g.zone(tree, tree, a.id)
  assert.equal(siteProblem(g.world, a), "staff")
  assert.equal(diagnose(g.world, "wood").status, "pending")
  assert.ok(assign(g.s, 1, b.id))
  assert.equal(diagnose(g.world, "wood").problem, "staff")
  assert.ok(assign(g.s, 1, a.id))
  assert.equal(siteProblem(g.world, a), undefined)
  assert.equal(diagnose(g.world, "wood").problem, undefined)
})
test("Distingue filtros, falta de capacidad, obra sin acceso y recurso en otra orilla", () => {
  const g = game(),
    s = g.s
  s.generator = 1
  const b = complete(g, "store")
  s.stores = [{ id: s.next++, x: b.x, y: b.y, stock: empty() }]
  g.goal("wood", 10)
  g.filter(b.id, "wood")
  assert.equal(diagnose(g.world, "wood").problem, "storage")
  g.filter(b.id, "wood")
  s.stores[0].stock.stone = storeLimit
  assert.equal(diagnose(g.world, "wood").problem, "full")
  s.stores[0].stock.stone = 0
  const across = new Game(s)
  across.zone({ x: 16, y: -4 }, { x: 25, y: 4 }, complete(across, "mill", -3, 0).id)
  assert.equal(diagnose(across.world, "wood").problem, "access")
  const site = { ...b, x: 19, y: 0, id: s.next++, finished: false, delivered: empty() }
  s.sites.push(site)
  assert.equal(diagnose(across.world, "wood").site, site.id)
  assert.equal(siteProblem(across.world, site), "site")
})
test("La personalidad es estable y modula la jornada. La práctica mejora solo la habilidad usada", () => {
  const p = game().s.people[0],
    q = { ...p, ...profile("Valle", 2) }
  assert.deepEqual(p.traits, profile("Valle", 1).traits)
  assert.notDeepEqual(shift(p, "work", "free"), shift(q, "work", "free"))
  const job: Job = {
    action: "collect",
    route: [],
    target: 0,
    source: 0,
    item: "wood",
    progress: 0,
    duration: 34,
    amount: 0,
  }
  const base = { ...p.skills }
  const start = practice(p, job)
  for (let i = 0; i < 1000; i++) practice(p, job)
  assert.ok(p.skills.wood > base.wood && p.skills.wood < base.wood + 0.1)
  assert.equal(p.skills.gather, base.gather)
  assert.ok(practice(p, job) > start)
  const well = wellbeing(p)
  p.strain = 80
  p.leisure = 0
  assert.ok(wellbeing(p) < well)
})
test("Cenan antes del sueño y vuelven al refugio aunque conserven energía", () => {
  const g = game(),
    s = g.s,
    p = s.people[0],
    hut = complete(g, "hut")
  hut.pantry = 1
  p.hunger = 48
  s.clock = (day * 15) / 24
  g.tick()
  assert.equal(p.job?.action, "eat")
  until(g, () => p.indoors, 20)
  assert.equal(hut.pantry, 0)
  assert.equal(s.eaten, 1)
  assert.ok(p.rest > 60)
  until(g, () => !p.rest)
  assert.equal(phase(p, s.clock), "morning")
  assert.ok(p.hunger < 40 && p.energy === 100)
})
test("Conversación recíproca guardable, sin afinidad hasta llegar y terminar", () => {
  const g = game(),
    s = g.s,
    p = s.people[0]
  s.clock = (day * 10) / 24
  const q = { ...structuredClone(p), x: 3, id: s.next++, ...profile(s.seed, 3) }
  q.job = {
    action: "walk",
    progress: 0,
    duration: 10,
    target: 0,
    route: [],
    item: "wood",
    amount: 0,
    source: 0,
  }
  s.people.push(q)
  assert.ok(socialize(g.world, p))
  g.tick()
  assert.ok(p.job?.route.length)
  assert.equal(q.job.progress, 0)
  const resumed = new Game(decode(s))
  const [a, b] = resumed.s.people
  until(resumed, () => !!a.affinity[b.id], 25)
  assert.equal(a.affinity[b.id], b.affinity[a.id])
  assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1)
  assert.deepEqual(decode(resumed.s), resumed.s)
})
test("El fin de jornada conserva la cosecha, que solo rinde una vez tras reanudar", () => {
  const g = game(),
    s = g.s,
    p = s.people[0],
    center = complete(g, "field")
  const b = farm(g)
  assert.equal(center.id, b.farm)
  b.crop = "ripe"
  b.growth = cropTime(b)
  s.clock = ((routine.end + shift(p, "work", "free") - 8) * day) / 24 - 6
  const initial = p.skills.farm
  until(g, () => b.fieldWork > 2, 5)
  assert.equal(p.job?.duration, effort(b))
  assert.equal(s.harvested, 0)
  until(g, () => p.job?.action !== "reap", 10)
  assert.ok(b.fieldWork > 2 && b.fieldWork < effort(b))
  const resumed = new Game(decode(s)),
    field = resumed.s.plots[0]
  until(resumed, () => resumed.s.harvested === forecast(b))
  assert.equal(field.fieldWork, 0)
  assert.ok(resumed.s.people[0].skills.farm > initial)
  until(resumed, () => field.crop === "grow")
  assert.equal(resumed.s.harvested, forecast(b))
  assert.equal(reserve(resumed.s).food + resumed.s.eaten, 20 + forecast(b))
})
test("Reforestar requiere trabajo y suelo libre. Solo se tala automáticamente tras tres años", () => {
  const g = game(),
    s = g.s,
    t = { x: 1, y: 0 }
  const m = complete(g, "mill", -3, 0)
  assert.ok(!g.zone(tree, tree, m.id, 0, true))
  road(g.world, { x: 2, y: 0 }, false)
  assert.ok(!g.zone({ x: 2, y: 0 }, { x: 2, y: 0 }, m.id, 0, true))
  assert.ok(g.zone(t, t, m.id, 0, true))
  assert.equal(g.world.stage(t), "plant")
  assert.equal(g.placement("fire", t), "occupied")
  until(g, () => s.plants[key(t)].work > 0)
  const h = new Game(decode(s))
  until(h, () => h.world.stage(t) === "seedling")
  assert.equal(h.world.item(t), undefined)
  const start = h.s.clock
  h.s.clock = start + maturity * 0.2
  assert.equal(h.world.stage(t), "shoot")
  h.s.clock = start + maturity * 0.5
  h.zone(t, t, m.id)
  h.goal("wood", 5)
  assert.equal(h.world.stage(t), "young")
  assert.equal(quantity(h.s, t, "wood"), 2)
  assert.equal(diagnose(h.world, "wood").problem, "forest")
  for (let i = 0; i < 300; i++) h.tick()
  assert.equal(h.s.orders.length, 0)
  h.s.clock = start + maturity
  assert.equal(h.world.stage(t), "adult")
  until(h, () => h.s.gathered.wood === 4)
  h.s.clock += maturity * 2
  regrow(h.world)
  assert.equal(new Game(decode(h.s)).world.item(t), undefined)
})
test("Formato 3 conserva oficios y cargas, elimina prioridades y deja la tala permanente", () => {
  const raw = JSON.parse(readFileSync("tests/fixtures/v0.1.2.json", "utf8"))
  const s = decode(raw)
  assert.equal(s.version, 5)
  assert.deepEqual(
    s.people.map((p) => [
      p.bag,
      s.sites.some((b) => b.id === p.workplace && b.kind === "field") ? 0 : p.workplace,
    ]),
    raw.people.map((p: (typeof s.people)[number]) => [p.bag, p.workplace]),
  )
  assert.ok(s.people.every((p) => !("secondary" in p) && !("priorities" in p)))
  assert.deepEqual(decode(s), s)
  const g = new Game(s)
  s.clock += maturity * 4
  regrow(g.world)
  for (const [k, item] of Object.entries(s.cleared))
    if (item === "wood") {
      const [x, y] = k.split(",").map(Number)
      assert.equal(g.world.item({ x, y }), undefined)
    }
})
test("Un único leñador atiende obras y piedra antes de llenar una reserva de madera grande", () => {
  const g = game(),
    mill = complete(g, "mill")
  assert.ok(assign(g.s, 1, mill.id))
  g.zone({ x: -10, y: -10 }, { x: 8, y: 8 }, mill.id)
  g.goal("wood", 200)
  const fire = g.place("fire", { x: 0, y: -2 })
  assert.ok(fire)
  until(g, () => fire.finished, day * 3)
  assert.ok(reserve(g.s).wood < 200)
})
