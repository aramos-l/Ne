import { beds, generations as cfg } from "./content"
import { adult, kin, record, remember } from "./history"
import type { Person, Site, State } from "./model"
export const homes = (s: State) =>
  s.sites.filter((b) => b.kind === "hut" && b.finished && b.demolition === null)
export const residents = (s: State, b: Site) => s.people.filter((p) => p.home === b.id)
export function occupancy(s: State, b: Site) {
  const all = residents(s, b),
    adults = all.filter(adult),
    minors = all.filter((p) => !adult(p))
  const reserved = s.families.filter(
    (f) => f.due !== null && adults.some((p) => f.adults.includes(p.id)),
  ).length
  const crowded = adults.length > beds || minors.length + reserved > cfg.childBeds
  return { adults, minors, reserved, crowded, free: crowded ? 0 : Math.max(0, beds - adults.length) }
}
export function move(s: State, p: Person, id: number) {
  const old = p.home
  if (old === id) return
  p.home = id
  p.indoors = false
  p.rest = 0
  if (p.job && ["return", "homeTime", "stock", "supply"].includes(p.job.action)) p.job = null
  if (id && old) {
    record(s, "move", p)
    remember(s, p, 0, "home", 1)
  }
}
export function assignHomes(s: State) {
  const huts = homes(s)
  for (const p of s.people) if (p.home && !huts.some((b) => b.id === p.home)) move(s, p, 0)
  // Rehouse intact groups before allocating individual vacancies.
  for (const f of s.families) {
    const pair = s.people.filter((a) => f.adults.includes(a.id))
    if (pair.length !== 2 || pair.some((a) => a.home) || f.settled === null) continue
    const empty = huts.find((b) => !residents(s, b).length)
    if (empty) for (const a of pair) move(s, a, empty.id)
    else f.settled = null
  }
  for (const p of s.people.filter(adult)) {
    if (p.home && !p.independent) continue
    if (p.home && p.partner && s.families.some((f) => f.id === p.family && f.settled !== null)) continue
    const dest = huts.find((b) => b.id !== p.home && occupancy(s, b).free)
    if (dest) {
      move(s, p, dest.id)
      p.independent = false
    }
  }
  for (const p of s.people.filter((a) => !adult(a))) {
    const adults = s.people.filter(adult)
    const parents = adults.filter((a) => p.parents.includes(a.id))
    let carer = parents.find((a) => a.home && a.home === p.home) ?? parents.find((a) => a.home) ?? parents[0]
    if (!carer) {
      const score = (a: Person) =>
        Number(!!a.home) * 20 +
        Number(kin(s, p, a)) * 4 +
        Number(a.id === p.guardian) * 8 -
        (a.home &&
        a.home !== p.home &&
        huts.some(
          (b) => b.id === a.home && occupancy(s, b).minors.length + occupancy(s, b).reserved >= cfg.childBeds,
        )
          ? 40
          : 0)
      carer = adults.sort((a, b) => score(b) - score(a))[0]
    }
    p.guardian = carer?.id ?? 0
    if (carer) {
      p.family = carer.family
      move(s, p, carer.home)
    } else {
      p.family = 0
      if (!p.home && huts.length) move(s, p, huts[0].id)
    }
  }
  for (const p of s.people) p.crowded = false
  for (const h of huts) if (occupancy(s, h).crowded) for (const p of residents(s, h)) p.crowded = true
}
// Compute the complete exchange before changing any address.
export function cohabit(s: State, p: Person, q: Person) {
  if (p.home && p.home === q.home) {
    if (s.people.filter((a) => adult(a) && a.home === p.home).length <= beds)
      p.independent = q.independent = false
    return true
  }
  const huts = homes(s)
  const minors = (a: Person) => s.people.filter((t) => !adult(t) && t.guardian === a.id)
  const kids = [...minors(p), ...minors(q)]
  if (kids.length > cfg.childBeds) return false
  const settle = (id: number) => {
    for (const a of [p, q, ...kids]) {
      move(s, a, id)
      a.independent = false
    }
    return true
  }
  for (const a of [p, q]) {
    const h = huts.find((h) => h.id === a.home)
    if (h && occupancy(s, h).free && occupancy(s, h).minors.every((k) => kids.includes(k)))
      return settle(h.id)
  }
  const empty = huts.find((h) => !residents(s, h).length)
  if (empty) return settle(empty.id)
  for (const [a, b] of [
    [p, q],
    [q, p],
  ]) {
    const h = huts.find((h) => h.id === a.home)
    if (!h || !b.home || occupancy(s, h).crowded || occupancy(s, h).minors.some((k) => !kids.includes(k)))
      continue
    const displaced = occupancy(s, h).adults.filter((t) => t !== a)
    if (displaced.length !== 1 || minors(displaced[0]).length) continue
    if (displaced[0].partner && !s.people.some((t) => t.id === displaced[0].partner && t.home === b.home))
      continue
    const other = huts.find((t) => t.id === b.home)
    if (!other || occupancy(s, other).crowded) continue
    move(s, displaced[0], other.id)
    return settle(h.id)
  }
  return false
}
