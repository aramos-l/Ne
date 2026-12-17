import {
  beds,
  capacity,
  centers,
  dailyFood,
  goods,
  growth,
  harvest,
  maturity,
  pantryDays,
  plans,
  plantTime,
  reapTime,
  roadTime,
  teardownTime,
  yieldPerField,
} from "./sim/content"
import { assignHomes, residents, warehouse } from "./sim/economy"
import { profile } from "./sim/life"
import { key, type State, schema } from "./sim/model"
import { contains, cutTime, mills, pickupAmount, workers } from "./sim/production"
import { World } from "./sim/world"

function valid(condition: unknown): asserts condition {
  if (!condition) throw new Error("Partida no válida")
}
// Old orders recorded a single 44-second operation. Keep its fractional
// progress when separating felling from the new physical preparation step.
function upgradeLabor(s: State) {
  const duration = cutTime("wood")
  for (const o of s.orders) if (o.item === "wood") o.progress *= duration / harvest.wood.time
  for (const p of s.people)
    if (p.job?.action === "collect" && p.job.item === "wood") {
      p.job.duration = duration
      p.job.progress *= duration / harvest.wood.time
    }
  return s
}
function migrate(raw: unknown) {
  valid(raw && typeof raw === "object" && "version" in raw)
  if (raw.version === 4) return schema.parse(raw)
  valid(raw.version === 1 || raw.version === 2 || raw.version === 3)
  valid(
    "seed" in raw &&
      typeof raw.seed === "string" &&
      "people" in raw &&
      Array.isArray(raw.people) &&
      "events" in raw &&
      Array.isArray(raw.events),
  )
  const seed = raw.seed
  const s = schema.parse({
    ...raw,
    version: 4,
    generator: raw.version === 1 ? 1 : "generator" in raw ? raw.generator : undefined,
    people: raw.people.map((p) => ({ ...p, ...profile(seed, p.id) })),
    events: raw.events.filter((e) => e.key !== "crop" && e.key !== "cancel"),
  })
  valid(raw.version !== 2 || s.generator <= 2)
  for (const [k, due] of Object.entries(s.regrowth)) {
    if (s.cleared[k] === "wood") delete s.regrowth[k]
    else if (!s.cleared[k]) s.regrowth[k] = s.clock + (Math.max(0, due - s.clock) * maturity) / (6 * 300)
  }
  for (const b of s.sites) b.growth = Math.min(growth, (b.growth / (raw.version === 1 ? 165 : 600)) * growth)
  for (const p of s.people)
    if (p.job?.action === "reap") {
      p.job.progress = (p.job.progress / 9) * reapTime
      p.job.duration = reapTime
      const field = s.sites.find((b) => b.id === p.job?.target)
      if (field) field.fieldWork = p.job.progress
    }
  if (raw.version === 3) {
    // Retire legacy automatic cuts of saplings, leaving explicit orders intact.
    const retired = new Set(
      s.orders.filter((o) => o.auto && o.item === "wood" && s.regrowth[key(o)]).map((o) => o.id),
    )
    s.orders = s.orders.filter((o) => !retired.has(o.id))
    for (const p of s.people) if (p.job && retired.has(p.job.target)) p.job = null
    return s
  }
  for (const p of s.people)
    if (p.job?.action === "collect") {
      const order = s.orders.find((o) => o.id === p.job?.target)
      if (order) order.progress = p.job.progress
    }
  assignHomes(s)
  return upgradeLabor(s)
}
export function decode(raw: unknown): State {
  const s = migrate(raw)
  const world = new World(s)
  const ids = new Set<number>()
  for (const t of [
    ...s.people,
    ...s.orders,
    ...s.sites,
    ...s.stores,
    ...s.zones,
    ...Object.values(s.roads),
    ...Object.values(s.plants),
  ]) {
    valid(t.id > 0 && t.id < s.next && !ids.has(t.id))
    ids.add(t.id)
  }
  for (const [coord, g] of Object.entries(s.cleared)) {
    const [x, y] = coord.split(",").map(Number)
    valid(Number.isSafeInteger(x) && Number.isSafeInteger(y) && Math.abs(x) <= 1e8 && Math.abs(y) <= 1e8)
    valid(world.cell(x, y).resource === g)
  }
  for (const k of Object.keys(s.regrowth)) {
    const [x, y] = k.split(",").map(Number)
    valid(Number.isInteger(x) && Number.isInteger(y) && key({ x, y }) === k)
    const item = world.cell(x, y).resource
    valid(item === "wood" || (item === "food" && s.cleared[k] === item))
  }
  const centersById = new Set(mills(s).map((b) => b.id))
  for (const z of s.zones)
    valid(
      (!z.mill || centersById.has(z.mill)) && Math.abs(z.x - z.end.x) < 64 && Math.abs(z.y - z.end.y) < 64,
    )
  const footprints = new Set<string>()
  const orders = new Set<string>()
  for (const o of s.orders) {
    valid(!orders.has(key(o)) && world.item(o) === o.item)
    if (o.auto && o.item === "wood")
      valid(world.mature(o) && s.zones.some((z) => z.id === o.zone && contains(z, z.end, o)))
    orders.add(key(o))
  }
  for (const b of s.sites) {
    const spec = plans[b.kind]
    valid(
      !b.fieldWork || (b.finished && b.kind === "field" && b.fieldWork <= (b.crop === "ripe" ? reapTime : 9)),
    )
    valid(
      (!b.output && !b.goal && !b.produced) ||
        (b.finished && b.kind === "mill" && b.output <= centers.mill.limit),
    )
    if (b.kind === "mill") valid(workers(s, b.id).length <= centers.mill.slots && pickupAmount(s, b) >= 0)
    valid(b.demolition === null || (b.finished && b.demolition <= teardownTime))
    valid(!b.pantry || (b.kind === "hut" && b.finished && b.pantry <= dailyFood * pantryDays * beds))
    valid(!b.produce || (b.kind === "field" && b.finished && b.produce <= yieldPerField && b.crop === "sow"))
    valid(residents(s, b).length <= beds)
    valid(s.people.filter((p) => p.job?.action === "eat" && p.job.target === b.id).length <= b.pantry)
    for (let x = b.x; x < b.x + spec.w; x++)
      for (let y = b.y; y < b.y + spec.h; y++) {
        const id = key({ x, y })
        valid(!footprints.has(id) && !world.cell(x, y).water && !world.item({ x, y }))
        footprints.add(id)
      }
    valid(
      b.fieldWork <= (b.crop === "ripe" ? reapTime : 9) &&
        (!b.fieldWork || (b.finished && b.kind === "field" && b.crop !== "grow")),
    )
    valid(b.work <= spec.time && b.delivered.food === 0)
    for (const g of ["wood", "stone"] as const)
      valid(b.delivered[g] <= spec[g] && (!b.finished || b.delivered[g] === spec[g]))
  }
  for (const [k, r] of Object.entries(s.roads)) {
    valid(k === key(r) && !footprints.has(k) && !world.cell(r.x, r.y).water && !world.item(r))
    valid(r.work <= roadTime && (!r.remove || r.done) && !s.stores.some((t) => key(t) === k))
  }
  for (const [k, t] of Object.entries(s.plants)) {
    valid(
      k === key(t) &&
        !footprints.has(k) &&
        !s.roads[k] &&
        !s.regrowth[k] &&
        !s.stores.some((a) => key(a) === k),
    )
    valid(!world.cell(t.x, t.y).water && (!world.cell(t.x, t.y).resource || s.cleared[k]))
    valid(t.work <= plantTime && (t.planted === null || (t.planted <= s.clock && t.work === plantTime)))
    footprints.add(k)
  }
  const assignments = new Set<number>()
  for (const t of s.stores) {
    for (const g of goods)
      valid(
        s.people.reduce(
          (sum, p) => sum + (p.job?.source === t.id && p.job.item === g ? p.job.amount : 0),
          0,
        ) <= t.stock[g],
      )
    const b = warehouse(s, t)
    if (b)
      valid(
        !s.people.some(
          (p) => p.job?.action === "unload" && p.job.target === t.id && b.refused.includes(p.job.item),
        ),
      )
  }
  for (const p of s.people) {
    valid(goods.reduce((n, g) => n + p.bag[g], p.raw) <= capacity)
    valid(!p.workplace || centersById.has(p.workplace))
    const home = s.sites.find((b) => b.id === p.home)
    valid(!p.home || (home?.kind === "hut" && home.finished && home.demolition === null))
    valid(!p.indoors || (!!home && p.rest > 0))
    const j = p.job
    if (!j) continue
    let previous = { x: Math.round(p.x), y: Math.round(p.y) }
    for (const point of j.route) {
      valid(Math.abs(previous.x - point.x) + Math.abs(previous.y - point.y) <= 1)
      valid(!footprints.has(key(point)) && !world.cell(point.x, point.y).water && !world.item(point))
      previous = point
    }
    valid(j.amount <= capacity && j.duration <= 1000)
    if (j.action === "plant")
      valid(Object.values(s.plants).some((t) => t.id === j.target && t.planted === null))
    if (j.action === "chat")
      valid(
        s.people.some(
          (a) => a !== p && a.id === j.target && a.job?.action === "chat" && a.job.target === p.id,
        ),
      )
    if (j.action === "saw") valid(p.raw > 0 && (!j.target || p.workplace === j.target))
    if (j.action === "pickup")
      valid(centersById.has(j.target) && j.item === "wood" && goods.every((g) => !p.bag[g]) && !p.raw)
    if (j.action === "road")
      valid(Object.values(s.roads).some((r) => r.id === j.target && (!r.done || r.remove)))
    if (j.action === "collect") valid(s.orders.some((o) => o.id === j.target && o.item === j.item))
    if (j.action === "unload") valid(s.stores.some((t) => t.id === j.target))
    if (j.action === "eat" && !j.source) valid(s.sites.some((b) => b.id === j.target && b.pantry > 0))
    if (["return", "stock", "supply"].includes(j.action)) valid(home && j.target === p.home)
    if (j.action === "dismantle") valid(s.sites.some((b) => b.id === j.target && b.demolition !== null))
    if (j.action === "carryCrop") valid(s.sites.some((b) => b.id === j.target && b.produce > 0))
    if (
      j.action === "collect" ||
      j.action === "reap" ||
      j.action === "carryCrop" ||
      j.action === "recover" ||
      j.action === "supply" ||
      j.action === "fetch"
    )
      valid(!p.raw && goods.every((g) => !p.bag[g]))
    if (["fetch", "supply", "recover"].includes(j.action) || (j.action === "eat" && j.source))
      valid(s.stores.some((t) => t.id === j.source && t.stock[j.item] >= j.amount))
    if (["fetch", "deliver", "build", "prepare", "sow", "reap"].includes(j.action)) {
      const b = s.sites.find((t) => t.id === j.target)
      valid(b)
      if (["fetch", "deliver", "build"].includes(j.action)) valid(!b.finished)
      else valid(b.kind === "field" && b.finished)
      if (j.action === "build")
        valid(b.delivered.wood === plans[b.kind].wood && b.delivered.stone === plans[b.kind].stone)
    }
    if (
      ![
        "chat",
        "shore",
        "homeTime",
        "eat",
        "unload",
        "walk",
        "arrive",
        "return",
        "visit",
        "recover",
        "pickup",
        "saw",
      ].includes(j.action)
    ) {
      valid(!assignments.has(j.target))
      assignments.add(j.target)
    }
  }
  return s
}
export type Slot = { id: string; at: number; state: State }
let current: IDBDatabase | undefined
let connection: Promise<IDBDatabase> | undefined
function connect() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("ne-partidas", 1)
    request.onupgradeneeded = () => request.result.createObjectStore("slots", { keyPath: "id" })
    request.onsuccess = () => {
      current = request.result
      resolve(current)
    }
    request.onerror = () => reject(request.error)
  })
  return connection
}
async function request<T>(action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = current ?? (await connect())
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction("slots", "readwrite")
    const query = action(tx.objectStore("slots"))
    tx.oncomplete = () => resolve(query.result)
    tx.onabort = () => reject(tx.error)
    // Queue the commit immediately, even when visibility changes during navigation.
    tx.commit?.()
  })
}
export async function list() {
  const saved: Slot[] = await request((t) => t.getAll())
  return saved.sort((a, b) => b.at - a.at)
}
export function slotId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => x.toString(16).padStart(8, "0")).join(
    "",
  )
}
export async function save(s: State, id: string = slotId()) {
  const slot: Slot = { id, at: Date.now(), state: decode(s) }
  await request((t) => t.put(slot))
  return slot
}
export const remove = (id: string) => request((t) => t.delete(id))
export function download(s: State) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(decode(s))], { type: "application/json" }))
  const a = document.createElement("a")
  a.href = url
  a.download = `Ne-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export async function upload(f: File) {
  valid(f.size < 12 * 1024 * 1024)
  return save(decode(JSON.parse(await f.text())))
}
