import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { decode } from "../src/save"
import { cropTime, forecast } from "../src/sim/agriculture"
import { generations as cfg, day, growth, plans, step } from "../src/sim/content"
import { migration, reserve } from "../src/sim/economy"
import { deliverChild, familyDay } from "../src/sim/families"
import { advanceSociety, die, lifespan } from "../src/sim/generations"
import { kin, personById, stage } from "../src/sim/history"
import { assignHomes, cohabit, occupancy } from "../src/sim/households"
import { phase } from "../src/sim/life"
import { type Job, type Kind, key, round } from "../src/sim/model"
import { assign, professionalSpeed } from "../src/sim/production"
import { encounter, relationship, socialDay } from "../src/sim/relationships"
import { createResident } from "../src/sim/resident"
import { fresh, Game, Timer } from "../src/sim/settlement"

function game() {
  const g = new Game(fresh("Valle"))
  g.s.stores[0].stock.food = 60
  return g
}
function build(g: Game, kind: Kind, x = -2, y = -2) {
  const b = g.place(kind, { x, y })
  assert.ok(b)
  const spec = plans[kind]
  b.finished = true
  b.work = spec.time
  b.delivered = { wood: spec.wood, stone: spec.stone, food: 0 }
  assignHomes(g.s)
  return b
}
function add(g: Game) {
  const s = g.s,
    p = createResident(s, { x: 0, y: 1 })
  s.next++
  s.people.push(p)
  assignHomes(s)
  return p
}
function family() {
  const g = game(),
    s = g.s,
    h = build(g, "hut"),
    a = s.people[0],
    b = add(g)
  b.traits = { ...a.traits, social: 0.85 }
  for (let i = 0; i < 11; i++) {
    s.clock += 31
    encounter(s, a, b, 8)
  }
  assert.ok(["friend", "close"].includes(relationship(s, a, b)))
  assert.notEqual(a.affinity[b.id], b.affinity[a.id])
  for (let i = 0; i < 8; i++) {
    s.clock += 31
    encounter(s, a, b, 8)
  }
  socialDay(s)
  assert.equal(a.partner, 0)
  for (let i = 0; i < 80 && !a.partner; i++) {
    s.clock += day
    socialDay(s)
  }
  assert.equal(a.partner, b.id)
  assert.equal(b.partner, a.id)
  familyDay(s)
  assert.equal(s.families.length, 1)
  return { g, s, h, a, b, f: s.families[0] }
}
test("Convivencia segura, intercambio de dos plazas y aplazamiento sin alternativa", () => {
  const g = game(),
    s = g.s,
    h = build(g, "hut"),
    a = s.people[0],
    b = add(g),
    c = add(g)
  assert.equal(cohabit(s, a, c), false)
  assert.equal(b.home, h.id)
  const other = build(g, "hut", 1, 0),
    d = add(g)
  assert.equal(cohabit(s, a, c), true)
  assert.deepEqual([a.home, c.home, b.home, d.home], [h.id, h.id, other.id, other.id])
  assert.equal(migration(s), "housing")
  const events = s.events.length
  assert.ok(cohabit(s, a, c))
  assert.equal(s.events.length, events)
  assert.deepEqual(decode(s), s)
})
test("Vínculo mutuo, gestación en pausa, restauración y dos nacimientos sin ocupar camas adultas", () => {
  const { s, h, a, b, f } = family()
  s.stores[0].stock.food = 0
  for (let i = 0; i < 60; i++) {
    s.clock += day
    familyDay(s)
  }
  assert.equal(f.due, null)
  s.stores[0].stock.food = 60
  for (let i = 0; i < 100 && !f.due; i++) {
    s.clock += day
    familyDay(s)
  }
  assert.equal(f.due, s.clock + day * 4.5)
  assert.equal(occupancy(s, h).reserved, 1)
  s.speed = 0
  const g = new Game(decode(s)),
    t = g.s
  new Timer().update(g, 0.25)
  assert.deepEqual(t, s)
  t.speed = 10
  t.clock = (f.due ?? 0) - 1
  new Timer().update(g, 0.2)
  assert.equal(t.people.length, 3)
  const baby = t.people[2]
  assert.deepEqual(baby.parents, [a.id, b.id])
  assert.equal(baby.home, h.id)
  assert.equal(relationship(t, baby, t.people[0]), "relative")
  const pair = t.families[0]
  deliverChild(g.world, pair)
  assert.equal(t.people.length, 3)
  for (let i = 0; i < 130 && !pair.due; i++) {
    t.clock += day
    familyDay(t)
  }
  assert.ok(pair.due)
  t.clock = pair.due
  deliverChild(g.world, pair)
  assert.ok(kin(t, baby, t.people[3]))
  for (let i = 0; i < 130; i++) {
    t.clock += day
    familyDay(t)
  }
  assert.equal(pair.due, null)
  assert.equal(t.events.filter((e) => e.key === "birth").length, 2)
  assert.equal(migration(t), "housing")
  assert.deepEqual(decode(t), t)
})
test("Un menor aprende sin oficio. Al cumplir 18 conserva su familia hasta poder mudarse", () => {
  const { g, s, f, h, a } = family()
  f.due = s.clock
  deliverChild(g.world, f)
  const kid = s.people[2],
    mill = build(g, "mill", 1, 0)
  assert.equal(stage(kid), "baby")
  a.skills.wood = 1
  const start = kid.skills.wood
  for (let age = 1; age <= 18; age++) {
    assert.ok(!assign(s, kid.id, mill.id))
    kid.progressAge = cfg.year - 1
    s.clock++
    advanceSociety(g.world)
    assert.equal(stage(kid), age < 3 ? "baby" : age < 12 ? "child" : age < 18 ? "teen" : "adult")
    if (age === 12) encounter(s, kid, a, 8)
  }
  assert.ok(kid.skills.wood > start)
  assert.ok(kid.memories.some((m) => m.kind === "adult"))
  assert.equal(kid.home, h.id)
  assert.ok(occupancy(s, h).crowded)
  assert.equal(occupancy(s, h).free, 0)
  assert.deepEqual(decode(s), s)
  assert.ok(assign(s, kid.id, mill.id))
  const other = build(g, "hut", 1, -2)
  assert.equal(kid.home, other.id)
  assert.ok(!kid.independent && !a.crowded && kin(s, kid, a))
  kid.age = 64
  kid.progressAge = cfg.year - 1
  advanceSociety(g.world)
  assert.equal(stage(kid), "elder")
  assert.equal(kid.workplace, mill.id)
  assert.deepEqual(decode(s), s)
})
test("Fallecimiento con trabajo y gestación, tutela alternativa, árbol e inventario físico", () => {
  const { g, s, f, a, b } = family(),
    mill = build(g, "mill", 1, 0)
  f.due = s.clock + 1
  assign(s, a.id, mill.id)
  a.raw = 4
  g.tick()
  assert.equal(a.job?.action, "saw")
  a.age = lifespan(s, a) - 1
  a.progressAge = cfg.year - 1
  advanceSociety(g.world)
  assert.equal(s.departed.length, 1)
  assert.equal(s.departed[0].workplace, 0)
  assert.equal(b.partner, 0)
  assert.ok(b.memories.some((m) => m.kind === "loss"))
  assert.ok(s.stores.some((t) => t.logs === 4))
  assert.deepEqual(decode(s), s)
  s.clock++
  advanceSociety(g.world)
  const child = s.people[1]
  assert.ok(child.parents.includes(a.id))
  assert.equal(child.guardian, b.id)
  const carer = add(g)
  die(g.world, b)
  assert.equal(child.guardian, carer.id)
  assert.equal(child.home, carer.home)
  for (let i = 0; i < day / step && reserve(s).wood < 4; i++) g.tick()
  assert.equal(reserve(s).wood, 4)
  const saved = decode(s)
  assert.equal(saved.departed.length, 2)
  assert.equal(personById(saved, child.parents[1])?.name, a.name)
  assert.equal(saved.events.filter((e) => e.key === "death").length, 2)
  die(g.world, carer)
  assert.deepEqual(decode(s), s)
})
test("La afinidad familiar nunca habilita parejas de hermanos, progenitores o menores", () => {
  const { g, s, f, a } = family()
  for (let n = 0; n < 2; n++) {
    f.due = s.clock
    deliverChild(g.world, f)
  }
  const [c, d] = s.people.slice(2)
  assert.ok(kin(s, c, a))
  for (const p of [c, d]) {
    p.age = 20
    p.guardian = 0
    p.family = 0
    p.independent = true
  }
  d.traits = { ...c.traits }
  const minor = add(g)
  minor.age = 17
  minor.traits = { ...c.traits }
  for (let i = 0; i < 80; i++) {
    s.clock += day
    encounter(s, c, d, 8)
    encounter(s, c, minor, 8)
    socialDay(s)
  }
  assert.equal(c.partner, 0)
  assert.equal(d.partner, 0)
  assert.equal(minor.partner, 0)
})
test("Cantera con zona única, extracción física, experiencia y traslado de oficio", () => {
  const g = game(),
    s = g.s,
    p = s.people[0],
    q = build(g, "quarry"),
    rock = { x: 4, y: 3 }
  const z = g.zone(rock, rock, q.id)
  assert.ok(z)
  assert.ok(!g.zone(rock, rock, q.id))
  g.goal("stone", 4)
  const skill = p.skills.stone
  assert.ok(assign(s, p.id, q.id))
  g.tick()
  assert.equal(s.orders[0].zone, z.id)
  assert.equal(p.job?.action, "collect")
  const restored = new Game(decode(s))
  for (let i = 0; i < 500; i++) {
    g.tick()
    restored.tick()
  }
  assert.deepEqual(restored.s, s)
  assert.equal(q.produced, 4)
  assert.equal(reserve(s).stone, 4)
  assert.ok(p.skills.stone > skill)
  const experience = p.skills.stone
  g.demolish(q.id)
  assert.equal(p.workplace, 0)
  assert.equal(s.zones.length, 0)
  assert.equal(p.skills.stone, experience)
})
test("Oficio y experiencia multiplican el trabajo una sola vez, de ×1 a ×2 y ×3", () => {
  for (const [kind, item, action, skill] of [
    ["mill", "wood", "collect", "wood"],
    ["mill", "wood", "saw", "wood"],
    ["field", "food", "reap", "farm"],
    ["quarry", "stone", "collect", "stone"],
  ] as const) {
    const g = game(),
      s = g.s,
      p = s.people[0],
      b = build(g, kind)
    const job: Job = {
      item,
      action,
      route: [],
      progress: 0,
      duration: 20,
      source: 0,
      target: b.id,
      amount: 0,
    }
    p.skills[skill] = 0
    assert.equal(professionalSpeed(s, p, job), 1)
    assign(s, p.id, b.id)
    assert.equal(professionalSpeed(s, p, job), 2)
    p.skills[skill] = 1
    assert.equal(professionalSpeed(s, p, job), 3)
  }
  function elapsed(skill: number) {
    const g = game(),
      s = g.s,
      p = s.people[0],
      q = build(g, "quarry")
    if (skill >= 0) assign(s, p.id, q.id)
    p.skills.stone = Math.max(0, skill)
    p.x = 3
    p.y = 3
    g.designate({ x: 4, y: 3 })
    s.hours.fill("work")
    for (let i = 0; i < 500 && !s.gathered.stone; i++) g.tick()
    assert.equal(s.gathered.stone, 4)
    return s.clock
  }
  const general = elapsed(-1)
  assert.ok(Math.abs(general / elapsed(0) - 2) < 0.05)
  assert.ok(Math.abs(general / elapsed(1) - 3) < 0.05)
})
test("Cada casilla se trabaja in situ y conserva su avance al redibujar la única zona", () => {
  const g = game(),
    s = g.s,
    f = build(g, "field"),
    p = s.people[0],
    q = add(g)
  assert.equal(growth, day * 1.75 * 1.5)
  const a = { x: 0, y: 0 },
    b = { x: 2, y: 1 }
  const first = g.plot(a, b, f.id)
  assert.ok(first)
  assert.ok(!g.plot(a, b, f.id))
  for (const worker of [p, q]) assign(s, worker.id, f.id)
  const tasks = new Set<string>(),
    times = new Set<number>()
  for (let i = 0; i < (4 * day) / step && s.harvested === 0; i++) {
    g.tick()
    if (p.job && q.job && p.job.action === "prepare" && q.job.action === "prepare")
      assert.notEqual(p.job.target, q.job.target)
    for (const worker of [p, q]) {
      const j = worker.job,
        t = s.plots.find((t) => t.id === j?.target)
      if (j?.progress && t) {
        assert.equal(key(round(worker)), key(t))
        tasks.add(j.action)
      }
    }
    for (const t of s.plots) if (t.crop === "grow" && t.growth === 0) times.add(i)
  }
  assert.ok(times.size > 1)
  assert.deepEqual([...tasks].sort(), ["prepare", "reap", "sow", "tend"])
  assert.ok(s.harvested > 0 && s.harvested < s.plots.reduce((n, t) => n + forecast(t), 0))
  const kept = structuredClone(s.plots.filter((t) => t.x > 0))
  assert.ok(g.plot({ x: 1, y: 0 }, b, f.id, first.id))
  assert.deepEqual(s.plots, kept)
  assert.deepEqual(decode(s), s)
})
test("Formato 5 conserva cosechas de cuatro áreas en dos granjas y retira órdenes de siembra forestal", () => {
  const old = JSON.parse(readFileSync("tests/fixtures/v0.2.1.json", "utf8"))
  const t = old.plots[0],
    stored = old.plots.slice(1).reduce((n: number, c: { produce: number }) => n + c.produce, 0)
  Object.assign(t, { crop: "sow", growth: 0, produce: 13, fieldWork: 0 })
  const zone = old.next++
  old.zones.push({ x: 11, y: 11, end: { x: 12, y: 12 }, mill: 8, id: zone, plant: true })
  old.plants["11,11"] = { x: 11, y: 11, id: old.next++, planted: null, zone, work: 5 }
  const s = decode(old)
  assert.equal(s.version, 6)
  assert.equal(s.plots.length, 40)
  assert.equal(new Set(s.plots.map((t) => t.farm)).size, 2)
  assert.equal(
    s.plots.reduce((n, t) => n + t.produce, 0),
    13 + stored,
  )
  assert.ok(s.plots.every((t) => t.w === 1 && t.h === 1 && t.growth <= cropTime(t)))
  assert.ok(!s.zones.some((z) => z.plant))
  assert.ok(!s.plants["11,11"])
  assert.deepEqual(s.hours, old.hours)
  assert.deepEqual(decode(s), s)
})
test("El hambre urgente interrumpe el trabajo y el desfase cambia la jornada de cada persona", () => {
  const g = game(),
    s = g.s,
    p = s.people[0],
    q = add(g)
  s.hours.fill("work")
  g.designate({ x: 4, y: 3 })
  g.tick()
  assert.equal(p.job?.action, "collect")
  p.hunger = 89
  for (let i = 0; i < 120 && p.hunger >= 80; i++) g.tick()
  assert.ok(p.hunger < 80 && s.eaten > 0)
  const hours = fresh("Valle").hours
  p.traits.vigor = 1
  q.traits.vigor = 0
  assert.notEqual(phase(p, (day * 22) / 24, hours), phase(q, (day * 22) / 24, hours))
})
test("La migración libera la plantación en curso y preserva tanto el árbol plantado como la tala parcial", () => {
  const g = game(),
    s = g.s,
    mill = build(g, "mill")
  const p = add(g)
  const zone = s.next++
  s.zones.push({ x: 1, y: 0, end: { x: 2, y: 0 }, id: zone, mill: mill.id, plant: true })
  s.plants["1,0"] = { x: 1, y: 0, planted: 0, work: 12, zone, id: s.next++ }
  s.plants["2,0"] = { x: 2, y: 0, planted: null, work: 3, zone, id: s.next++ }
  p.job = {
    action: "plant",
    item: "wood",
    progress: 3,
    amount: 0,
    duration: 12,
    source: 0,
    target: s.plants["2,0"].id,
    route: [],
  }
  assert.ok(g.designate({ x: -4, y: -2 }))
  s.orders[0].progress = 17
  s.people[0].job = { ...p.job, action: "collect", target: s.orders[0].id, progress: 17, duration: 34 }
  const restored = decode({ ...s, version: 5 })
  assert.equal(restored.plants["1,0"].planted, 0)
  assert.equal(restored.plants["1,0"].zone, 0)
  assert.equal(restored.plants["2,0"], undefined)
  assert.equal(restored.people[1].job, null)
  assert.equal(restored.orders[0].progress, 25)
  assert.equal(restored.people[0].job?.progress, 25)
  assert.equal(restored.people[0].job?.duration, 50)
  assert.deepEqual(decode(restored), restored)
})
test("La evolución de una relación conserva recuerdos, fricciones y distancia tras cargar", () => {
  const g = game(),
    s = g.s,
    a = s.people[0],
    b = add(g)
  a.traits.social = a.traits.duty = a.traits.curiosity = 0
  b.traits.social = b.traits.duty = b.traits.curiosity = 1
  for (let i = 0; i < 50; i++) {
    s.clock += 31
    encounter(s, a, b, 8)
  }
  assert.equal(relationship(s, a, b), "strained")
  assert.ok(a.memories.some((m) => m.kind === "clash"))
  const saved = decode(s)
  assert.deepEqual(saved, s)
  saved.clock += day * 6
  socialDay(saved)
  assert.ok(saved.people[0].affinity[b.id] > a.affinity[b.id])
})
test("Sin agricultores ni comida un adulto puede retirar una cosecha de emergencia", () => {
  const g = game(),
    s = g.s,
    f = build(g, "field")
  const t = g.plot({ x: 0, y: 0 }, { x: 0, y: 0 }, f.id)
  assert.ok(t)
  s.stores[0].stock.food = 0
  s.people[0].hunger = 85
  s.hours.fill("free")
  t.crop = "ripe"
  t.growth = cropTime(t)
  for (let i = 0; i < 250 && !s.eaten; i++) g.tick()
  assert.equal(s.harvested, forecast(t))
  assert.ok(s.eaten > 0)
  assert.equal(reserve(s).food + s.eaten, s.harvested)
})
