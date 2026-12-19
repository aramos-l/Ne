import { empty, names } from "./content"
import { profile } from "./life"
import type { Person, Pos, State } from "./model"
import { seedOf } from "./noise"
export function newPerson(id: number, seed: string, p: Pos): Person {
  const look = (Math.abs(seedOf(seed)) + id * 5) % names.length
  return {
    ...p,
    id,
    name: names[look],
    look,
    age: 21 + look,
    ...profile(seed, id),
    job: null,
    bag: empty(),
    hunger: 10,
    energy: 95,
    home: 0,
    raw: 0,
    workplace: 0,

    indoors: false,
    rest: 0,
    idle: 0,
  }
}
const extraNames = [
  "Alda",
  "Ivo",
  "Greta",
  "Einar",
  "Ada",
  "Nara",
  "Borin",
  "Aina",
  "Ona",
  "Erik",
  "Iris",
  "Jana",
  "Leo",
  "Vega",
  "Nela",
  "Alba",
  "Ruy",
  "Dalia",
  "Nilo",
  "Maia",
  "Biel",
  "Sira",
  "Olmo",
  "Mara",
  "Ciro",
  "Alma",
]
export function createResident(s: State, point: Pos) {
  const p = newPerson(s.next, s.seed, point)
  const taken = new Set([...s.people, ...s.departed].map((a) => a.name))
  for (let k = 0; k < names.length && taken.has(names[p.look]); k++) p.look = (p.look + 1) % names.length
  const base = names[p.look]
  p.name = taken.has(base) ? (extraNames.find((n) => !taken.has(n)) ?? base) : base
  for (let n = 2; taken.has(p.name); n++) p.name = `${base} ${n}`
  return p
}
