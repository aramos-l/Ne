import { capacity, agriculture as cfg, growth, yieldPerField } from "./content"
import { dist, key, type Person, type Plot, type Pos, type State } from "./model"
import { inside, open, route } from "./navigation"
import type { World } from "./world"

export const covers = (t: Plot, p: Pos) => p.x >= t.x && p.x < t.x + t.w && p.y >= t.y && p.y < t.y + t.h
export const plotAt = (s: State, p: Pos) => s.plots.find((t) => covers(t, p))
export function arable(world: World, p: Pos, editing = 0) {
  const s = world.state,
    k = key(p)
  return (
    open(world, p) &&
    !s.roads[k] &&
    !s.stores.some((t) => key(t) === k) &&
    !s.sites.some((b) => inside(p, b)) &&
    !s.plots.some((t) => t.id !== editing && covers(t, p))
  )
}
export function* tiles(t: Pos & { w: number; h: number }) {
  for (let x = t.x; x < t.x + t.w; x++) for (let y = t.y; y < t.y + t.h; y++) yield { x, y }
}
export const bounds = (a: Pos, b: Pos) => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  w: 1 + Math.abs(a.x - b.x),
  h: 1 + Math.abs(a.y - b.y),
})
export function survey(world: World, a: Pos, b: Pos, editing = 0) {
  const area = bounds(a, b)
  if (Math.max(area.w, area.h) > cfg.maxSide) return
  let sum = 0
  for (const t of tiles(area)) {
    if (!arable(world, t, editing)) return
    sum += world.fertility(t)
  }
  return { ...area, fertility: Math.round(sum / (area.w * area.h)) }
}
type Land = Pick<Plot, "w" | "h" | "fertility"> & { legacy?: boolean }
const scale = (t: Land) => (t.legacy ? 1 : (t.w * t.h) / cfg.referenceArea)
const richness = (t: Land) => (t.legacy ? 0 : (t.fertility - 50) / 50)
export const cropTime = (t: Land) => growth * (1 - cfg.timeSpread * richness(t))
export const forecast = (t: Land) =>
  Math.max(1, Math.round(yieldPerField * scale(t) * (1 + cfg.yieldSpread * richness(t))))
export const expected = (s: State) =>
  s.plots.reduce(
    (n, t) =>
      n +
      ((t.crop === "grow" || t.crop === "ripe") && s.people.some((p) => p.workplace === t.farm)
        ? forecast(t)
        : 0),
    0,
  )
export function fieldTask(t: Plot) {
  if (t.produce) return "carryCrop"
  if (t.crop === "ripe") return "reap"
  if (t.crop === "grow") return !t.cared && t.growth >= cropTime(t) * cfg.careAt ? "tend" : null
  return t.crop
}
export function effort(t: Plot) {
  switch (fieldTask(t)) {
    case "carryCrop":
      return 1.5
    case "reap":
      return scale(t) * cfg.referenceArea * cfg.perTile + forecast(t) * cfg.perUnit
    case "tend":
      return cfg.tend * scale(t)
    default:
      return cfg.prepare * scale(t)
  }
}
export function cultivate(world: World, p: Person, space: number) {
  const s = world.state
  const priority = (t: Plot) =>
    t.produce ? 5 : t.crop === "ripe" ? 4 : t.fieldWork ? 3 : t.crop === "grow" ? 2 : 1
  const fields = s.plots.filter(
    (t) => t.farm === p.workplace && fieldTask(t) && !s.people.some((a) => a.job?.target === t.id),
  )
  fields.sort((a, b) => priority(b) - priority(a) || dist(a, p) - dist(b, p))
  for (const t of fields) {
    const action = fieldTask(t)
    if (!action) continue
    const amount = Math.min(capacity, t.produce || forecast(t))
    if ((action === "reap" || action === "carryCrop") && space < amount) continue
    const point = {
      x: Math.max(t.x, Math.min(t.x + t.w - 1, Math.round(p.x))),
      y: Math.max(t.y, Math.min(t.y + t.h - 1, Math.round(p.y))),
    }
    const path = route(world, p, point, 1, 1, true)
    if (!path) continue
    p.job = {
      action,
      target: t.id,
      route: path,
      progress: 0,
      duration: effort(t) - t.fieldWork,
      item: "food",
      source: 0,
      amount,
    }
    return true
  }
  return false
}
export function finishField(s: State, p: Person, t: Plot) {
  const action = fieldTask(t)
  t.fieldWork = 0
  if (action === "prepare") t.crop = "sow"
  if (action === "sow") {
    t.crop = "grow"
    t.growth = 0
    t.cared = false
  }
  if (action === "tend") t.cared = true
  if (action === "reap") {
    t.produce = forecast(t)
    t.crop = "sow"
    s.harvested += t.produce
    const farm = s.sites.find((b) => b.id === t.farm)
    if (farm) farm.produced += t.produce
  }
  if (t.produce) {
    const n = Math.min(capacity, t.produce)
    p.bag.food += n
    t.produce -= n
    if (!t.produce) t.legacy = false
  }
}
export function grow(s: State, seconds: number) {
  for (const t of s.plots)
    if (t.crop === "grow") {
      const duration = cropTime(t)
      t.growth = Math.min(t.growth + seconds, t.cared ? duration : duration * cfg.careAt)
      if (t.growth >= duration) t.crop = "ripe"
    }
}
