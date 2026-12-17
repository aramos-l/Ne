import {
  beds,
  dailyFood,
  day,
  goods,
  growth,
  pantryDays,
  salvageRate,
  storeLimit,
  yieldPerField,
} from "./content"
import { type Good, key, type Site, type State, type Stock } from "./model"

export type Deposit = State["stores"][number]
export const used = (stock: Stock) => stock.wood + stock.stone + stock.food
export const residents = (s: State, b: Site) => s.people.filter((p) => p.home === b.id)
// Keep space for food already present if a demolition is called off after a move.
export const pantrySize = (s: State, b: Site) =>
  Math.max(b.pantry, residents(s, b).length * dailyFood * pantryDays)
export const warehouse = (s: State, t: Deposit) =>
  s.sites.find((b) => b.kind === "store" && b.finished && key(b) === key(t))
export const salvage = (b: Site) => ({
  wood: Math.floor(b.delivered.wood * salvageRate),
  stone: Math.floor(b.delivered.stone * salvageRate),
  food: 0,
})
export function assignHomes(s: State) {
  const homes = s.sites.filter((b) => b.kind === "hut" && b.finished && b.demolition === null)
  for (const p of s.people)
    if (!homes.some((b) => b.id === p.home)) {
      p.home = 0
      p.indoors = false
    }
  for (const p of s.people)
    if (!p.home) {
      const house = homes.find((b) => residents(s, b).length < beds)
      if (house) {
        p.home = house.id
        if (p.rest) p.rest = 0
      }
    }
}
export function reserve(s: State) {
  const total = { wood: 0, stone: 0, food: 0 }
  for (const store of s.stores) for (const g of goods) total[g] += store.stock[g]
  for (const b of s.sites) {
    total.food += b.pantry + b.produce
    total.wood += b.output
  }
  return total
}
export const availableDays = (s: State) =>
  (reserve(s).food + s.people.reduce((sum, p) => sum + p.bag.food, 0)) / (dailyFood * s.people.length)
export function freeStock(s: State, t: Deposit, item: Good) {
  let amount = t.stock[item]
  for (const { job } of s.people) if (job?.source === t.id && job.item === item) amount -= job.amount
  return amount
}
export function room(s: State, t: Deposit, item: Good) {
  if (t.id === 2) return Infinity
  const b = warehouse(s, t)
  if (!b || b.demolition !== null || b.refused.includes(item)) return 0
  let space = storeLimit - used(t.stock)
  for (const { job } of s.people) if (job?.action === "unload" && job.target === t.id) space -= job.amount
  return Math.max(0, space)
}

export function migration(s: State) {
  const n = s.people.length
  const active = s.sites.filter((b) => b.finished && b.demolition === null)
  if (active.filter((b) => b.kind === "hut").length * beds <= n) return "housing"
  if (s.people.some((p) => p.job?.action === "arrive" || p.hunger >= 80 || p.energy < 10)) return "welfare"
  if (reserve(s).food < (n === 1 ? 2 : (n + 1) * dailyFood)) return "food"
  if (n > 1) {
    const growing = active.filter(
      (b) => b.kind === "field" && (b.crop === "grow" || b.crop === "ripe"),
    ).length
    if ((growing * yieldPerField * day) / growth < dailyFood * n) return "farm"
    if (!active.some((b) => b.kind === "store" || b.kind === "fire")) return "prosperity"
  }
  return "welcome"
}
export const arrivalTime = (s: State) => (s.people.length === 1 ? 22 : day * 0.75)
