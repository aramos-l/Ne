import type { View } from "../art/view"
import type { Slot } from "../save"
import {
  beds,
  capacity,
  centers,
  dailyFood,
  day,
  goods,
  growth,
  harvest,
  kinds,
  plans,
  storeLimit,
  teardownTime,
  trades,
  yieldPerField,
} from "../sim/content"
import {
  arrivalTime,
  availableDays,
  migration,
  pantrySize,
  reserve,
  residents,
  salvage,
  used,
} from "../sim/economy"
import { type Good, type Kind, key, type Person, type Site, type State, type Stock } from "../sim/model"
import {
  cutTime,
  demand,
  millState,
  mills,
  outlet,
  quantity,
  rectangle,
  target,
  workers,
} from "../sim/production"
import { date, es } from "./es"
import { type Icon, icon } from "./icons"
export const escapeText = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
export const btn = (action: string, label: string, i?: Icon, cls = "", title = label) =>
  `<button data-action="${action}" class="${cls}" title="${title}" aria-label="${title}">${i ? icon(i) : ""}${label}</button>`
export const small = (action: string, i: Icon, title: string) => btn(action, "", i, "small", title)
export const close = small("close", "close", es.close)
export const row = (l: string, r: string | number) => `<div class="row"><span>${l}</span><b>${r}</b></div>`
export const head = (s: string) => `<header><h2>${s}</h2>${close}</header>`
export const counts = (s: Stock, interactive = false) =>
  `<div class="counts">${goods.map((k) => (interactive && k === "food" ? btn("food", String(s.food), "food", "supply", es.foodPlan) : `<span title="${es[k]}">${icon(k)}${s[k]}</span>`)).join("")}</div>`
const percent = (f: number) => `${Math.min(100, Math.floor(f * 100))}%`
const fraction = (n: number, total: number) => `${n} / ${total}`
function duration(seconds: number) {
  const minutes = Math.ceil((Math.max(seconds, 0) * 1440) / day)
  return `${minutes >= 1440 ? `${Math.floor(minutes / 1440)} d ` : ""}${Math.floor((minutes % 1440) / 60)} h ${minutes % 60} min`
}
function foodPanel(s: State) {
  return (
    head(es.foodPlan) +
    row(es.stocked, reserve(s).food) +
    row(
      es.transit,
      s.people.reduce((sum, p) => sum + p.bag.food, 0),
    ) +
    row(es.perAdult, `${dailyFood} / d`) +
    row(es.daily, s.people.length * dailyFood) +
    row(es.autonomy, `${availableDays(s).toLocaleString("es-ES", { maximumFractionDigits: 2 })} ${es.days}`)
  )
}
export const logo = `<h1>Ne<svg viewBox="0 0 86 66" aria-hidden="true"><path fill="#51845c" d="M18 62Q26 6 79 9 68 51 31 48Q40 30 59 20 33 29 18 62Z"/><path fill="#92ab52" d="M12 48Q-3 31 8 8 31 20 17 42L11 21Z"/></svg></h1>`
export function mainMenu(hasSave: boolean) {
  return `<div id="cover"><div class="main">${logo}
 <nav>${hasSave ? btn("continue", es.continue, "continue", "primary") : ""}
 ${btn("new", es.new, "new", hasSave ? "" : "primary")}
 ${btn("load", es.load, "load")}${btn("options", es.options, "options")}</nav></div></div>`
}
export function slots(entries: Slot[]) {
  return `${head(es.save)}
 <div class="slots">${
   entries
     .map((slot, i) => {
       const d = date(slot.state.clock)
       return `<div class="slot">${btn(`open:${i}`, `<span>${escapeText(slot.state.seed)}${slot.id.startsWith("auto-") ? ` · ${es.auto}` : ""}<small>${d.season} ${d.day} · ${d.time} · ${new Date(slot.at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}</small></span>`, undefined, "", `${es.load}`)}${small(`download:${i}`, "export", es.export)}${small(`delete:${i}`, "delete", es.delete)}</div>`
     })
     .join("") || `<p>${es.empty}</p>`
 }</div>${btn("import", es.import, "import")}`
}
export function hud() {
  return `<div id="top">
 <div class="bar" id="inventory"></div>
 <div class="bar" id="date"></div>
 <div class="right"><div class="bar" id="speed">${small("pause", "pause", es.pause)}${[1, 2, 5, 10].map((n) => btn(`speed:${n}`, `${n}×`, undefined, "", `${es.speed} ${n}×`)).join("")}</div>${btn("menu", "", "menu", "bar small", es.menu)}</div>
 </div>
 <div id="hint"></div><aside class="card"></aside>
 <footer><nav class="bar tools">${(["gather", "build", "automation", "people", "events"] as const).map((k, i) => btn(k, es[k], k, "", es[k] + [" (R)", " (B)", "", " (P)", " (L)"][i])).join("")}</nav></footer>
 <div id="camera" class="bar">${small("center", "center", `${es.center} (C)`)}${small("guide", "guide", es.guide)}</div>`
}
const activity = (p: Person) =>
  p.indoors
    ? es.atHome
    : p.job && ["return", "stock", "supply", "deliver"].includes(p.job.action)
      ? es.activities[p.job.action]
      : es.activities[
          p.rest
            ? "rest"
            : p.job?.route.length
              ? p.raw || goods.some((g) => p.bag[g])
                ? "carry"
                : "move"
              : (p.job?.action ?? "idle")
        ]
function options(entries: [number, string][], id: number) {
  return entries
    .map(([i, l]) => `<option value="${i}" ${i === id ? "selected" : ""}>${escapeText(l)}</option>`)
    .join("")
}
function goal(g: Good, n: number, mill = 0) {
  return `<label class="row"><span>${icon(g)} ${mill ? es.local : es[g]}</span><input aria-label="${es[g]}" title="${mill ? es.pool : es.off}" data-goal="${g}" data-mill="${mill}" type="number" min="0" max="9999" value="${n}"></label>`
}
function zones(s: State, id = 0) {
  return (
    s.zones
      .filter((z) => !id || id === z.mill)
      .map(
        (z) =>
          `<div class="row"><small>#${z.id}</small><select aria-label="${es.workplace}" data-zone="${z.id}">${options([[0, es.shared], ...mills(s).map((b): [number, string] => [b.id, `${es.mill} ${b.id}`])], z.mill)}</select>${small(`redraw:${z.id}`, "gather", es.edit)}${small(`unzone:${z.id}`, "delete", es.delete)}</div>`,
      )
      .join("") + btn(`zone:${id}`, es.zone, "new")
  )
}
function assignment(s: State, p: Person) {
  const available = mills(s)
  const choices = available
    .map((b) => {
      const team = workers(s, b.id)
      if (team.length === centers.mill.slots && p.workplace !== b.id)
        return team
          .map(
            (a) =>
              `<option value="${b.id}" data-replace="${a.id}">${es.mill} ${b.id} · ${es.replace} ${escapeText(a.name)}</option>`,
          )
          .join("")
      return options([[b.id, `${es.mill} ${b.id}`]], p.workplace)
    })
    .join("")
  return (
    row(es.profession, p.workplace ? es.logger : es.villager) +
    (available.length
      ? `<label class="row">${es.workplace}<select data-center="${p.id}">${options([[0, es.unhoused]], p.workplace) + choices}</select></label>`
      : "") +
    (p.workplace
      ? `<label class="row">${es.secondary}<select data-secondary="1" data-id="${p.id}">${options(
          [
            [0, es.no],
            [1, es.yes],
          ],
          Number(p.secondary),
        )}</select></label>`
      : "")
  )
}
function priorities(p: Person) {
  return `<div class="ranks">${trades
    .map(
      (k) =>
        `<label title="${es[k]}">${icon(k === "farm" ? "field" : k)}<select aria-label="${es[k]}" data-id="${p.id}" data-trade="${k}">${options(
          es.levels.map((l, i) => [i, l]),
          p.priorities[k],
        )}</select></label>`,
    )
    .join("")}</div>`
}
function status(v: View, p: Person) {
  const j = p.job,
    s = v.game.s
  if (p.rest) return ""
  if (!j && goods.some((g) => p.bag[g] && !outlet(s, g))) return row(es.state, es.space)
  if (j && j.action !== "walk") {
    if (!j.route.length) {
      if (j.action === "collect") return row(es.destination, es.map[j.item])
      const site = s.sites.find((t) => t.id === j.target)
      return site ? row(es.destination, `${es[site.kind]} · ${site.id}`) : ""
    }
    const dest =
      s.stores.find((t) => t.id === (j.source || j.target)) ??
      s.sites.find((b) => b.id === j.target) ??
      s.orders.find((o) => o.id === j.target) ??
      j.route.at(-1)
    return row(es.destination, es.activities[j.action] + (dest ? ` · ${dest.x}, ${dest.y}` : ""))
  }
  const b = mills(s).find((t) => t.id === p.workplace)
  let reason = es.idle
  if (b) {
    const state = millState(s, b)
    reason = state === "zone" ? es.noZone : es[state]
    if (
      state === "waiting" &&
      !s.zones.some(
        (z) =>
          z.mill === b.id && Array.from(rectangle(z, z.end)).some((t) => v.game.world.item(t) === "wood"),
      )
    )
      reason = es.noTrees
  } else if (goods.some((g) => demand(s, g) > 0 && !outlet(s, g))) reason = es.space
  else if (demand(s, "wood") > 0 && !s.zones.length) reason = es.noZone
  else if (goods.some((g) => s.goals[g]) && goods.every((g) => demand(s, g) <= 0)) reason = es.enough
  else if (v.game.blocked.size) reason = es.blocked
  return row(es.state, reason)
}
function meter(label: string, value: number, warm = false) {
  const title = `${label} · ${Number(value.toFixed(2))}%`
  return row(
    label,
    `<span class="meter" role="meter" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100" aria-label="${label}" title="${title}"><i style="width:${value}%;background:${warm ? "#d8955e" : "#78a665"}"></i></span>`,
  )
}
function filters(b: Site) {
  return `<h3>${es.accept}</h3><div class="filters">${goods.map((g) => `<button data-action="filter:${g}" aria-pressed="${!b.refused.includes(g)}" title="${es[g]}">${icon(g)}${es[g]}</button>`).join("")}</div>`
}
function millPanel(s: State, b: Site) {
  const team = workers(s, b.id),
    state = millState(s, b)
  return (
    head(`${es.mill} · ${b.id}`) +
    row(es.state, state === "zone" ? es.noZone : es[state]) +
    row(es.jobs, fraction(team.length, centers.mill.slots)) +
    Array.from(
      { length: centers.mill.slots },
      (_, i) =>
        `<label class="row">${es.logger} ${i + 1}<select data-staff="${b.id}" data-replace="${team[i]?.id ?? 0}">${options([[0, es.vacant], ...s.people.filter((p) => p.workplace !== b.id || p === team[i]).map((p): [number, string] => [p.id, p.name])], team[i]?.id ?? 0)}</select></label>`,
    ).join("") +
    row(es.production, b.produced) +
    row(es.bag, fraction(b.output, centers.mill.limit)) +
    goal("wood", b.goal, b.id) +
    row(es.target, target(s, "wood")) +
    zones(s, b.id)
  )
}

function personPanel(v: View, p: Person) {
  const following = p.id === v.follow
  return (
    head(escapeText(p.name)) +
    row(`${p.age} ${es.years}`, activity(p)) +
    `<p>${es.personality[p.trait]}</p>` +
    status(v, p) +
    meter(es.energy, p.energy) +
    meter(es.hungry, p.hunger, true) +
    assignment(v.game.s, p) +
    row(es.home, p.home ? `${es.hut} · ${p.home}` : es.unhoused) +
    row(es.bag, fraction(used(p.bag) + p.raw, capacity)) +
    counts(p.bag) +
    (p.raw ? row(es.raw, p.raw) : "") +
    priorities(p) +
    btn(`follow:${p.id}`, following ? es.stop : es.follow, "center", "primary")
  )
}
function history(s: State) {
  return (
    head(es.events) +
    s.events
      .map((e) => {
        const d = date(e.clock)
        const name = e.key === "demolished" || e.key === "built" ? es[e.detail as Kind] : null
        return `<p class="event"><small>${d.season} ${d.day} · ${d.time}</small>${typeof name === "string" ? `${es.log[e.key]} · ${name}` : `${escapeText(e.detail)} ${es.log[e.key]}`}</p>`
      })
      .join("")
  )
}
export function panel(v: View, mode: string) {
  const s = v.game.s
  if (mode === "automation")
    return (
      head(es.automation) +
      goods.map((g) => goal(g, s.goals[g])).join("") +
      (target(s, "wood") > s.goals.wood ? row(es.mill, target(s, "wood")) : "") +
      zones(s)
    )
  if (mode === "food") return foodPanel(s)
  if (mode === "build")
    return (
      head(es.build) +
      kinds
        .map((k) =>
          btn(
            `plan:${k}`,
            `<span>${es[k]}</span><small>${icon("wood")}${plans[k].wood} ${icon("stone")}${plans[k].stone}</small>`,
            k,
            "plan",
            es[k],
          ),
        )
        .join("") +
      btn("plan:road", es.road, "road") +
      btn("plan:erase", es.erase, "delete")
    )
  if (mode === "people")
    return (
      head(`${es.people} · ${s.people.length}`) +
      row(
        es.immigration,
        migration(s) === "welcome" ? duration(arrivalTime(s) - s.welcome) : es.arrivals[migration(s)],
      ) +
      row(es.daily, `${icon("food")} ${dailyFood * s.people.length}`) +
      row(es.autonomy, duration(availableDays(s) * day)) +
      s.people
        .map(
          (
            p,
          ) => `<div class="worker">${btn(`person:${p.id}`, escapeText(p.name), p.workplace ? "mill" : "people", "", es.center)}<small>${activity(p)}</small></div>
${priorities(p)}`,
        )
        .join("") +
      (s.people.length === 1 ? `<p>${es.homeHint}</p>` : "")
    )
  if (mode === "events") return history(s)
  const person = s.people.find((p) => p.id === v.active)
  if (person) return personPanel(v, person)
  const b = s.sites.find((t) => t.id === v.active)
  if (b) {
    const spec = plans[b.kind]
    let html = head(es[b.kind])
    if (!b.finished)
      return (
        html +
        row(es.wood, `${b.delivered.wood} / ${spec.wood}`) +
        row(es.stone, `${b.delivered.stone} / ${spec.stone}`) +
        row(es.jobs, `${Math.floor((b.work / spec.time) * 100)}%`) +
        (b.kind === "store" ? filters(b) : "") +
        (spec.wood > b.delivered.wood && !s.zones.length ? btn("zone:0", es.zone, "wood") : "") +
        btn(`cancel:${b.id}`, es.cancel, "close")
      )
    if (b.demolition !== null)
      return (
        html +
        row(es.activities.dismantle, percent(b.demolition / teardownTime)) +
        counts(salvage(b)) +
        btn(`demolish:${b.id}`, es.stopDemo, "close")
      )
    if (b.kind === "store") {
      const stock = s.stores.find((t) => key(t) === key(b))?.stock
      if (stock) html += row(es.capacity, fraction(used(stock), storeLimit)) + counts(stock)
      html += filters(b)
    }
    if (b.kind === "mill") html = millPanel(s, b)
    if (b.kind === "field") {
      const elapsed = b.crop === "ripe" ? growth : b.crop === "grow" ? b.growth : 0
      html +=
        row(es.state, b.produce ? es.waitingPickup : es.crops[b.crop]) +
        row(es.cycle, `${growth / day} ${es.days}`) +
        row(es.progress, percent(elapsed / growth)) +
        row(es.remaining, duration(growth - elapsed)) +
        row(es.forecast, `${icon("food")} ${yieldPerField}`)
      if (b.produce) html += row(es.waitingPickup, b.produce)
    }
    if (b.kind === "hut") {
      const people = residents(s, b)
      html =
        head(`${es.hut} · ${b.id}`) +
        row(es.state, people.length === beds ? es.full : people.length ? es.occupiedHouse : es.vacant) +
        row(es.housing, fraction(people.length, beds))
      for (const p of people) html += row(escapeText(p.name), activity(p))
      html += row(es.pantry, `${icon("food")} ${fraction(b.pantry, pantrySize(s, b))}`)
      if (s.people.length === 1) html += `<p>${es.homeHint}</p>`
    }
    const refund = salvage(b)
    return (
      html +
      btn(
        `demolish:${b.id}`,
        es.demolish,
        "delete",
        "demolish",
        es.demolish +
          " · " +
          es.recover +
          " " +
          refund.wood +
          " " +
          es.wood +
          ", " +
          refund.stone +
          " " +
          es.stone,
      )
    )
  }
  const store = s.stores.find((t) => t.id === v.active)
  if (store) return head(store.id === 2 ? es.pile : es.recovery) + counts(store.stock)
  if (v.selected) {
    const o = s.orders.find((o) => v.selected && key(o) === key(v.selected))
    const item = v.game.world.item(v.selected)
    const removed = s.cleared[key(v.selected)]
    if (removed)
      return (
        head(es.map[removed]) +
        row(es.units, fraction(0, harvest[removed].amount)) +
        row(es.state, es.depleted)
      )
    if (item) {
      const worker = o && s.people.find((p) => p.job?.target === o.id)
      const task = worker?.job
      const amount = quantity(s, v.selected, item)
      const status = !o
        ? es.available
        : v.game.blocked.has(o.id)
          ? es.blocked
          : task
            ? task.route.length
              ? es.activities.move
              : es.activities.collect
            : es.waiting
      return (
        head(item === "wood" ? (amount === 2 ? es.young : es.adult) : es.map[item]) +
        row(es.units, fraction(amount, amount)) +
        row(es.state, status) +
        (worker ? row(es.worker, escapeText(worker.name)) : "") +
        (o && (task || o.progress) ? row(es.progress, percent(o.progress / cutTime(item))) : "") +
        btn(o ? `cancel:${o.id}` : "mark", o ? es.undo : es.designate, "gather")
      )
    }
  }
  return ""
}
