import { beds, goods, immigration, pantryDays, salvageRate, storeLimit } from "./content"
import { consumption, portions } from "./history"
import { homes, occupancy, residents } from "./households"

export { assignHomes, residents } from "./households"

import { type Good, key, type Site, type State, type Stock } from "./model"

export type Deposit = State["stores"][number]
export const used = (stock: Stock) => stock.wood + stock.stone + stock.food

// Keep space for food already present if a demolition is called off after a move.
export const pantrySize = (s: State, b: Site) =>
  Math.max(b.pantry, residents(s, b).reduce((n, p) => n + portions(p), 0) * pantryDays)
export const warehouse = (s: State, t: Deposit) =>
  s.sites.find((b) => b.kind === "store" && b.finished && key(b) === key(t))
export const salvage = (b: Site) => ({
  wood: Math.floor(b.delivered.wood * salvageRate),
  stone: Math.floor(b.delivered.stone * salvageRate),
  food: 0,
})
export function reserve(s: State) {
  const total = { wood: 0, stone: 0, food: 0 }
  for (const store of s.stores) for (const g of goods) total[g] += store.stock[g]
  for (const b of s.sites) {
    total.food += b.pantry
    total.wood += b.output
  }
  for (const plot of s.plots) total.food += plot.produce
  return total
}
export const availableDays = (s: State) =>
  (reserve(s).food + s.people.reduce((sum, p) => sum + p.bag.food, 0)) / Math.max(1, consumption(s))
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

export const housing = (s: State) =>
  beds * s.sites.filter((b) => b.kind === "hut" && b.finished && b.demolition === null).length
export function migration(s: State) {
  if (!homes(s).some((b) => occupancy(s, b).free)) return "housing"
  return s.people.some((p) => p.job?.action === "arrive") ? "arriving" : "welcome"
}
export const arrivalTime = (s: State) => (s.people.length === 1 ? immigration.first : immigration.interval)
