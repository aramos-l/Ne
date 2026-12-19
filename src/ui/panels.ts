import type { View } from "../art/view"
import type { Slot } from "../save"
import { cropTime, effort, fieldTask, forecast } from "../sim/agriculture"
import {
  beds,
  capacity,
  centers,
  generations as cfg,
  dailyFood,
  day,
  goods,
  harvest,
  kinds,
  maturity,
  periods,
  plans,
  plantTime,
  storeLimit,
  teardownTime,
} from "../sim/content"
import { diagnose, type Problem, type Report, siteProblem } from "../sim/diagnostics"
import {
  arrivalTime,
  availableDays,
  housing,
  migration,
  pantrySize,
  reserve,
  salvage,
  used,
  warehouse,
} from "../sim/economy"
import { adult, consumption, personById, stage } from "../sim/history"
import { homes, occupancy } from "../sim/households"
import { phase, wellbeing } from "../sim/life"
import { type Good, type Kind, key, type Person, type Site, type State, type Stock } from "../sim/model"
import {
  centerSpec,
  cutTime,
  millState,
  quantity,
  rectangle,
  target,
  workers,
  workplaces,
} from "../sim/production"
import { relationship } from "../sim/relationships"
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
export const counts = (s: Stock, interactive?: Record<Good, Report>) =>
  `<div class="counts">${goods
    .map((k) => {
      const problem = interactive?.[k].problem
      const count =
        interactive && k === "food"
          ? btn("food", String(s.food), "food", "supply", es.foodPlan)
          : `<span title="${es[k]}">${icon(k)}${s[k]}</span>`
      return count + (problem ? btn(`alert:${k}`, "!", undefined, "warning", es.problems[problem]) : "")
    })
    .join("")}</div>`
const issue = (problem?: Problem) => (problem ? `<p class="issue">${es.problems[problem]}</p>` : "")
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
    row(es.daily, consumption(s)) +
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
       return `<div class="slot">${btn(`open:${i}`, `<span>${escapeText(slot.state.seed)}${slot.id.startsWith("auto-") ? ` · ${es.auto}` : ""}<small>${d.season} ${d.day} · ${es.year} ${d.year} · ${d.time} · ${new Date(slot.at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}</small></span>`, undefined, "", `${es.load}`)}${small(`download:${i}`, "export", es.export)}${small(`delete:${i}`, "delete", es.delete)}</div>`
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
 <div id="hint"></div><div id="legend" class="bar"></div><aside class="card"></aside>
 <footer><nav class="bar tools">${(["gather", "build", "automation", "events"] as const).map((k, i) => btn(k, es[k], k, "", es[k] + [" (R)", " (B)", "", " (L)"][i])).join("")}</nav></footer>
 <div id="camera" class="bar">${small("soil", "fertility", es.soil)}${small("center", "center", `${es.center} (C)`)}${small("guide", "guide", es.guide)}</div>`
}
const ageLabel = (p: Person) => (p.age === 1 ? es.oneYear : `${p.age} ${es.years}`)
const activity = (p: Person) =>
  p.indoors
    ? es.atHome
    : p.job?.action === "chat" && !p.job.progress && !p.job.route.length
      ? es.awaiting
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
function goal(g: Good, n: number, mill = 0, v?: View) {
  const report = v && diagnose(v.game.world, g),
    problem = report?.problem
  const label = mill ? es.local : es[g]
  const status = report ? es.report[!n && !problem && v && !target(v.game.s, g) ? "off" : report.status] : ""
  const actual = v ? reserve(v.game.s)[g] : ""
  return `<label class="goal" title="${mill ? es.pool : es.goalHelp}"><span><small>${icon(g)}${label}</small><span class="phase">${status}</span></span><b>${actual}</b><input type="number" min="0" max="9999" aria-label="${es[g]}" data-goal="${g}" data-mill="${mill}" value="${n}"></label>${issue(problem)}`
}
export const buildingName = (b: Site) => b.name || `${es[b.kind]} ${b.serial}`
const display = (b: Site) => escapeText(buildingName(b))
function buildingHead(b: Site) {
  return `<header><h2>${display(b)}</h2>${small(`rename:${b.id}`, "edit", es.rename)}${close}</header>${b.name ? `<small>${es[b.kind]} ${b.serial}</small>` : ""}`
}
function zones(s: State, id: number) {
  const mine = s.sites.find((b) => b.id === id)?.kind === "quarry"
  return (
    s.zones
      .filter((z) => id === z.mill)
      .map(
        (z, i) =>
          `<div class="row"><small>${mine ? es.extraction : es.zone} ${i + 1}</small>${small(`redraw:${z.id}`, "edit", es.edit)}${small(`unzone:${z.id}`, "delete", es.delete)}</div>`,
      )
      .join("") +
    (mine && s.zones.some((z) => z.mill === id)
      ? ""
      : btn(`zone:${id}`, mine ? es.extraction : es.zone, mine ? "stone" : "gather"))
  )
}
function assignment(s: State, p: Person) {
  if (!adult(p)) return ""
  const available = workplaces(s)
  const choices = available
    .map((b) => {
      const team = workers(s, b.id)
      if (team.length === centerSpec(b)?.slots && p.workplace !== b.id)
        return team
          .map(
            (a) =>
              `<option value="${b.id}" data-replace="${a.id}">${display(b)} · ${es.replace} ${escapeText(a.name)}</option>`,
          )
          .join("")
      return options([[b.id, buildingName(b)]], p.workplace)
    })
    .join("")
  return (
    row(
      es.profession,
      p.workplace
        ? available.find((b) => b.id === p.workplace)?.kind === "field"
          ? es.farmer
          : available.find((b) => b.id === p.workplace)?.kind === "quarry"
            ? es.mason
            : es.logger
        : es.villager,
    ) +
    (available.length
      ? `<label class="row">${es.workplace}<select data-center="${p.id}">${options([[0, es.unhoused]], p.workplace) + choices}</select></label>`
      : "")
  )
}
function character(p: Person, s: State) {
  const strongest = (Object.keys(p.traits) as (keyof Person["traits"])[]).sort(
    (a, b) => p.traits[b] - p.traits[a],
  )[0]
  const familiar = s.people
    .filter((a) => p.affinity[a.id] > 0)
    .sort((a, b) => p.affinity[b.id] - p.affinity[a.id])[0]
  const skills = (Object.keys(p.skills) as (keyof Person["skills"])[]).sort(
    (a, b) => p.skills[b] - p.skills[a],
  )
  return `<details id="traits${p.id}"><summary title="${es.personality}">${es.disposition[strongest]}</summary>${(Object.keys(p.traits) as (keyof Person["traits"])[]).map((k) => meter(es.traits[k], p.traits[k] * 100)).join("")}${familiar ? row(es.friends, escapeText(familiar.name)) : ""}</details><details id="skills${p.id}"><summary>${es.aptitude} · ${es.skills[skills[0]]}</summary>${skills.map((k) => meter(es.skills[k], p.skills[k] * 100)).join("")}</details>`
}
function status(v: View, p: Person) {
  const j = p.job,
    s = v.game.s
  if (p.rest) return ""
  if (
    adult(p) &&
    phase(p, s.clock, s.hours) === "work" &&
    (!j || j.action === "walk" || j.action === "homeTime" || j.action === "visit")
  ) {
    const results = goods.map((g) => diagnose(v.game.world, g))
    const problem = results.find((r) => r.problem)?.problem
    if (problem) return row(es.jobs, es.report.pending) + issue(problem)
    if (!j?.route.length)
      return row(es.jobs, results.some((r) => r.status === "enough") ? es.enough : es.pauseWork)
  }
  if (j?.action === "chat" || j?.action === "observe") {
    const other = s.people.find((a) => a.id === j.target)
    return other
      ? row(
          j.action === "observe" ? es.activities.observe : j.progress ? es.companionship : es.meeting,
          escapeText(other.name),
        )
      : ""
  }
  if (j) {
    if (j.action === "collect") return row(es.destination, es.map[j.item])
    if (j.action === "plant") return row(es.destination, es.plant)
    const plot = s.plots.find((t) => t.id === j.target)
    const id = j.source || plot?.farm || j.target
    const deposit = s.stores.find((t) => t.id === id)
    const site = deposit ? warehouse(s, deposit) : s.sites.find((t) => t.id === id)
    if (site) return row(es.destination, display(site))
    if (deposit) return row(es.destination, deposit.id === 2 ? es.pile : es.recovery)
    return j.route.length ? row(es.destination, es.activities[j.action]) : ""
  }
  return ""
}
function meter(label: string, value: number, warm = false) {
  const title = `${label} · ${Math.round(value)}%`
  const symbol: Icon =
    label === es.energy
      ? "energy"
      : label === es.hungry
        ? "food"
        : label === es.wellbeing
          ? "heart"
          : label === es.skills.stone
            ? "stone"
            : label === es.skills.wood
              ? "wood"
              : label === es.skills.farm
                ? "field"
                : label === es.skills.gather
                  ? "gather"
                  : label === es.skills.build
                    ? "build"
                    : label === es.skills.transport
                      ? "transport"
                      : label === es.traits.social
                        ? "people"
                        : label === es.traits.duty
                          ? "clock"
                          : label === es.traits.industry
                            ? "build"
                            : label === es.traits.vigor
                              ? "energy"
                              : "center"
  return `<span class="attribute" title="${title}" aria-label="${title}">${icon(symbol)}<span class="meter" role="meter" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100" aria-label="${label}"><i style="width:${value}%;background:${warm ? "#d8955e" : "#78a665"}"></i></span><small>${Math.round(value)}</small></span>`
}
function filters(b: Site) {
  return `<h3>${es.accept}</h3><div class="filters">${goods.map((g) => `<button data-action="filter:${g}" aria-pressed="${!b.refused.includes(g)}" title="${es[g]}">${icon(g)}${es[g]}</button>`).join("")}</div>`
}
function staff(s: State, b: Site) {
  const team = workers(s, b.id),
    slots = centerSpec(b)?.slots ?? 0
  const skill = b.kind === "field" ? "farm" : b.kind === "quarry" ? "stone" : "wood"
  const candidates = s.people
    .filter((p) => adult(p) && p.workplace !== b.id)
    .sort((a, b) => b.skills[skill] - a.skills[skill])
  return (
    row(
      b.kind === "field" ? es.farmer : b.kind === "quarry" ? es.mason : es.logger,
      fraction(team.length, slots),
    ) +
    Array.from({ length: slots }, (_, i) => {
      const current = team[i],
        replace = current?.id ?? 0
      const option = (p: Person) => {
        const center = s.sites.find((t) => t.id === p.workplace)
        return `<button data-action="staff:${b.id}:${p.id}:${replace}" class="candidate"><span>${escapeText(p.name)}${center ? `<small>${display(center)}</small>` : ""}</span>${meter(es.skills[skill], 100 * p.skills[skill])}</button>`
      }
      return `<details id="seat${b.id}-${i}"><summary title="${es.candidates}">${current ? `${escapeText(current.name)} · ${percent(current.skills[skill])}` : `${es.vacant} ${i + 1}`}</summary>${current ? btn(`staff:${b.id}:0:${replace}`, es.removeWorker, "close") : ""}${candidates.map(option).join("")}</details>`
    }).join("")
  )
}
function millPanel(s: State, b: Site) {
  const state = millState(s, b)
  return (
    buildingHead(b) +
    row(es.state, state === "zone" ? es.noZone : es[state]) +
    staff(s, b) +
    row(es.production, b.produced) +
    row(es.bag, fraction(b.output, centers.mill.limit)) +
    goal("wood", b.goal, b.id) +
    row(es.target, target(s, "wood")) +
    zones(s, b.id)
  )
}
function farmPanel(s: State, b: Site) {
  const cells = s.plots.filter((t) => t.farm === b.id)
  const base = staff(s, b) + row(es.harvested, b.produced)
  if (!cells.length) return base + btn(`crop:${b.id}`, es.cropZone, "new")
  const id = cells[0].id
  const total = (fn: (t: (typeof cells)[number]) => number) => cells.reduce((n, t) => n + fn(t), 0)
  const phases = new Map<string, number>()
  for (const t of cells) {
    const task = fieldTask(t)
    const what = task ? es.cropJobs[task] : es.crops.grow
    phases.set(what, (phases.get(what) ?? 0) + 1)
  }
  return (
    base +
    row(es.cells, cells.length) +
    row(es.soil, `${Math.round(total((t) => t.fertility) / cells.length)}%`) +
    row(es.forecast, icon("food") + total(forecast)) +
    [...phases].map(([label, n]) => row(label, n)).join("") +
    `<details id="soil${id}"><summary>${es.cropZone}</summary>${cells.map((t, i) => row(`${String(i + 1)} · ${t.fertility}%`, t.fieldWork ? percent(t.fieldWork / effort(t)) : t.crop === "grow" ? `${percent(t.growth / cropTime(t))} · ${duration(cropTime(t) - t.growth)}` : es.crops[t.crop])).join("")}</details><div class="row">${btn(`resize:${id}`, es.edit, "edit")}${small(`removePlot:${id}`, "delete", es.delete)}</div>`
  )
}
function schedulePanel(v: View) {
  const s = v.game.s
  return `${head(es.schedule)}<div class="brushes">${periods.map((k) => `<button class="${k}" aria-pressed="${v.brush === k}" data-action="brush:${k}">${es.hours[k]}</button>`).join("")}</div><div class="hours">${s.hours.map((k, i) => `<button class="${k}" data-action="hour:${i}" title="${i}:00 · ${es.hours[k]}">${String(i).padStart(2, "0")}</button>`).join("")}</div><small>${es.clockHelp}</small>${btn("resetHours", es.reset, "clock")}`
}

const residentLink = (s: State, id: number, tree = false) => {
  const a = personById(s, id)
  if (!a) return ""
  return `<button data-action="${tree ? "tree" : "person"}:${id}" class="relative ${"died" in a ? "past" : ""}">${escapeText(a.name)}${"died" in a ? " †" : ""}</button>`
}
function familyTree(s: State, p: Person) {
  const everyone = [...s.people, ...s.departed]
  const band = (title: string, ids: number[]) =>
    ids.length
      ? `<section><small>${title}</small><div>${ids.map((id) => residentLink(s, id, true)).join("")}</div></section>`
      : ""
  const grandparents = [...new Set(p.parents.flatMap((id) => personById(s, id)?.parents ?? []))]
  const siblings = everyone.filter((a) => a.id !== p.id && a.parents.some((id) => p.parents.includes(id)))
  const partners = everyone.filter(
    (a) =>
      a.id === p.partner ||
      a.partner === p.id ||
      s.events.some(
        (e) => e.key === "couple" && e.actors?.includes(a.id) && e.actors.includes(p.id) && a.id !== p.id,
      ),
  )
  const children = everyone.filter((a) => a.parents.includes(p.id))
  return (
    head(es.kin) +
    `<div class="lineage">${band(es.grandparents, grandparents)}${band(es.parent, p.parents)}<section class="focus">${residentLink(s, p.id)}<small>${ageLabel(p)}</small></section>${band(
      partners.length > 1 ? es.partners : es.relations.partner,
      partners.map((a) => a.id),
    )}${band(
      es.offspring,
      children.map((a) => a.id),
    )}${band(
      es.siblings,
      siblings.map((a) => a.id),
    )}</div>`
  )
}
function socialPanel(s: State, p: Person) {
  const links = [...s.people, ...s.departed]
    .filter(
      (a) =>
        a.id !== p.id &&
        (p.contacts[a.id] ||
          p.affinity[a.id] ||
          a.parents.includes(p.id) ||
          p.parents.includes(a.id) ||
          p.partner === a.id),
    )
    .sort((a, b) => (p.affinity[b.id] ?? 0) - (p.affinity[a.id] ?? 0))
  const f = s.families.find((t) => t.adults.includes(p.id))
  const familyLinks = (label: string, ids: number[]) =>
    ids.length ? row(label, ids.map((id) => residentLink(s, id)).join(" ")) : ""
  return (
    familyLinks(es.relations.partner, p.partner ? [p.partner] : []) +
    familyLinks(es.parent, p.parents) +
    familyLinks(
      es.offspring,
      links.filter((a) => a.parents.includes(p.id)).map((a) => a.id),
    ) +
    (p.guardian && !p.parents.includes(p.guardian) ? row(es.guard, residentLink(s, p.guardian)) : "") +
    (f?.due ? row(es.expect, duration(Math.max(0, f.due - s.clock))) : "") +
    btn(`tree:${p.id}`, es.kin, "tree") +
    (links.length
      ? `<details id="links${p.id}"><summary>${es.links} · ${links.length}</summary>${links.map((a) => row(residentLink(s, a.id), es.relations[relationship(s, p, a)])).join("")}</details>`
      : "") +
    (p.memories.length
      ? `<details id="mem${p.id}"><summary>${es.memories}</summary>${p.memories.map((m) => row(es.memory[m.kind], m.other ? residentLink(s, m.other) : date(m.clock).season)).join("")}</details>`
      : "")
  )
}
function personPanel(v: View, p: Person) {
  const following = p.id === v.follow
  return (
    head(escapeText(p.name)) +
    `<div class="daily">` +
    row(`${ageLabel(p)}<br><small>${es.stages[stage(p)]}</small>`, activity(p)) +
    `<small>${es.phases[phase(p, v.game.s.clock, v.game.s.hours)]}</small>` +
    status(v, p) +
    "</div>" +
    meter(es.energy, p.energy) +
    meter(es.hungry, p.hunger, true) +
    meter(es.wellbeing, wellbeing(p)) +
    assignment(v.game.s, p) +
    row(es.home, p.home ? display(v.game.s.sites.find((b) => b.id === p.home) as Site) : es.unhoused) +
    (p.independent ? `<small>${es.pendingHome}</small>` : "") +
    socialPanel(v.game.s, p) +
    (adult(p) ? row(es.bag, fraction(used(p.bag) + p.raw, capacity)) + counts(p.bag) : "") +
    (p.raw ? row(es.raw, p.raw) : "") +
    character(p, v.game.s) +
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
        if (e.actors?.length)
          return `<div class="event"><small>${d.season} ${d.day} · ${es.year} ${d.year} · ${d.time}</small>${es.eventTitle[e.key]}<div>${e.actors.map((id) => residentLink(s, id)).join("")}</div></div>`
        return `<p class="event"><small>${d.season} ${d.day} · ${es.year} ${d.year} · ${d.time}</small>${typeof name === "string" ? `${es.log[e.key]} · ${name}` : `${escapeText(e.detail)} ${es.log[e.key]}`}</p>`
      })
      .join("")
  )
}
export function panel(v: View, mode: string) {
  const s = v.game.s
  if (mode === "hours") return schedulePanel(v)
  if (mode === "rename") {
    const b = s.sites.find((t) => t.id === v.active)
    if (!b) return ""
    return `${head(es.rename)}<input id="building-name" maxlength="36" value="${display(b)}">${btn("name", es.saveName, "save", "primary")}${btn("defaultName", es.normalName, "back")}`
  }
  if (mode === "automation")
    return (
      head(es.maintain) +
      `<div class="goal"><span></span><small>${es.current}</small><small>${es.target}</small></div>` +
      goods.map((g) => goal(g, s.goals[g], 0, v)).join("") +
      (target(s, "wood") > s.goals.wood ? row(es.mill, target(s, "wood")) : "")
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
      row(es.adults, fraction(s.people.filter((a) => adult(a) && a.home).length, housing(s))) +
      row(es.children, s.people.filter((a) => !adult(a)).length) +
      row(
        es.vacancies,
        homes(s).reduce((n, b) => n + occupancy(s, b).free, 0),
      ) +
      btn("hours", es.schedule, "clock") +
      row(
        es.immigration,
        migration(s) === "welcome" ? duration(arrivalTime(s) - s.welcome) : es.arrivals[migration(s)],
      ) +
      row(es.daily, `${icon("food")} ${consumption(s)}`) +
      row(es.autonomy, duration(availableDays(s) * day)) +
      `<select id="ageFilter" aria-label="${es.all}">${Object.entries({ all: es.all, ...es.stages })
        .map(([k, label]) => `<option value="${k}" ${k === v.ageFilter ? "selected" : ""}>${label}</option>`)
        .join("")}</select>` +
      s.people
        .filter((p) => v.ageFilter === "all" || v.ageFilter === stage(p))
        .map((p) => {
          const job = s.sites.find((b) => b.id === p.workplace)
          const profession = job ? es[centerSpec(job)?.profession ?? "villager"] : adult(p) ? es.villager : ""
          return `<div class="worker">${btn(`person:${p.id}`, escapeText(p.name), job?.kind ?? (adult(p) ? "people" : "child"), "", es.center)}${meter(es.wellbeing, wellbeing(p))}<small>${p.age} · ${es.stages[stage(p)]} ${profession ? ` · ${profession}` : ""}</small></div>`
        })
        .join("") +
      (s.people.length === 1 ? `<p>${es.homeHint}</p>` : "")
    )
  if (mode === "events") return history(s)
  const person = personById(s, v.active)
  if (person && mode === "tree") return familyTree(s, person)
  if (person && "died" in person) {
    const d = date(Number(person.died))
    return (
      head(`${escapeText(person.name)} †`) +
      row(es.dead, `${d.season} ${d.day} · ${es.year} ${d.year}`) +
      row(es.stages[stage(person)], ageLabel(person)) +
      socialPanel(s, person)
    )
  }
  if (person) return personPanel(v, person)
  const b = s.sites.find((t) => t.id === v.active)
  if (b) {
    const spec = plans[b.kind]
    const cause = v.game.blocked.has(b.id) ? "site" : siteProblem(v.game.world, b)
    let html = buildingHead(b) + issue(cause)
    if (!b.finished) {
      const problems = new Set<Problem>()
      if (!cause)
        for (const g of ["wood", "stone"] as const) {
          if (spec[g] <= b.delivered[g]) continue
          const report = diagnose(v.game.world, g)
          if (report.problem && (report.problem !== "site" || report.site === b.id))
            problems.add(report.problem)
        }
      return (
        html +
        row(es.wood, `${b.delivered.wood} / ${spec.wood}`) +
        row(es.stone, `${b.delivered.stone} / ${spec.stone}`) +
        row(es.jobs, `${Math.floor((b.work / spec.time) * 100)}%`) +
        (b.kind === "store" ? filters(b) : "") +
        [...problems].map(issue).join("") +
        (problems.has("zone") ? btn("gather", es.gather, "wood") : "") +
        btn(`cancel:${b.id}`, es.cancel, "close")
      )
    }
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
    if (b.kind === "mill") {
      const issueHere = cause ?? diagnose(v.game.world, "wood").problem
      html =
        millPanel(s, b) +
        issue(
          issueHere === "staff" || (issueHere === "zone" && millState(s, b) === "zone")
            ? undefined
            : issueHere,
        )
    }
    if (b.kind === "quarry") {
      const z = s.zones.find((z) => z.mill === b.id)
      const remaining = z
        ? [...rectangle(z, z.end)].filter((t) => v.game.world.item(t) === "stone").length
        : 0
      html +=
        staff(s, b) +
        row(es.mined, b.produced) +
        row(es.rocks, remaining) +
        workers(s, b.id)
          .map((a) => row(escapeText(a.name), activity(a)))
          .join("") +
        zones(s, b.id)
    }
    if (b.kind === "field") html += farmPanel(s, b)
    if (b.kind === "hut") {
      const o = occupancy(s, b),
        people = [...o.adults, ...o.minors]
      const family =
        o.minors.length || o.adults.some((a) => a.partner && o.adults.some((q) => q.id === a.partner))
      html +=
        row(
          es.state,
          o.crowded ? es.crowded : family ? es.familyHome : people.length ? es.sharedHome : es.vacant,
        ) +
        row(es.adults, fraction(o.adults.length, beds)) +
        row(es.children, fraction(o.minors.length, cfg.childBeds))
      if (o.reserved) html += row(es.reserved, o.reserved)
      for (const p of people)
        html += row(residentLink(s, p.id), p.partner ? residentLink(s, p.partner) : es.stages[stage(p)])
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
    const t = s.plants[key(v.selected)]
    const stage = v.game.world.stage(v.selected)
    if (t && stage && !item)
      return (
        head(es[stage]) +
        (t.planted === null
          ? row(es.progress, percent(t.work / plantTime)) + btn(`cancel:${t.id}`, es.cancel, "close")
          : row(es.remaining, duration(t.planted + maturity - s.clock)))
      )
    if (removed && !item)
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
        (t?.planted != null && stage === "young"
          ? row(es.remaining, duration(t.planted + maturity - s.clock))
          : "") +
        row(es.state, status) +
        (worker ? row(es.worker, escapeText(worker.name)) : "") +
        (o && (task || o.progress) ? row(es.progress, percent(o.progress / cutTime(item))) : "") +
        btn(o ? `cancel:${o.id}` : "mark", o ? es.undo : es.designate, "gather")
      )
    }
  }
  return ""
}
