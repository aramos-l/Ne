import { day, laborRate, learningBonus, plans, routine, step, trades } from "./content"
import { reserve } from "./economy"
import { dist, type Job, type Person, type State, type Trade } from "./model"
import { hash, seedOf } from "./noise"

export function profile(seed: string, id: number) {
  const h = seedOf(seed)
  const value = (i: number) => 0.12 + 0.76 * hash(id, i, h)
  const talent = (i: number) => value(i) * 0.27
  return {
    traits: { industry: value(1), social: value(2), curiosity: value(3), duty: value(4), vigor: value(5) },
    skills: { wood: talent(6), gather: talent(7), build: talent(8), farm: talent(9), transport: talent(10) },
    leisure: 50,
    strain: 0,
    sated: 0,
    affinity: {},
    lastWork: { gather: 0, build: 0, farm: 0, transport: 0 },
  }
}
export const hour = (clock: number) => (8 + (clock * 24) / day) % 24
export function schedule(p: Person) {
  const t = p.traits,
    shift = (0.5 - t.vigor) * 0.85
  return {
    wake: routine.wake + shift,
    start: routine.start + (0.5 - t.industry) * 0.8 + shift * 0.3,
    lunch: routine.lunch + (0.5 - t.duty) * 0.65,
    resume: routine.resume + (0.5 - t.industry) * 0.6,
    end: routine.end + (t.industry - 0.5) * 1.3,
    bed: routine.bed + (t.social - 0.5) * 0.8 + shift * 0.6,
  }
}
export function phase(p: Person, clock: number) {
  const h = hour(clock),
    time = schedule(p)
  if (h >= time.bed || h < time.wake) return "sleep"
  if (h < time.start) return "morning"
  if (h < time.lunch || (h >= time.resume && h < time.end)) return "work"
  return h < time.resume ? "lunch" : "evening"
}
export const wakeDelay = (p: Person, clock: number) =>
  phase(p, clock) === "sleep" || hour(clock) >= schedule(p).bed - 0.25
    ? (((schedule(p).wake - hour(clock) + 24) % 24) * day) / 24
    : 20
export function wellbeing(p: Person) {
  const friends = Math.min(1, Object.values(p.affinity).reduce((a, b) => a + b, 0) / 45)
  return Math.round(
    100 -
      0.28 * p.hunger -
      0.23 * (100 - p.energy) -
      (p.home ? 0 : 12) -
      0.13 * (100 - p.leisure) -
      0.13 * p.strain -
      (1 - friends) * 11 * p.traits.social,
  )
}
export function skill(j: Job): keyof Person["skills"] | undefined {
  switch (j.action) {
    case "plant":
    case "saw":
      return "wood"
    case "collect":
      return j.item === "wood" ? "wood" : "gather"
    case "build":
    case "road":
    case "dismantle":
      return "build"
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
export const relaxing = (j: Job) => ["walk", "visit", "homeTime", "chat", "shore"].includes(j.action)
export function practice(p: Person, j: Job) {
  const k = skill(j)
  if (!k) return step
  const speed = 1 + learningBonus * p.skills[k]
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
    } else if (b.kind === "field" && b.crop !== "grow") {
      near("farm", (b.crop === "ripe" || b.produce ? 10 : 7) + (food < s.people.length * 3 ? 3 : 0), d)
    }
  }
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
