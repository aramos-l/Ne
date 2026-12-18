import assert from "node:assert/strict"
import { test } from "node:test"
import { decode } from "../src/save"
import { fresh, Game } from "../src/sim/settlement"
import { starter } from "./scenario"

test("JSON conserva identidades, reservas, rutas y trabajos en curso durante la partida completa", () => {
  const g = new Game(fresh("Valle"))
  starter(g)
  g.place("hut", { x: 1, y: -1 })
  g.place("field", { x: -1, y: 2 })
  g.place("store", { x: -2, y: -2 })
  g.place("fire", { x: 0, y: -2 })
  let restored = new Game(decode(g.s))
  for (let i = 0; i < 36000; i++) {
    g.tick()
    restored.tick()
    if (i % 71 === 0) {
      assert.deepEqual(restored.s, g.s)
      restored = new Game(decode(JSON.parse(JSON.stringify(restored.s))))
    }
  }
  assert.equal(restored.s.people.length, 2)
  assert.ok(restored.s.sites.every((b) => b.finished))
  assert.deepEqual(g.s, restored.s)
})
test("Se rechazan versiones desconocidas, inventarios negativos, duplicados, órdenes falsas y terrenos inválidos", () => {
  const s = fresh("Ne")
  assert.throws(() => decode({ ...s, version: 6 }))
  assert.throws(() => decode({ ...s, people: [...s.people, ...s.people] }))
  assert.throws(() => decode({ ...s, cleared: { "0,0": "stone" } }))
  assert.throws(() => decode({ ...s, orders: [{ x: 0, y: 0, id: 3, item: "wood" }], next: 4 }))
  s.stores[0].stock.food = -1
  assert.throws(() => decode(s))
})
