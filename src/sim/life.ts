import {
  day,
  defaultHours,
  generations,
  laborRate,
  learningBonus,
  type Period,
  plans,
  step,
  trades,
} from "./content"
import { reserve } from "./economy"
import { dist, type Job, type Person, type State, type Trade } from "./model"
import { hash, seedOf } from "./noise"

export function profile(seed: string, id: number) {
  const h = seedOf(seed)
  const value = (i: number) => 0.12 + 0.76 * hash(id, i, h)
  const talent = (i: number) => value(i) * 0.27
  return {
    traits: { industry: value(1), social: value(2), curiosity: value(3), duty: value(4), vigor: value(5) },
    skills: {
      wood: talent(6),
      stone: talent(11),
      gather: talent(7),
      build: talent(8),
      farm: talent(9),
      transport: talent(10),
    },
    leisure: 50,
    strain: 0,
    sated: 0,
    affinity: {},
    contacts: {},
    memories: [],
    parents: [],
    guardian: 0,
    partner: 0,
    family: 0,
    progressAge: 0,
    independent: false,
    crowded: false,
    mood: 0,
    lastWork: { gather: 0, build: 0, farm: 0, transport: 0 },
  }
}
export const hour = (clock: number) => (8 + (clock * 24) / day) % 24
const defaults = defaultHours()
function localHour(p: Person, clock: number, hours: Period[]) {
  const h = hour(clock),
    boundary = Math.round(h),
    next = hours[boundary % 24],
    before = hours[(boundary + 23) % 24]
  const offset = shift(p, before, next)
  return (boundary + (h < boundary + offset ? -1 : 0) + 24) % 24
}
export function shift(p: Person, before: Period, next: Period) {
  const t = p.traits
  return Math.max(
    -0.49,
    Math.min(
      0.49,
      before === "sleep"
        ? (0.5 - t.vigor) * 0.85
        : next === "sleep"
          ? (t.social - 0.5) * 0.8 + (0.5 - t.vigor) * 0.51
          : next === "work"
            ? (0.5 - t.industry) * 0.65
            : next === "meal"
              ? (0.5 - t.duty) * 0.65
              : (t.industry - 0.5) * 1.25,
    ),
  )
}
export function phase(p: Person, clock: number, hours: Period[] = defaults) {
  const h = localHour(p, clock, hours),
    period = hours[h]
  if (period === "meal") return h < 10 ? "morning" : "lunch"
  return period === "free" ? "evening" : period
}
export function wakeDelay(p: Person, clock: number, hours: Period[] = defaults) {
  if (phase(p, clock, hours) !== "sleep" && phase(p, clock + 3, hours) !== "sleep") return 20
  for (let i = 0; i <= 24; i++) {
    const h = (Math.floor(hour(clock)) + i) % 24
    if (hours[h] !== "sleep" && hours[(h + 23) % 24] === "sleep") {
      const delay = ((i + shift(p, "sleep", hours[h]) - (hour(clock) % 1)) * day) / 24
      if (delay > 0) return delay
    }
  }
  return day
}
export function wellbeing(p: Person) {
  const friends = Math.min(1, Object.values(p.affinity).reduce((a, b) => a + Math.max(0, b), 0) / 45)
  return Math.max(
    0,
    Math.min(
      100,
      Math.round(
        100 +
          p.mood -
          (p.crowded ? 6 : 0) -
          0.28 * p.hunger -
          0.23 * (100 - p.energy) -
          (p.home ? 0 : 12) -
          0.13 * (100 - p.leisure) -
          0.13 * p.strain -
          (1 - friends) * 11 * p.traits.social,
      ),
    ),
  )
}
export function skill(j: Job): keyof Person["skills"] | undefined {
  switch (j.action) {
    case "plant":
    case "saw":
      return "wood"
    case "collect":
      return j.item === "food" ? "gather" : j.item
    case "build":
    case "road":
    case "dismantle":
      return "build"
    case "tend":
    case "sow":
    case "prepare":
    case "reap":
      return "farm"
    case "deliver":
    case "fetch":
    case "pickup":
    case "recover":
    case "unload":
    case "carryCrop":
      return "transport"
  }
}
export const relaxing = (j: Job) =>
  ["walk", "play", "observe", "visit", "homeTime", "chat", "shore"].includes(j.action)
export function practice(p: Person, j: Job, specialized = false) {
  const k = skill(j)
  if (!k) return step
  const speed =
    (specialized ? 1 : 1 + learningBonus * p.skills[k]) *
    Math.max(0.66, 1 - Math.max(0, p.age - generations.elder) * 0.012)
  p.skills[k] = Math.min(1, p.skills[k] + (step * (1 - p.skills[k])) / (day * 5))
  // Handling is distinct from travel and retains its own short duration.
  return step * speed * (k === "transport" ? 1 : laborRate) * (p.hunger >= 85 ? 0.76 : 1)
}
export function workOrder(s: State, p: Person): Trade[] {
  const food = reserve(s).food
  const scores = { gather: 0, build: 0, farm: 0, transport: 0 }
  const near = (t: Trade, priority: number, d: number) => {
    scores[t] = Math.max(scores[t], priority - Math.min(2, d * 0.12))
  }
  for (const b of s.sites) {
    const d = dist(p, b)
    if (b.demolition !== null) near("build", 10, d)
    else if (!b.finished) {
      const spec = plans[b.kind]
      near(
        b.delivered.wood < spec.wood || b.delivered.stone < spec.stone ? "transport" : "build",
        8 + p.traits.duty,
        d,
      )
    }
  }
  for (const t of s.plots)
    if (t.farm === p.workplace)
      near(
        "farm",
        (t.crop === "ripe" || t.produce ? 10 : 7) + (food < s.people.length * 3 ? 3 : 0),
        dist(p, t),
      )
  for (const o of s.orders) near("gather", o.auto ? 5 : 7 + p.traits.curiosity, dist(p, o))
  if (Object.values(s.roads).some((t) => t.remove || !t.done)) scores.build = Math.max(scores.build, 6)
  scores.gather = Math.max(scores.gather, 4 + p.traits.curiosity)
  scores.transport = Math.max(scores.transport, 5 + p.traits.duty)
  for (const t of trades) {
    const aptitude = t === "gather" ? Math.max(p.skills.gather, p.skills.wood) : p.skills[t]
    scores[t] += aptitude * 3 + Math.min(8, ((s.clock - p.lastWork[t]) / day) * 1.6)
  }
  return [...trades].sort((a, b) => scores[b] - scores[a])
}
