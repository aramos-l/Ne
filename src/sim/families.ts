import { generations as cfg, day } from "./content"
import { availableDays } from "./economy"
import { record, remember } from "./history"
import { cohabit, occupancy } from "./households"
import { wellbeing } from "./life"
import type { Family, State } from "./model"
import { open, perimeter } from "./navigation"
import { hash } from "./noise"
import { createResident } from "./resident"
import type { World } from "./world"

export function familyDay(s: State) {
  const d = Math.floor(s.clock / day)
  for (const f of s.families) {
    const [a, b] = f.adults.map((id) => s.people.find((p) => p.id === id))
    if (!a || !b) continue
    if (!cohabit(s, a, b)) {
      f.settled = null
      continue
    }
    if (f.settled === null) {
      f.settled = s.clock
      record(s, "family", a, b)
    }
    if (f.due !== null || s.clock < f.next || s.clock - f.settled < cfg.stability * day) continue
    const h = s.sites.find((t) => t.id === a.home)
    if (!h) continue
    const o = occupancy(s, h)
    if (o.crowded || o.minors.length + o.reserved >= cfg.childBeds || availableDays(s) < cfg.foodDays)
      continue
    if ([a, b].some((p) => p.age < cfg.fertileFrom || p.age >= cfg.fertileUntil || wellbeing(p) < 68))
      continue
    const bond = Math.min(a.affinity[b.id] ?? 0, b.affinity[a.id] ?? 0)
    const chance = (cfg.birthChance * (0.5 + (a.traits.social + b.traits.duty) / 2) * bond) / 80
    if (bond > 50 && hash(f.id, d, 94) < chance) f.due = s.clock + cfg.gestation * cfg.year
  }
}
export function deliverChild(world: World, f: Family) {
  const s = world.state
  if (f.due === null || f.due > s.clock) return
  const [a, other] = f.adults.map((id) => s.people.find((p) => p.id === id))
  const b = other ?? s.departed.find((t) => t.family === f.id && t.partner === a?.id)
  if (!a || !b) return
  const h = s.sites.find((t) => t.id === a.home && (!other || other.home === a.home))
  if (!h || occupancy(s, h).minors.length >= cfg.childBeds) return
  const point = perimeter(h, 2, 2).find((p) => open(world, p))
  if (!point) return
  const child = createResident(s, point)
  child.age = 0
  child.home = h.id
  child.guardian = a.id
  child.family = f.id
  child.parents = [a.id, b.id]
  for (const k of Object.keys(child.skills) as (keyof typeof child.skills)[]) child.skills[k] *= 0.1
  for (const k of Object.keys(child.traits) as (keyof typeof child.traits)[])
    child.traits[k] = 0.65 * child.traits[k] + 0.175 * (a.traits[k] + b.traits[k])
  for (const parent of [a, b]) {
    if (parent !== a && !other) continue
    parent.affinity[child.id] = 64
    child.affinity[parent.id] = 72
    remember(s, parent, child.id, "birth", 9)
  }
  for (const sibling of s.people.filter((p) => p.parents.includes(a.id)))
    remember(s, sibling, child.id, "birth", 4)
  s.next++
  s.people.push(child)
  f.due = null
  f.next = s.clock + cfg.year * (cfg.spacing + hash(f.id, child.id, 31))
  record(s, "birth", child, a, b)
}
