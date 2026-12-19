import { z } from "zod"
import { goods, kinds, periods, type trades } from "./content"

export type Pos = { x: number; y: number }
export type Good = (typeof goods)[number]
export type Kind = (typeof kinds)[number]
export type Trade = (typeof trades)[number]
const number = z.number().finite().min(0).max(1e12)
const count = number.int()
const coord = z.number().int().min(-1e8).max(1e8)
const tile = z.object({ x: coord, y: coord })
const inventory = z.object({ wood: count, stone: count, food: count })
const target = tile.extend({ id: count })
const cultivation = {
  crop: z.enum(["prepare", "sow", "grow", "ripe"]),
  growth: number,
  fieldWork: number.default(0),
  produce: count.default(0),
}
const plot = target.extend({
  ...cultivation,
  farm: count,
  fertility: count.max(100),
  w: count.positive(),
  h: count.positive(),
  cared: z.boolean(),
  legacy: z.boolean().default(false),
})
const building = target.extend({
  serial: count,
  name: z.string().max(36),
  output: count.default(0),
  produced: count.default(0),
  goal: count.default(0),
  kind: z.enum(kinds),
  delivered: inventory,
  work: number,
  finished: z.boolean(),
  pantry: count.default(0),
  demolition: number.nullable().default(null),
  refused: z.array(z.enum(goods)).max(3).default([]),
})
const job = z.object({
  action: z.enum([
    "collect",
    "logs",
    "play",
    "observe",
    "plant",
    "chat",
    "shore",
    "homeTime",
    "saw",
    "pickup",
    "road",
    "return",
    "supply",
    "stock",
    "dismantle",
    "recover",
    "carryCrop",
    "visit",
    "unload",
    "fetch",
    "deliver",
    "build",
    "prepare",
    "sow",
    "tend",
    "reap",
    "eat",
    "walk",
    "arrive",
  ]),
  target: count,
  source: count,
  item: z.enum(goods),
  amount: count,
  route: z.array(tile).max(4096),
  progress: number,
  duration: number,
})
const unit = z.number().min(0).max(1)
const attributes = z.object({ industry: unit, social: unit, curiosity: unit, duty: unit, vigor: unit })
const experience = z.object({
  wood: unit,
  stone: unit.default(0),
  gather: unit,
  build: unit,
  farm: unit,
  transport: unit,
})
const person = z.object({
  id: count,
  name: z.string().min(1).max(32),
  look: count.max(11),
  age: count.max(120),
  traits: attributes,
  skills: experience,
  affinity: z.record(z.string(), z.number().min(-100).max(1e12)).default({}),
  contacts: z.record(z.string(), z.object({ since: number, last: number, times: count })).default({}),
  memories: z
    .array(
      z.object({
        clock: number,
        other: count,
        kind: z.enum(["joy", "clash", "pair", "birth", "loss", "home", "learn", "adult"]),
      }),
    )
    .max(8)
    .default([]),
  parents: z.array(count).max(2).default([]),
  guardian: count.default(0),
  partner: count.default(0),
  family: count.default(0),
  progressAge: number.default(0),
  independent: z.boolean().default(false),
  crowded: z.boolean().default(false),
  mood: z.number().min(-20).max(20).default(0),
  leisure: number.max(100).default(50),
  strain: number.max(100).default(0),
  sated: number.max(50).default(0),
  lastWork: z
    .object({ gather: number, build: number, farm: number, transport: number })
    .default({ gather: 0, build: 0, farm: 0, transport: 0 }),
  x: z.number().min(-1e8).max(1e8),
  y: z.number().min(-1e8).max(1e8),

  job: job.nullable(),
  bag: inventory,
  hunger: number.max(100),
  energy: number.max(100),
  raw: count.default(0),
  workplace: count.default(0),

  home: count.default(0),
  indoors: z.boolean().default(false),
  rest: number,
  idle: number,
})
export const schema = z.object({
  version: z.literal(6),
  departed: z.array(person.extend({ died: number })),
  families: z.array(
    z.object({
      id: count,
      adults: z.array(count).max(2),
      since: number,
      settled: number.nullable(),
      due: number.nullable(),
      next: number,
    }),
  ),
  hours: z.array(z.enum(periods)).length(24),
  counters: z.object({
    hut: count,
    field: count,
    mill: count,
    quarry: count.default(0),
    store: count,
    fire: count,
  }),
  plots: z.array(plot).max(5000),
  generator: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  harvested: count.default(0),
  eaten: count.default(0),
  seed: z.string().min(1).max(64),
  clock: number,
  next: count,
  speed: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(5), z.literal(10)]),
  people: z.array(person),
  goals: inventory.default({ wood: 0, stone: 0, food: 0 }),
  zones: z.array(target.extend({ end: tile, mill: count, plant: z.boolean().default(false) })).default([]),
  roads: z
    .record(z.string(), target.extend({ done: z.boolean(), remove: z.boolean(), work: number }))
    .default({}),
  plants: z
    .record(z.string(), target.extend({ zone: count.default(0), planted: number.nullable(), work: number }))
    .default({}),
  regrowth: z.record(z.string(), number).default({}),
  gathered: inventory.default({ wood: 0, stone: 0, food: 0 }),
  sites: z.array(building).max(5000),
  stores: z.array(target.extend({ stock: inventory, logs: count.optional() })).max(5001),
  orders: z
    .array(
      target.extend({
        item: z.enum(goods),
        clear: count.default(0),
        progress: number.default(0),
        auto: z.boolean().default(false),
        zone: count.default(0),
      }),
    )
    .max(5000),
  cleared: z.record(z.string().regex(/^-?\d+,-?\d+$/), z.enum(goods)),
  events: z.array(
    z.object({
      clock: number,
      key: z.enum([
        "found",
        "arrived",
        "built",
        "demolished",
        "couple",
        "family",
        "birth",
        "adult",
        "move",
        "death",
      ]),
      detail: z.string().max(160),
      actors: z.array(count).optional(),
    }),
  ),
  welcome: number,
})
export const previousSchema = schema
  .omit({ families: true, departed: true })
  .extend({ version: z.literal(5) })
export const legacySchema = previousSchema.omit({ hours: true, plots: true, counters: true }).extend({
  version: z.literal(4),
  sites: z.array(building.omit({ name: true, serial: true }).extend(cultivation)).max(5000),
})
export type Family = State["families"][number]
export type Plot = z.infer<typeof plot>
export type State = z.infer<typeof schema>
export type Person = z.infer<typeof person>
export type Site = z.infer<typeof building>
export type Job = z.infer<typeof job>
export type Stock = z.infer<typeof inventory>
export const key = (p: Pos) => `${p.x},${p.y}`
export const round = (p: Pos) => ({ x: Math.round(p.x), y: Math.round(p.y) })
export const dist = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
