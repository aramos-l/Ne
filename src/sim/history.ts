import { generations as cfg, dailyFood } from "./content"
import type { Person, State } from "./model"
export const stage = (p: Person) =>
  p.age < cfg.baby
    ? "baby"
    : p.age < cfg.teen
      ? "child"
      : p.age < cfg.adult
        ? "teen"
        : p.age < cfg.elder
          ? "adult"
          : "elder"
export const adult = (p: Person) => p.age >= cfg.adult
export const portions = (p: Person) => (p.age < cfg.teen ? 1 : dailyFood)
export const consumption = (s: State) => s.people.reduce((sum, p) => sum + portions(p), 0)
export const personById = (s: State, id: number) =>
  s.people.find((p) => p.id === id) ?? s.departed.find((p) => p.id === id)
export function record(s: State, key: State["events"][number]["key"], ...participants: Person[]) {
  s.events.unshift({
    clock: s.clock,
    key,
    actors: participants.map((p) => p.id),
    detail: participants.map((p) => p.name).join(" · "),
  })
}
export function remember(
  s: State,
  p: Person,
  other: number,
  kind: Person["memories"][number]["kind"],
  value: number,
) {
  p.mood = Math.min(20, Math.max(-20, p.mood + value))
  p.memories.unshift({ clock: s.clock, other, kind })
  p.memories.length = Math.min(8, p.memories.length)
}
export function kin(s: State, p: Person, q: Person) {
  if (p.id === q.id || p.guardian === q.id || q.guardian === p.id || (p.family && p.family === q.family))
    return true
  const line = (a: Person) => {
    const set = new Set([a.id])
    for (const id of set) for (const parent of personById(s, id)?.parents ?? []) set.add(parent)
    return set
  }
  const left = line(p)
  return [...line(q)].some((id) => left.has(id))
}
