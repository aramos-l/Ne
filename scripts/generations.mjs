// Escenario de carga. El escenario inicial prepara dos áreas despejadas.
// Después solo se amplía la aldea y se cubren vacantes, como haría el jugador.
import assert from "node:assert/strict"
import { readFileSync, writeFileSync } from "node:fs"
import { decode } from "../src/save.ts"
import { day, goods, step } from "../src/sim/content.ts"
import { adult, personById } from "../src/sim/history.ts"
import { assign } from "../src/sim/production.ts"
import { Game, reserve } from "../src/sim/settlement.ts"

const s = decode(JSON.parse(readFileSync("tests/fixtures/v0.2.1.json"))),
  g = new Game(s)
for (const [id, x0, y0] of [
  [13, -9, 2],
  [25, -5, -9],
]) {
  for (let x = x0; x < x0 + 9; x++)
    for (let y = y0; y < y0 + 7; y++) {
      const item = g.world.item({ x, y })
      if (item) s.cleared[`${x},${y}`] = item
    }
  assert.ok(g.plot({ x: x0, y: y0 }, { x: x0 + 8, y: y0 + 6 }, id, s.plots.find((t) => t.farm === id).id))
}
const start = performance.now(),
  days = Number(process.argv[2] || 620)
let peak = 0,
  low = Infinity,
  largest = 0
for (let d = 0; d < days; d++) {
  if ([127, 155].includes(d)) {
    const built = [
      { x: 3, y: 5 },
      { x: 5, y: -1 },
      { x: 6, y: 3 },
      { x: -7, y: -1 },
    ].some((pos) => g.place("hut", pos))
    assert.ok(built)
  }
  for (const b of s.sites.filter((t) => t.kind === "field")) {
    while (s.people.filter((a) => a.workplace === b.id).length < 3) {
      const p = s.people.find((a) => !a.workplace && adult(a))
      if (!p || !assign(s, p.id, b.id)) break
    }
  }
  for (let i = 0; i < day / step; i++) g.tick()
  const held = reserve(s)
  for (const k of goods) {
    const total =
      held[k] +
      s.people.reduce((n, p) => n + p.bag[k] + (k === "wood" ? p.raw : 0), 0) +
      s.sites.reduce((n, b) => n + b.delivered[k], 0)
    assert.equal(
      total + (k === "wood" ? s.stores.reduce((n, t) => n + (t.logs ?? 0), 0) : 0),
      s.gathered[k] + (k === "food" ? s.harvested - s.eaten : 0),
      `${k} día ${d + 1}`,
    )
  }
  peak = Math.max(peak, ...s.people.map((p) => p.hunger))
  low = Math.min(low, held.food)
  largest = Math.max(largest, s.people.length)
  if (d % 50 === 0) console.log(d + 1, s.people.length, s.families.length, s.departed.length, held.food)
  assert.deepEqual(decode(s), s)
}
const depth = (p) => 1 + Math.max(0, ...p.parents.map((id) => depth(personById(s, id))))
const levels = Math.max(...[...s.people, ...s.departed].map(depth))
console.log({
  days,
  ms: Math.round(performance.now() - start),
  low,
  peak,
  largest,
  levels,
  births: s.events.filter((e) => e.key === "birth").length,
  deaths: s.departed.length,
  population: s.people.length,
  houses: s.sites.filter((b) => b.finished && b.kind === "hut").length,
})
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify({ ...s, speed: 0 }))
if (days >= 620) assert.ok(levels >= 3 && s.departed.length && s.people.length)
