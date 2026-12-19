import { tile } from "../art/brush"
import { type Tool, View } from "../art/view"
import { decode, download, list, remove, type Slot, save, slotId, upload } from "../save"
import { arable, plotAt, survey } from "../sim/agriculture"
import { defaultHours, type Period } from "../sim/content"
import { diagnose, reports } from "../sim/diagnostics"
import { housing } from "../sim/economy"
import { adult, personById } from "../sim/history"
import { road, segment } from "../sim/land"
import { type Good, key, type Pos, round, type State } from "../sim/model"
import { inside } from "../sim/navigation"
import { assign, mills } from "../sim/production"
import { fresh, Game, hour, reserve, Timer } from "../sim/settlement"
import { date, es } from "./es"
import { icon } from "./icons"
import { btn, counts, head, hud, mainMenu, panel, slots, small } from "./panels"

const el = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector(selector) as T
function html(selector: string, value: string) {
  const target = el(selector)
  if (target.innerHTML !== value && target.dataset.value !== value) {
    const expanded = Array.from(target.querySelectorAll("details[open]")).map((d) => d.id)
    const scroll = target.scrollTop
    target.innerHTML = value
    for (const d of target.querySelectorAll("details")) if (expanded.includes(d.id)) d.open = true
    target.scrollTop = scroll
    target.dataset.value = value
  }
}
function scene() {
  return new View(new Game({ ...fresh("Valle de Ne"), generator: 1 }), true)
}
const file = el<HTMLInputElement>("#file")
const root = el("#ui")
export class App {
  view = scene()
  timer = new Timer()
  private keys = new Set<string>()
  private modal = ""
  private pane = ""
  private entries: Slot[] = []
  private autoslot = ""
  private lastSpeed: State["speed"] = 1
  private lastSave = 0
  private refresh = 0
  private lastToast = 0
  private down?: Pos
  private moved = false
  private painting = false
  private startCamera = { x: 0, y: 0 }
  private initialZoom = 1
  motion = true
  time = 0
  constructor(canvas: HTMLCanvasElement) {
    this.home()
    root.addEventListener("click", (e) => {
      const action = (e.target as HTMLElement).closest("button")?.dataset.action
      if (action) this.action(action).catch(() => this.toast(es.error))
    })
    const paint = (e: PointerEvent) => {
      if (!(e.buttons & 1) || this.pane !== "hours") return
      const cell = (e.target as HTMLElement).closest<HTMLButtonElement>(".hours button")
      if (!cell) return
      const n = Number(cell.dataset.action?.split(":")[1])
      const game = this.view.game
      this.painting = true
      game.paintHour(n, this.view.brush)
      cell.title = `${n}:00 · ${es.hours[this.view.brush]}`
      cell.className = this.view.brush
    }
    root.addEventListener("pointerdown", paint)
    root.addEventListener("pointerover", paint)
    const stopPainting = () => {
      this.painting = false
    }
    window.addEventListener("pointerup", stopPainting)
    window.addEventListener("pointercancel", stopPainting)
    window.addEventListener("blur", stopPainting)
    root.addEventListener("change", (e) => {
      const target = e.target as HTMLSelectElement
      const game = this.view.game,
        data = target.dataset,
        value = Number(target.value)
      if (target.id === "ageFilter") this.view.ageFilter = target.value
      if (data.goal) game.goal(data.goal as Good, value, Number(data.mill))
      if (data.center)
        assign(game.s, Number(data.center), value, Number(target.selectedOptions[0].dataset.replace) || 0)

      if (target.closest("aside")) {
        target.blur()
        this.render()
      }
      if (target.id === "zoom") {
        this.initialZoom = Number(target.value)
        if (!this.view.menu) this.view.target = this.initialZoom
      }
      if (target.id === "motion") this.motion = target.value === "on"
    })
    file.onchange = async () => {
      const selected = file.files?.[0]
      if (!selected) return
      file.value = ""
      try {
        const migrated = await upload(selected)
        await this.action("load")
        this.toast(migrated.legacy ? es.migrated : es.imported)
      } catch {
        this.toast(es.invalid)
      }
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden || this.view.menu) return
      this.keys.clear()
      this.view.game.s.speed = 0
      this.render()
      void this.auto()
    })
    window.addEventListener("blur", () => this.keys.clear())
    window.addEventListener("keydown", (e) => this.keyboard(e))
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()))
    canvas.oncontextmenu = (e) => {
      e.preventDefault()
      this.close()
    }
    canvas.onwheel = (e) => {
      e.preventDefault()
      if (this.modal || this.view.menu) return
      this.view.target = Math.min(2.1, Math.max(0.61, this.view.target * Math.exp(-e.deltaY * 0.0012)))
    }
    canvas.onpointerdown = (e) => {
      if (this.view.menu || this.modal || e.button === 2) return
      canvas.setPointerCapture(e.pointerId)
      const v = this.view
      this.down = { x: e.clientX, y: e.clientY }
      this.moved = false
      this.startCamera = { x: v.x, y: v.y }
      this.hover(e)
      if (v.tool && ["gather", "zone", "road", "erase", "crop"].includes(v.tool) && e.button === 0)
        v.drag = v.hover
    }
    canvas.onpointermove = (e) => {
      const v = this.view
      if (this.down) {
        const x = e.clientX - this.down.x,
          y = e.clientY - this.down.y
        if (Math.hypot(x, y) > 4) this.moved = true
        if (this.moved && !v.drag)
          v.center({ x: this.startCamera.x - x / v.zoom / tile, y: this.startCamera.y - y / v.zoom / tile })
      }
      this.hover(e)
    }
    canvas.onpointerleave = () => {
      if (!this.down) this.view.hover = undefined
    }
    canvas.onpointerup = (e) => {
      if (!this.down) return
      this.hover(e)
      const v = this.view
      if (v.drag && v.hover && (v.tool === "zone" || v.tool === "crop")) {
        const owner = v.zoneMill
        const changing = v.tool === "crop" && v.zoneId
        if (!changing || confirm(es.clearPlot)) {
          const result =
            v.tool === "crop"
              ? v.game.plot(v.drag, v.hover, owner, v.zoneId)
              : v.game.zone(v.drag, v.hover, owner, v.zoneId)
          if (result) {
            this.clear()
            v.active = owner
            v.selected = v.game.s.sites.find((b) => b.id === owner)
            this.pane = "object"
            this.render()
          } else
            this.toast(v.tool === "crop" ? es.invalidField : v.tool === "zone" ? es.tooLarge : es.unsuitable)
        }
      } else if (v.drag && v.hover && (v.tool === "road" || v.tool === "erase")) {
        for (const t of segment(v.drag, v.hover)) road(v.game.world, t, v.tool === "erase")
      } else if (v.drag && v.hover) {
        let n = 0
        for (let x = Math.min(v.drag.x, v.hover.x); x <= Math.max(v.drag.x, v.hover.x); x++)
          for (let y = Math.min(v.drag.y, v.hover.y); y <= Math.max(v.drag.y, v.hover.y); y++)
            if (v.game.designate({ x, y })) n++
        this.toast(n ? `${es.marked} · ${n}` : es.none)
      } else if (!this.moved && e.button === 0) this.click(v.point(e.clientX, e.clientY))
      this.down = undefined
      v.drag = undefined
    }
    canvas.onpointercancel = () => {
      this.down = undefined
      this.view.drag = undefined
    }
  }
  private hover(e: PointerEvent) {
    const v = this.view,
      p = v.point(e.clientX, e.clientY)
    const next = v.tool === "gather" ? v.resource(p) : round(p)
    if (v.hover && key(next) === key(v.hover)) return
    v.hover = next
    v.reason =
      v.tool &&
      v.tool !== "crop" &&
      v.tool !== "zone" &&
      v.tool !== "road" &&
      v.tool !== "erase" &&
      v.tool !== "gather"
        ? v.game.placement(v.tool, v.hover)
        : null
  }
  private click(point: Pos) {
    const v = this.view,
      s = v.game.s
    if (
      v.tool &&
      v.tool !== "crop" &&
      v.tool !== "zone" &&
      v.tool !== "road" &&
      v.tool !== "erase" &&
      v.tool !== "gather"
    ) {
      const reason = v.game.placement(v.tool, round(point))
      if (reason) {
        this.toast(es[reason])
        return
      }
      const b = v.game.place(v.tool, round(point))
      this.clear()
      if (b) {
        v.active = b.id
        v.selected = round(point)
        this.pane = "object"
        this.toast(es.placed)
      }
    } else {
      this.clear()
      const person = v.hit(point),
        p = round(point)
      const plot = plotAt(s, p)
      const object =
        s.sites.find((b) => inside(p, b) || b.id === plot?.farm) ?? s.stores.find((t) => key(t) === key(p))
      v.active = person?.id ?? object?.id ?? 0
      if (!person)
        v.selected =
          object || s.plants[key(p)]
            ? p
            : v.game.world.item(v.resource(point))
              ? v.resource(point)
              : undefined
      this.pane = "object"
    }
    this.render()
  }
  private keyboard(e: KeyboardEvent) {
    const k = e.key.toLowerCase()
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (k === "escape") {
      this.close()
      return
    }
    if (this.pane === "rename" && k === "enter") {
      void this.action("name")
      return
    }
    if (e.target instanceof HTMLInputElement && e.target.dataset.goal && k === "enter") {
      e.target.blur()
      return
    }
    if (this.modal === "new" && k === "enter" && e.target instanceof HTMLInputElement) {
      void this.action("start")
      return
    }
    if (
      this.view.menu ||
      this.modal ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement
    )
      return
    if (
      e.target instanceof HTMLButtonElement &&
      (k === " " || k === "enter") &&
      e.target.matches(":focus-visible")
    )
      return
    this.keys.add(k)
    const cmd: Record<string, string> = {
      " ": "pause",
      "1": "speed:1",
      "2": "speed:2",
      "3": "speed:5",
      "4": "speed:10",
      r: "gather",
      b: "build",
      p: "people",
      l: "events",
      c: "center",
    }
    if (cmd[k]) {
      e.preventDefault()
      if (!e.repeat) void this.action(cmd[k])
    }
  }
  update(dt: number) {
    const v = this.view
    if (!this.modal && !v.menu && !document.hidden) {
      this.timer.update(v.game, dt)
      const has = (a: string, b: string) => Number(this.keys.has(a) || this.keys.has(b))
      const x = has("d", "arrowright") - has("a", "arrowleft"),
        y = has("s", "arrowdown") - has("w", "arrowup")
      if (x || y) v.center({ x: v.x + (x * dt * 9) / v.zoom, y: v.y + (y * dt * 9) / v.zoom })
      v.update(dt)
      this.refresh += dt
      if (this.refresh > 0.25) {
        this.render()
        this.refresh = 0
      }
      if (performance.now() - this.lastSave > 60000) void this.auto()
    }
    if (v.menu || (!this.modal && v.game.s.speed)) this.time += dt
    v.motion = this.motion
  }
  private async auto() {
    this.lastSave = performance.now()
    if (this.view.menu) return
    try {
      await save(this.view.game.s, this.autoslot)
      return true
    } catch {
      this.toast(es.error)
      return false
    }
  }
  private async home() {
    this.clear()
    this.view = scene()
    this.modal = ""
    root.innerHTML = mainMenu(false)
    try {
      this.entries = await list()
      if (this.view.menu && !this.modal) root.innerHTML = mainMenu(this.entries.length > 0)
    } catch {
      this.toast(es.error)
    }
  }
  private start(s: State, slot = "") {
    this.clear()
    this.modal = ""
    this.timer = new Timer()
    this.view = new View(new Game(s))
    this.view.zoom = this.view.target = this.initialZoom
    this.autoslot = slot.startsWith("auto-") ? slot : `auto-${slotId()}`
    this.lastSpeed = s.speed || 1
    root.innerHTML = hud()
    this.render()
    void this.auto()
  }
  private clear() {
    this.pane = ""
    this.view.hover = undefined
    this.view.tool = null

    this.view.zoneId = this.view.zoneMill = 0
    this.view.selected = undefined
    this.view.active = 0
    this.view.drag = undefined
    this.down = undefined
  }
  private close() {
    if (this.modal) {
      this.modal = ""
      el("#veil")?.remove()
      if (this.view.menu) root.innerHTML = mainMenu(this.entries.length > 0)
    } else if (!this.view.menu) {
      if (this.pane || this.view.tool) this.clear()
      else this.dialog("menu")
    }
    this.render()
  }
  private toast(text: string) {
    const target = el("#toast")
    target.textContent = text
    target.classList.add("visible")
    window.clearTimeout(this.lastToast)
    this.lastToast = window.setTimeout(() => target.classList.remove("visible"), 2700)
  }
  private dialog(mode: string) {
    this.down = undefined
    this.view.drag = undefined
    this.modal = mode
    this.keys.clear()
    const dialog = el("#veil") ?? document.createElement("div")
    dialog.id = "veil"
    let text = ""
    if (mode === "new") {
      text =
        head(es.new) +
        `<label>${es.seed}<input id="seed" maxlength="64" autocomplete="off" value="Ne-${Math.random().toString(36).slice(2, 8)}"></label>` +
        btn("start", es.start, "continue", "primary")
    } else if (mode === "load") {
      text = slots(this.entries)
      if (!this.view.menu)
        text += btn("manual", es.manual, "save", "primary") + btn("export", es.export, "export")
    } else if (mode === "guide") text = head(es.guide) + es.help.map((t) => `<p>${t}</p>`).join("")
    else if (mode === "options")
      text =
        head(es.options) +
        `<label class="row">${es.zoom}<select id="zoom">${[0.8, 1, 1.25, 1.5].map((n) => `<option value="${n}" ${this.initialZoom === n ? "selected" : ""}>${n * 100}%</option>`).join("")}</select></label><label class="row">${es.motion}<select id="motion"><option value="on">${es.yes}</option><option value="off" ${this.motion ? "" : "selected"}>${es.no}</option></select></label>` +
        btn("guide", es.guide, "guide")
    else
      text =
        head(es.menu) +
        btn("close", es.resume, "continue", "primary") +
        btn("load", es.save, "save") +
        btn("options", es.options, "options") +
        btn("guide", es.guide, "guide") +
        btn("leave", es.leave, "back")
    dialog.innerHTML = `<section class="card ${mode}" role="dialog" aria-modal="true">${text}</section>`
    root.append(dialog)
    dialog.onclick = (e) => {
      if (e.target === dialog) this.close()
    }
    if (mode === "new") el<HTMLInputElement>("#seed").select()
  }
  private async action(action: string) {
    const [a, arg] = action.split(":"),
      n = Number(arg),
      v = this.view,
      s = v.game.s
    switch (a) {
      case "close":
        this.close()
        return
      case "new":
      case "menu":
      case "options":
      case "guide":
        this.dialog(a)
        return
      case "start":
        this.start(fresh(el<HTMLInputElement>("#seed").value.trim() || "Ne"))
        return
      case "load":
        this.entries = await list()
        this.dialog("load")
        return
      case "continue":
      case "open": {
        const slot = this.entries[n || 0]
        if (!v.menu && !(await this.auto())) return
        try {
          this.start(decode(slot.state), slot.state.version === 6 ? slot.id : "")
          if (slot.state.version !== 6) this.toast(es.migrated)
        } catch {
          this.toast(es.invalid)
        }
        return
      }
      case "delete":
        if (confirm(es.confirm)) {
          await remove(this.entries[n].id)
          await this.action("load")
        }
        return
      case "download":
        download(this.entries[n].state)
        return
      case "import":
        file.click()
        return
      case "manual":
        await save(s)
        await this.action("load")
        this.toast(es.saved)
        return
      case "export":
        download(s)
        return
      case "leave":
        if (await this.auto()) await this.home()
        return
      case "speed":
        s.speed = n as State["speed"]
        this.lastSpeed = s.speed
        break
      case "pause":
        s.speed = s.speed ? 0 : this.lastSpeed
        break
      case "center":
        v.center()
        break
      case "follow":
        v.follow = v.follow === n ? 0 : n
        break
      case "tree":
      case "person": {
        const p = personById(s, n)
        if (p) {
          this.clear()
          if (!("died" in p) && a === "person") v.center(p)
          v.active = n
          this.pane = a === "tree" ? "tree" : "object"
          el("aside").scrollTop = 0
        }
        break
      }
      case "rename":
        this.pane = "rename"
        this.render()
        el<HTMLInputElement>("#building-name").select()
        return
      case "name":
      case "defaultName":
        v.game.rename(v.active, a === "name" ? el<HTMLInputElement>("#building-name").value : "")
        this.pane = "object"
        break
      case "staff": {
        const [, , person, replace] = action.split(":").map(Number)
        assign(s, person, n, replace)
        for (const d of root.querySelectorAll("details")) d.removeAttribute("open")
        break
      }
      case "hours":
        this.pane = "hours"
        break
      case "brush":
        v.brush = arg as Period
        break
      case "hour":
        v.game.paintHour(n, v.brush)
        break
      case "resetHours":
        v.game.setHours(defaultHours())
        break
      case "soil":
        v.soil = !v.soil
        break
      case "removePlot":
        if (confirm(es.clearPlot)) v.game.removePlot(n)
        break
      case "crop":
      case "resize":
      case "zone":

      case "redraw": {
        const plot = a === "resize" ? s.plots.find((t) => t.id === n) : undefined
        const z = a === "redraw" ? s.zones.find((t) => t.id === n) : undefined
        this.clear()
        v.tool = a === "crop" || plot ? "crop" : "zone"
        v.zoneId = z?.id ?? plot?.id ?? 0
        v.zoneMill = z?.mill ?? plot?.farm ?? n
        break
      }
      case "unzone":
        v.game.removeZone(n)
        break
      case "alert": {
        const report = diagnose(v.game.world, arg as Good)
        this.clear()
        if (report.problem) this.toast(es.problems[report.problem])
        if (report.problem === "zone" || report.problem === "forest") {
          const mill = mills(s)[0]
          if (mill) {
            v.active = mill.id
            v.center(mill)
            v.selected = mill
            this.pane = "object"
          } else v.tool = "gather"
        } else if (report.site) {
          const b = s.sites.find((b) => b.id === report.site)
          if (b) {
            v.center(b)
            v.active = b.id
            this.pane = "object"
          }
        } else if (report.problem === "storage" || report.problem === "full") this.pane = "build"
        else if (report.problem === "missing" || report.problem === "access") v.tool = "gather"
        else {
          this.pane = "automation"
        }
        break
      }
      case "automation":
      case "build":
      case "people":
      case "food":
      case "events": {
        const show = this.pane !== a
        this.clear()
        if (show) this.pane = a

        break
      }
      case "gather":
      case "plan": {
        const tool = a === "gather" ? "gather" : (arg as Tool)
        const show = v.tool !== tool
        this.clear()
        if (show) v.tool = tool
        break
      }
      case "demolish":
        v.game.demolish(n)
        break
      case "filter":
        v.game.filter(v.active, arg as Good)
        break
      case "cancel":
        v.game.cancel(n)
        this.clear()
        break
      case "mark":
        if (v.selected) v.game.designate(v.selected)
        break
    }
    this.render()
  }
  private render() {
    const v = this.view,
      s = v.game.s
    if (v.menu) return
    const d = date(s.clock)
    const adults = s.people.filter((p) => adult(p) && p.home).length,
      children = s.people.filter((p) => !adult(p)).length
    html(
      "#inventory",
      counts(reserve(s), reports(v.game.world)) +
        btn(
          "people",
          `${s.people.length} · ${icon("hut")}${adults}/${housing(s)} · ${icon("child")}${children}`,
          "people",
          "",
          `${es.people} · ${es.adults} · ${es.children}`,
        ),
    )
    html(
      "#date",
      icon(hour(s.clock) > 6 && hour(s.clock) < 19 ? "sun" : "moon") +
        `<span>${d.season} ${d.day} · ${es.year} ${d.year}</span><b>${d.time}</b>`,
    )
    html("#speed button", icon(s.speed ? "pause" : "continue"))
    el("#speed button").title = s.speed ? es.pause : es.resume
    el("#speed button").setAttribute("aria-label", el("#speed button").title)
    for (const button of root.querySelectorAll<HTMLButtonElement>("#speed button,.tools button")) {
      const action = button.dataset.action
      button.classList.toggle(
        "on",
        action === `speed:${s.speed}` ||
          action === this.pane ||
          action === v.tool ||
          (action === "build" &&
            !!v.tool &&
            v.tool !== "crop" &&
            v.tool !== "zone" &&
            v.tool !== "road" &&
            v.tool !== "erase" &&
            v.tool !== "gather") ||
          (action === "pause" && !s.speed),
      )
    }
    const hint =
      v.tool === "crop"
        ? es.cultivate
        : v.tool === "zone"
          ? s.sites.find((b) => b.id === v.zoneMill)?.kind === "quarry"
            ? es.extractionTip
            : es.zoneTip
          : v.tool === "road" || v.tool === "erase"
            ? `${es[v.tool]} · ${es.roadTip}`
            : v.tool === "gather"
              ? es.gatherTip
              : v.tool
                ? `${es[v.tool]} · ${es.buildTip}`
                : !s.speed
                  ? es.paused
                  : ""
    const t = v.hover
    const area =
      t && v.tool === "crop" && v.drag
        ? survey(v.game.world, v.drag, t, v.zoneId ? v.zoneMill : 0)
        : undefined
    const value =
      v.showSoil && t && arable(v.game.world, t, v.zoneId ? v.zoneMill : 0)
        ? `${v.game.world.fertility(t)}%`
        : "—"
    const summary = area ? ` · ${es.average} ${area.fertility}% · ${icon("food")} ${area.yieldTotal}` : ""
    el('[data-action="soil"]').classList.toggle("on", v.showSoil)
    html("#legend", v.showSoil ? `<span>${es.soil} · ${value}${summary}</span><div>0 <i></i> 100</div>` : "")
    html("#hint", hint + (v.tool ? small("close", "close", es.close) : ""))
    if (!this.pane) html("aside", "")
    else if (
      !(this.pane === "hours" && this.painting) &&
      !el("aside").querySelector("input:focus,select:focus")
    )
      html("aside", panel(v, this.pane))
    root.classList.toggle("placing", !!v.tool)
  }
}
