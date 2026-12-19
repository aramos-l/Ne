import { generations as cfg, day } from "./content"
import { adult, kin, record, remember } from "./history"
import { dist, type Person, type State } from "./model"
import { hash } from "./noise"
export function compatibility(a: Person, b: Person) {
  const t = a.traits,
    u = b.traits
  return (
    1 - (Math.abs(t.social - u.social) + Math.abs(t.duty - u.duty) + Math.abs(t.curiosity - u.curiosity)) / 3
  )
}
export function relationship(s: State, p: Person, q: Person) {
  if (p.partner === q.id) return "partner"
  if (kin(s, p, q)) return "relative"
  const level = p.affinity[q.id] ?? 0
  return level >= 70
    ? "close"
    : level >= 35
      ? "friend"
      : level <= -10
        ? "strained"
        : p.contacts[q.id] || level
          ? "known"
          : "stranger"
}
export function preference(a: Person, b: Person) {
  return (
    (a.affinity[b.id] ?? 0) +
    Number(a.partner === b.id || a.guardian === b.id || b.guardian === a.id) * 25 +
    Number(!adult(a) && !adult(b)) * 10 -
    dist(a, b) * 2
  )
}
export function encounter(s: State, a: Person, b: Person, weight: number) {
  const match = compatibility(a, b)
  const friction =
    hash(a.id + b.id, a.id * b.id, Math.floor(s.clock / 30)) <
    Math.max(0.025, (0.69 - match) * 0.65 + (a.strain + b.strain) / 1600)
  for (const [p, q] of [
    [a, b],
    [b, a],
  ]) {
    p.contacts[q.id] ??= { since: s.clock, last: s.clock, times: 0 }
    const log = p.contacts[q.id]
    log.times++
    log.last = s.clock
    const score = p.affinity[q.id] ?? 0
    const change = friction ? -1.35 * (1.3 - p.traits.duty * 0.6) : (0.45 + p.traits.social * 0.6) * match
    p.affinity[q.id] = Math.max(-100, Math.min(100, score + weight * change))
    if (weight >= 4) remember(s, p, q.id, friction ? "clash" : "joy", friction ? -2 : 1.5)
    if (!friction && (q.age >= cfg.elder || (!adult(p) && adult(q)))) {
      const skill = (Object.keys(q.skills) as (keyof Person["skills"])[]).sort(
        (a, b) => q.skills[b] - q.skills[a],
      )[0]
      const gain = Math.max(0, q.skills[skill] - p.skills[skill]) * 0.022
      p.skills[skill] += gain
      if (gain > 0.006 && weight >= 4) remember(s, p, q.id, "learn", 1)
    }
  }
}
export function socialDay(s: State) {
  const d = Math.floor(s.clock / day)
  for (const p of s.people) {
    for (const [id, c] of Object.entries(p.contacts))
      if (s.clock - c.last > day * 3 && p.affinity[id]) p.affinity[id] *= 0.988
    p.mood *= 0.77
  }
  for (const [i, p] of s.people.entries())
    for (const q of s.people.slice(i + 1)) {
      const sameHome = p.home && q.home === p.home
      const sameWork = p.workplace && p.workplace === q.workplace
      if (sameHome || sameWork) encounter(s, p, q, sameHome ? 2.7 : 1.3)
      const ready = (a: Person, b: Person) => {
        const c = a.contacts[b.id]
        return (
          adult(a) &&
          !a.partner &&
          !a.family &&
          a.mood > -9 &&
          c &&
          c.times >= 5 &&
          s.clock - c.since >= cfg.meetDays * day &&
          (a.affinity[b.id] ?? 0) >= cfg.mutual &&
          !a.memories.some((m) => m.kind === "loss" && s.clock - m.clock < cfg.grief * day)
        )
      }
      if (
        !ready(p, q) ||
        !ready(q, p) ||
        compatibility(p, q) < cfg.compatibility ||
        kin(s, p, q) ||
        hash(p.id, q.id, d) > cfg.pairChance
      )
        continue
      p.partner = q.id
      q.partner = p.id
      const id = s.next++
      p.family = q.family = id
      s.families.push({ id, adults: [p.id, q.id], since: s.clock, settled: null, due: null, next: 0 })
      remember(s, p, q.id, "pair", 7)
      remember(s, q, p.id, "pair", 7)
      record(s, "couple", p, q)
    }
}
