import assert from "node:assert/strict"
import { assign } from "../src/sim/production"
import type { Game } from "../src/sim/settlement"
export function starter(g: Game, limit = 12) {
  for (let x = -5; x <= 5; x++)
    for (let y = -4; y <= 4; y++)
      if (g.world.item({ x, y }) === "wood" && limit > 0 && g.designate({ x, y })) limit--
}
export function farm(g: Game, rows = 2) {
  const b = g.s.sites.find((a) => a.kind === "field" && a.finished)
  assert.ok(b)
  const t = g.plot({ x: 0, y: 1 }, { x: 2, y: rows }, b.id)
  assert.ok(t)
  assert.ok(assign(g.s, g.s.people[0].id, b.id))
  return t
}
