import { z } from "zod"
import { goods, kinds, trades } from "./content"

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
const building = target.extend({
  output: count.default(0),
  produced: count.default(0),
  goal: count.default(0),
  kind: z.enum(kinds),
  delivered: inventory,
  work: number,
  finished: z.boolean(),
  crop: z.enum(["prepare", "sow", "grow", "ripe"]),
  growth: number,
  produce: count.default(0),
  pantry: count.default(0),
  demolition: number.nullable().default(null),
  refused: z.array(z.enum(goods)).max(3).default([]),
})
const job = z.object({
  action: z.enum([
    "collect",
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
const level = z.number().int().min(0).max(3)
const person = z.object({
  id: count,
  name: z.string().min(1).max(32),
  look: count.max(11),
  age: count.max(120),
  trait: z.enum(trades),
  x: z.number().min(-1e8).max(1e8),
  y: z.number().min(-1e8).max(1e8),
  priorities: z.object({ gather: level, build: level, farm: level, transport: level.default(2) }),
  job: job.nullable(),
  bag: inventory,
  hunger: number.max(100),
  energy: number.max(100),
  raw: count.default(0),
  workplace: count.default(0),
  secondary: z.boolean().default(true),
  home: count.default(0),
  indoors: z.boolean().default(false),
  rest: number,
  idle: number,
})
export const schema = z.object({
  version: z.literal(3),
  generator: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  harvested: count.default(0),
  eaten: count.default(0),
  seed: z.string().min(1).max(64),
  clock: number,
  next: count,
  speed: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(5), z.literal(10)]),
  people: z.array(person).min(1),
  goals: inventory.default({ wood: 0, stone: 0, food: 0 }),
  zones: z.array(target.extend({ end: tile, mill: count })).default([]),
  roads: z
    .record(z.string(), target.extend({ done: z.boolean(), remove: z.boolean(), work: number }))
    .default({}),
  regrowth: z.record(z.string(), number).default({}),
  gathered: inventory.default({ wood: 0, stone: 0, food: 0 }),
  sites: z.array(building).max(5000),
  stores: z.array(target.extend({ stock: inventory })).max(5001),
  orders: z
    .array(
      target.extend({
        item: z.enum(goods),
        progress: number.default(0),
        auto: z.boolean().default(false),
        zone: count.default(0),
      }),
    )
    .max(5000),
  cleared: z.record(z.string().regex(/^-?\d+,-?\d+$/), z.enum(goods)),
  events: z
    .array(
      z.object({
        clock: number,
        key: z.enum(["found", "arrived", "built", "demolished"]),
        detail: z.string().max(48),
      }),
    )
    .max(40),
  welcome: number,
})
export type State = z.infer<typeof schema>
export type Person = z.infer<typeof person>
export type Site = z.infer<typeof building>
export type Job = z.infer<typeof job>
export type Stock = z.infer<typeof inventory>
export const key = (p: Pos) => `${p.x},${p.y}`
export const round = (p: Pos) => ({ x: Math.round(p.x), y: Math.round(p.y) })
export const dist = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
