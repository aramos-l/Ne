import {
  beds,
  capacity,
  dailyFood,
  goods,
  growth,
  pantryDays,
  plans,
  teardownTime,
  yieldPerField,
} from "./sim/content"
import { assignHomes, residents, warehouse } from "./sim/economy"
import { key, type State, schema } from "./sim/model"
import { World } from "./sim/world"

function valid(condition: unknown): asserts condition {
  if (!condition) throw new Error("Partida no válida")
}
function migrate(raw: unknown) {
  valid(raw && typeof raw === "object" && "version" in raw)
  if (raw.version === 2) {
    valid("generator" in raw)
    return schema.parse(raw)
  }
  valid(raw.version === 1 && "events" in raw && Array.isArray(raw.events))
  const s = schema.parse({
    ...raw,
    version: 2,
    generator: 1,
    events: raw.events.filter((e) => e.key !== "crop" && e.key !== "cancel"),
  })
  for (const b of s.sites) {
    b.growth = Math.min(growth, (b.growth / 165) * growth)
  }
  for (const p of s.people)
    if (p.job?.action === "collect") {
      const order = s.orders.find((o) => o.id === p.job?.target)
      if (order) order.progress = p.job.progress
    }
  assignHomes(s)
  return s
}
export function decode(raw: unknown): State {
  const s = migrate(raw)
  const world = new World(s)
  const ids = new Set<number>()
  for (const t of [...s.people, ...s.orders, ...s.sites, ...s.stores]) {
    valid(t.id > 0 && t.id < s.next && !ids.has(t.id))
    ids.add(t.id)
  }
  for (const [coord, g] of Object.entries(s.cleared)) {
    const [x, y] = coord.split(",").map(Number)
    valid(Number.isSafeInteger(x) && Number.isSafeInteger(y) && Math.abs(x) <= 1e8 && Math.abs(y) <= 1e8)
    valid(world.cell(x, y).resource === g)
  }
  const footprints = new Set<string>()
  const orders = new Set<string>()
  for (const o of s.orders) {
    valid(!orders.has(key(o)) && world.item(o) === o.item)
    orders.add(key(o))
  }
  for (const b of s.sites) {
    const spec = plans[b.kind]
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
    valid(b.work <= spec.time && b.delivered.food === 0)
    for (const g of ["wood", "stone"] as const)
      valid(b.delivered[g] <= spec[g] && (!b.finished || b.delivered[g] === spec[g]))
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
    valid(goods.reduce((n, g) => n + p.bag[g], 0) <= capacity)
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
      valid(goods.every((g) => !p.bag[g]))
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
    if (!["eat", "unload", "walk", "arrive", "return", "visit", "recover"].includes(j.action)) {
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
