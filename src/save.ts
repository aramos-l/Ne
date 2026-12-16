import { capacity, goods, plans } from "./sim/content"
import { key, type State, schema } from "./sim/model"
import { World } from "./sim/world"

function valid(condition: unknown): asserts condition {
  if (!condition) throw new Error("Partida no válida")
}
// Future migrations run before validating against the current schema.
export function decode(raw: unknown): State {
  valid(typeof raw === "object" && raw !== null && "version" in raw && raw.version === 1)
  const s = schema.parse(raw)
  const world = new World(s)
  const ids = new Set<number>()
  for (const t of [...s.people, ...s.orders, ...s.sites, ...s.stores]) {
    valid(t.id > 0 && t.id < s.next && !ids.has(t.id))
    ids.add(t.id)
  }
  const orders = new Set<string>()
  for (const o of s.orders) {
    valid(!orders.has(key(o)) && world.item(o) === o.item)
    orders.add(key(o))
  }
  for (const b of s.sites) {
    const spec = plans[b.kind]
    valid(b.work <= spec.time && b.delivered.food === 0)
    for (const g of ["wood", "stone"] as const)
      valid(b.delivered[g] <= spec[g] && (!b.finished || b.delivered[g] === spec[g]))
  }
  const assignments = new Set<number>()
  for (const p of s.people) {
    valid(goods.reduce((n, g) => n + p.bag[g], 0) <= capacity)
    const j = p.job
    if (!j) continue
    valid(j.amount <= capacity && j.duration <= 1000)
    if (j.action === "collect") valid(s.orders.some((o) => o.id === j.target && o.item === j.item))
    if (j.action === "unload") valid(s.stores.some((t) => t.id === j.target))
    if (j.action === "fetch" || j.action === "eat")
      valid(s.stores.some((t) => t.id === j.source && t.stock[j.item] >= j.amount))
    if (["fetch", "deliver", "build", "prepare", "sow", "reap"].includes(j.action)) {
      const b = s.sites.find((t) => t.id === j.target)
      valid(b)
      if (["fetch", "deliver", "build"].includes(j.action)) valid(!b.finished)
      else valid(b.kind === "field" && b.finished)
      if (j.action === "build")
        valid(b.delivered.wood === plans[b.kind].wood && b.delivered.stone === plans[b.kind].stone)
    }
    if (!["eat", "unload", "walk", "arrive"].includes(j.action)) {
      valid(!assignments.has(j.target))
      assignments.add(j.target)
    }
  }
  return s
}
export type Slot = { id: string; at: number; state: State }
let connection: Promise<IDBDatabase> | undefined
function connect() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("ne-partidas", 1)
    request.onupgradeneeded = () => request.result.createObjectStore("slots", { keyPath: "id" })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  return connection
}
async function request<T>(action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await connect()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction("slots", "readwrite")
    const query = action(tx.objectStore("slots"))
    tx.oncomplete = () => resolve(query.result)
    tx.onabort = () => reject(tx.error)
  })
}
export async function list() {
  const saved: Slot[] = await request((t) => t.getAll())
  return saved.sort((a, b) => b.at - a.at)
}
export async function save(s: State, id: string = crypto.randomUUID()) {
  const slot: Slot = { id, at: Date.now(), state: decode(s) }
  await request((t) => t.put(slot))
  return slot
}
export const remove = (id: string) => request((t) => t.delete(id))
export function download(s: State) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(decode(s))], { type: "application/json" }))
  const a = document.createElement("a")
  a.href = url
  a.download = "Ne-" + new Date().toISOString().slice(0, 10) + ".json"
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export async function upload(f: File) {
  valid(f.size < 12 * 1024 * 1024)
  return save(decode(JSON.parse(await f.text())))
}
