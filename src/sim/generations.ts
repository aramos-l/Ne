import { arable } from "./agriculture"
import { generations as cfg, day, empty, goods } from "./content"
import { deliverChild, familyDay } from "./families"
import { adult, record, remember } from "./history"
import { assignHomes } from "./households"
import { key, type Person, round, type State } from "./model"
import { perimeter } from "./navigation"
import { hash, seedOf } from "./noise"
import { encounter, socialDay } from "./relationships"
import type { World } from "./world"
export const lifespan = (s: State, p: Person) =>
  cfg.lifespan + Math.floor(hash(p.id, seedOf(s.seed), 56) * cfg.variation)
export function die(world: World, p: Person) {
  const s = world.state
  if (!s.people.includes(p)) return
  if (p.raw || goods.some((g) => p.bag[g])) {
    // Keep unprocessed logs in a recoverable bundle, never mint prepared wood.
    const origin = round(p)
    let where = origin
    for (let r = 1; r < 24 && !arable(world, where); r++) {
      where =
        perimeter({ x: origin.x - r, y: origin.y - r }, 2 * r + 1, 2 * r + 1).find((t) => arable(world, t)) ??
        origin
    }
    s.stores.push({ ...where, id: s.next++, stock: { ...p.bag }, logs: p.raw })
    p.bag = empty()
    p.raw = 0
  }
  s.people = s.people.filter((a) => a !== p)
  for (const a of s.people) {
    if ((a.job?.action === "chat" || a.job?.action === "observe") && a.job.target === p.id) a.job = null
    if (
      a.partner === p.id ||
      p.parents.includes(a.id) ||
      a.parents.includes(p.id) ||
      a.guardian === p.id ||
      a.affinity[p.id] > 42
    )
      remember(s, a, p.id, "loss", -12)
    if (a.partner === p.id) a.partner = 0
  }
  const f = s.families.find((t) => t.id === p.family)
  if (f) {
    f.adults = f.adults.filter((id) => id !== p.id)
    if (!f.adults.length) s.families = s.families.filter((a) => a !== f)
  }
  p.job = null
  p.indoors = false
  p.rest = 0
  p.workplace = 0
  s.departed.push({ ...p, died: s.clock })
  record(s, "death", p)
  assignHomes(s)
}
export function advanceSociety(world: World) {
  const s = world.state
  const daily = Math.round(s.clock) % day === 0
  for (const p of [...s.people]) {
    if (++p.progressAge >= cfg.year) {
      p.progressAge -= cfg.year
      p.age++
      if (p.age === cfg.adult) {
        p.guardian = 0
        p.family = 0
        p.independent = true
        record(s, "adult", p)
        remember(s, p, 0, "adult", 5)
        assignHomes(s)
      }
      if (p.age >= lifespan(s, p)) {
        die(world, p)
        continue
      }
    }
    if (daily && !adult(p)) {
      const k = hash(p.id, Math.floor(s.clock / day), 42)
      p.traits.curiosity = Math.min(0.95, Math.max(0.05, p.traits.curiosity + (k - 0.5) * 0.032))
      p.traits.social = Math.min(
        0.95,
        Math.max(0.05, p.traits.social + (Object.keys(p.contacts).length ? 1 : -1) * 0.001),
      )
    }
  }
  if (Math.round(s.clock) % 30 === 0)
    for (const [i, p] of s.people.entries()) {
      if (!p.job || p.job.route.length) continue
      for (const q of s.people.slice(i + 1))
        if (
          q.job &&
          !q.job.route.length &&
          key(p) !== key(q) &&
          p.job.target === q.job.target &&
          ["visit", "homeTime"].includes(p.job.action) &&
          p.job.action === q.job.action
        )
          encounter(s, p, q, 2)
    }
  if (daily) {
    for (const f of [...s.families])
      if (f.due === null && f.adults.length < 2 && !s.people.some((p) => !adult(p) && p.family === f.id)) {
        for (const a of s.people) if (a.family === f.id) a.family = 0
        s.families = s.families.filter((t) => t !== f)
      }
    assignHomes(s)
    socialDay(s)
    familyDay(s)
  }
  for (const f of s.families) if (f.due !== null) deliverChild(world, f)
}
