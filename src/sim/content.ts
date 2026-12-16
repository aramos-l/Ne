export const step = 0.1
export const day = 300
export const seasonDays = 4
export const speeds = [0, 1, 2, 5, 10] as const
export const goods = ["wood", "stone", "food"] as const
export const trades = ["gather", "build", "farm"] as const
export const kinds = ["fire", "hut", "store", "field"] as const
export const plans = {
  fire: { w: 1, h: 1, wood: 3, stone: 2, time: 12 },
  hut: { w: 2, h: 2, wood: 45, stone: 16, time: 135 },
  store: { w: 2, h: 2, wood: 10, stone: 4, time: 36 },
  field: { w: 3, h: 2, wood: 4, stone: 0, time: 14 },
}
export const harvest = {
  wood: { time: 44, amount: 5 },
  stone: { time: 36, amount: 4 },
  food: { time: 7, amount: 5 },
}
export const growth = day * 2
export const capacity = 5
export const priority = { gather: 2, build: 2, farm: 2 }
export const empty = () => ({ wood: 0, stone: 0, food: 0 })
export const names = [
  "Lía",
  "Elio",
  "Nora",
  "Ari",
  "Teo",
  "Inés",
  "Bruna",
  "Nico",
  "Luna",
  "Sol",
  "Nil",
  "Vera",
]
export const yieldPerField = 10
export const dailyFood = 2
export const pantryDays = 3
export const beds = 2
export const storeLimit = 100
export const salvageRate = 0.75
export const teardownTime = 20
