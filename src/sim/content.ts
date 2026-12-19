export const step = 0.1
export const day = 300
export const seasonDays = 4
export const speeds = [0, 1, 2, 5, 10] as const
export const goods = ["wood", "stone", "food"] as const
export const trades = ["gather", "build", "farm", "transport"] as const
export const kinds = ["fire", "hut", "store", "field", "mill", "quarry"] as const
export const plans = {
  quarry: { w: 2, h: 1, wood: 8, stone: 2, time: 28 },
  mill: { w: 2, h: 2, wood: 12, stone: 4, time: 42 },
  fire: { w: 1, h: 1, wood: 3, stone: 2, time: 12 },
  hut: { w: 2, h: 2, wood: 18, stone: 4, time: 135 },
  store: { w: 2, h: 2, wood: 10, stone: 4, time: 36 },
  field: { w: 1, h: 2, wood: 4, stone: 0, time: 14 },
}
export const harvest = {
  wood: { time: 64, amount: 4 },
  stone: { time: 36, amount: 4 },
  food: { time: 7, amount: 5 },
}
export const growthFactor = 1.5
export const growth = day * 1.75 * growthFactor
export const capacity = 5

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
export const specialistRate = { base: 2, master: 3 }
export const centers = {
  quarry: { profession: "mason", slots: 2, item: "stone", tasks: ["collect"] },
  field: {
    profession: "farmer",
    slots: 3,
    item: "food",
    tasks: ["prepare", "sow", "tend", "reap"],
  },
  mill: { profession: "logger", slots: 2, item: "wood", limit: 10, tasks: ["collect", "saw"] },
} as const
export const sawTime = 14
export const roadSpeed = 1.25
export const roadTime = 4
export const berryDays = 14
export const routine = { wake: 6, start: 8, lunch: 12, resume: 14, end: 18, bed: 22 }
export const laborRate = 1.85
export const learningBonus = 0.22
export const forestYear = day * seasonDays * 4
export const maturity = forestYear * 3
export const plantTime = 12
export const agriculture = {
  referenceArea: 6,
  perTile: 4,
  perUnit: 1.6,
  prepare: 9,
  tend: 6,
  careAt: 0.5,
  yieldSpread: 0.23,
  timeSpread: 0.16,
  shoreRadius: 8,
  soilBase: 6,
  vegetation: 30,
  soilVariation: 19,
  riverBonus: 45,
  maxSide: 16,
}
export const reapTime = agriculture.referenceArea * agriculture.perTile + yieldPerField * agriculture.perUnit
export const forest = { young: 2, berrySpread: 0.45, spacing: 2, maxPlant: 16, maxCut: 64 }
export const immigration = { first: 22, interval: day * 0.75 }
export const periods = ["sleep", "meal", "work", "free"] as const
export type Period = (typeof periods)[number]
export function defaultHours(): Period[] {
  const t = routine
  return Array.from({ length: 24 }, (_, i) =>
    i < t.wake || i >= t.bed
      ? "sleep"
      : i < t.start || (i >= t.lunch && i < t.resume)
        ? "meal"
        : i < t.end
          ? "work"
          : "free",
  )
}
export const counters = () => ({ hut: 0, field: 0, mill: 0, store: 0, fire: 0, quarry: 0 })
export const generations = {
  year: 6 * day,
  baby: 3,
  teen: 12,
  adult: 18,
  elder: 65,
  lifespan: 73,
  variation: 20,
  childBeds: 2,
  meetDays: 6,
  mutual: 44,
  compatibility: 0.52,
  pairChance: 0.32,
  fertileFrom: 20,
  fertileUntil: 46,
  gestation: 0.75,
  spacing: 2,
  birthChance: 0.17,
  foodDays: 1.5,
  stability: 4,
  grief: 8,
}
