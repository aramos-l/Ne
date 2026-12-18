import { cropTime, effort, fieldTask, forecast, survey, tiles } from "./sim/agriculture"
import {
  agriculture,
  beds,
  capacity,
  centers,
  counters,
  dailyFood,
  defaultHours,
  forest,
  goods,
  growth,
  harvest,
  maturity,
  pantryDays,
  plans,
  plantTime,
  reapTime,
  roadTime,
  storeLimit,
  teardownTime,
} from "./sim/content"
import { assignHomes, residents, used, warehouse } from "./sim/economy"
import { profile } from "./sim/life"
import { key, legacySchema, type State, schema } from "./sim/model"
import { inside, open, perimeter, solid } from "./sim/navigation"
import { contains, cutTime, mills, pickupAmount, workers, workplaces } from "./sim/production"
import { World } from "./sim/world"

function valid(condition: unknown): asserts condition {
  if (!condition) throw new Error("Partida no válida")
}
// Old orders recorded a single 44-second operation. Keep its fractional
// progress when separating felling from the new physical preparation step.
function upgradeLabor(s: Pick<State, "orders" | "people">) {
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
  if (raw.version === 5) return schema.parse(raw)
  if (raw.version === 4) return modernize(legacySchema.parse(raw))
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
  const s = legacySchema.parse({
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
    return modernize(s)
  }
  for (const p of s.people)
    if (p.job?.action === "collect") {
      const order = s.orders.find((o) => o.id === p.job?.target)
      if (order) order.progress = p.job.progress
    }
  upgradeLabor(s)
  return modernize(s, true)
}
function modernize(old: ReturnType<typeof legacySchema.parse>, homes = false) {
  const serials = counters()
  const s = schema.parse({
    ...old,
    version: 5,
    hours: defaultHours(),
    plots: [],
    counters: serials,
    sites: old.sites.map((b) => ({ ...b, name: "", serial: ++serials[b.kind] })),
  })
  const world = new World(s)
  if (homes) assignHomes(s)
  const first = mills(s)[0]
  for (const z of s.zones) if (!z.mill && first) z.mill = first.id
  for (const o of s.orders)
    if (o.auto && o.item === "wood" && !s.zones.some((z) => z.id === o.zone && z.mill)) {
      valid(s.zones.some((z) => z.id === o.zone))
      for (const a of s.people) if (a.job?.target === o.id) a.job = null
    }
  s.orders = s.orders.filter(
    (o) => !o.auto || o.item !== "wood" || s.zones.some((z) => z.id === o.zone && z.mill),
  )
  for (const b of s.sites) {
    if (b.kind === "hut") {
      const stock = { wood: 0, stone: 0, food: 0 }
      for (const g of ["wood", "stone"] as const) {
        stock[g] = Math.max(0, b.delivered[g] - plans.hut[g])
        b.delivered[g] -= stock[g]
      }
      if (stock.wood || stock.stone) {
        const cell = perimeter(b, plans.hut.w, plans.hut.h).find(
          (t) =>
            open(world, t) &&
            !s.sites.some((a) => inside(t, a)) &&
            !s.roads[key(t)] &&
            !s.stores.some((a) => key(a) === key(t)) &&
            !old.sites.some(
              (a) => a.kind === "field" && t.x >= a.x && t.x < a.x + 3 && t.y >= a.y && t.y < a.y + 2,
            ),
        )
        s.stores.push({ x: cell?.x ?? b.x, y: cell?.y ?? b.y, id: s.next++, stock })
      }
    }
    if (b.kind !== "field" || !b.finished) continue
    const prior = old.sites.find((t) => t.id === b.id)
    valid(prior)
    const area = survey(world, { x: b.x + 1, y: b.y }, { x: b.x + 2, y: b.y + 1 })
    valid(area)
    const { crop, growth, produce, fieldWork } = prior
    s.plots.push({
      ...area,
      crop,
      growth,
      produce,
      fieldWork,
      id: s.next++,
      farm: b.id,
      cared: true,
      legacy: true,
    })
    const farmer =
      s.people.find((p) => p.job?.target === b.id && !p.workplace) ?? s.people.find((p) => !p.workplace)
    if (farmer && b.demolition === null) farmer.workplace = b.id
    for (const p of s.people)
      if (p.job?.target === b.id && ["prepare", "sow", "reap", "carryCrop"].includes(p.job.action))
        p.job = null
  }
  return s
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
    ...s.plots,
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
  const centersById = new Set(workplaces(s).map((b) => b.id))
  for (const z of s.zones)
    valid(
      ((!z.mill && !z.plant) || mills(s).some((b) => b.id === z.mill)) &&
        Math.max(Math.abs(z.x - z.end.x), Math.abs(z.y - z.end.y)) <
          (z.plant ? forest.maxPlant : forest.maxCut),
    )
  const occupied = new Set<string>(),
    serials = new Set<string>()
  const footprints = new Set<string>()
  const orders = new Set<string>()
  for (const o of s.orders) {
    valid(!orders.has(key(o)) && world.item(o) === o.item)
    if (o.clear) valid(!o.auto && s.sites.some((b) => b.id === o.clear && !solid(b) && inside(o, b)))
    if (o.auto && o.item === "wood")
      valid(
        world.mature(o) &&
          s.zones.some((z) => !z.plant && z.mill && z.id === o.zone && contains(z, z.end, o)),
      )
    orders.add(key(o))
  }
  for (const b of s.sites) {
    const spec = plans[b.kind]
    const label = b.kind + b.serial
    valid(b.serial > 0 && b.serial <= s.counters[b.kind] && !serials.has(label))
    serials.add(label)
    valid((!b.output && !b.goal) || (b.finished && b.kind === "mill" && b.output <= centers.mill.limit))
    valid(!b.produced || (b.finished && (b.kind === "field" || b.kind === "mill")))
    if (b.kind === "field") valid(workers(s, b.id).length <= centers.field.slots)
    if (b.kind === "mill") valid(workers(s, b.id).length <= centers.mill.slots && pickupAmount(s, b) >= 0)
    valid(b.demolition === null || (b.finished && b.demolition <= teardownTime))
    valid(!b.pantry || (b.kind === "hut" && b.finished && b.pantry <= dailyFood * pantryDays * beds))

    valid(residents(s, b).length <= beds)
    valid(s.people.filter((p) => p.job?.action === "eat" && p.job.target === b.id).length <= b.pantry)
    for (let x = b.x; x < b.x + spec.w; x++)
      for (let y = b.y; y < b.y + spec.h; y++) {
        const id = key({ x, y })
        valid(
          !occupied.has(id) &&
            !world.cell(x, y).water &&
            (!world.item({ x, y }) || (!solid(b) && orders.has(id))),
        )
        occupied.add(id)
        if (solid(b)) footprints.add(id)
      }
    valid(b.work <= spec.time && b.delivered.food === 0)
    for (const g of ["wood", "stone"] as const)
      valid(b.delivered[g] <= spec[g] && (!b.finished || b.delivered[g] === spec[g]))
  }
  for (const t of s.plots) {
    valid(
      t.w <= agriculture.maxSide &&
        t.h <= agriculture.maxSide &&
        s.sites.some((b) => b.id === t.farm && b.kind === "field" && b.finished),
    )
    valid(
      t.produce <= forecast(t) &&
        (!t.produce || t.crop === "sow") &&
        t.fieldWork <= effort(t) &&
        t.growth <= Math.max(growth, cropTime(t)) + 0.11,
    )
    const area = survey(world, t, { x: t.x + t.w - 1, y: t.y + t.h - 1 }, t.id)
    valid(area && area.fertility === t.fertility)
    for (const p of tiles(t)) occupied.add(key(p))
  }
  for (const [k, r] of Object.entries(s.roads)) {
    valid(k === key(r) && !occupied.has(k) && !world.cell(r.x, r.y).water && !world.item(r))
    valid(r.work <= roadTime && (!r.remove || r.done) && !s.stores.some((t) => key(t) === k))
  }
  for (const [k, t] of Object.entries(s.plants)) {
    valid(
      k === key(t) &&
        (!occupied.has(k) || (orders.has(k) && !footprints.has(k))) &&
        !s.roads[k] &&
        !s.regrowth[k] &&
        !s.stores.some((a) => key(a) === k),
    )
    valid(!t.zone || s.zones.some((z) => z.plant && z.id === t.zone && contains(z, z.end, t)))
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
    if (b) {
      const incoming = s.people.reduce(
        (sum, p) => sum + (p.job?.action === "unload" && p.job.target === t.id ? p.job.amount : 0),
        0,
      )
      valid(used(t.stock) + incoming <= storeLimit)
      valid(
        !s.people.some(
          (p) => p.job?.action === "unload" && p.job.target === t.id && b.refused.includes(p.job.item),
        ),
      )
    }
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
    valid(j.amount <= capacity && j.duration <= 2000)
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
    if (["carryCrop", "prepare", "sow", "tend", "reap"].includes(j.action))
      valid(s.plots.some((t) => t.id === j.target && p.workplace === t.farm && fieldTask(t) === j.action))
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
    if (["fetch", "deliver", "build"].includes(j.action)) {
      const b = s.sites.find((t) => t.id === j.target)
      valid(b)
      valid(!b.finished)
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
  const data = JSON.parse(await f.text())
  const slot = await save(decode(data))
  return { ...slot, legacy: data.version !== 5 }
}
