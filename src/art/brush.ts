export type Ctx = CanvasRenderingContext2D
export const tile = 56
export const tau = Math.PI * 2
export function dice(seed: number) {
  let s = seed | 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0
    return (s >>> 0) / 4294967296
  }
}
export function oval(c: Ctx, color: string, x: number, y: number, w: number, h: number, angle = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, tau)
  c.fill()
}
export function shape(c: Ctx, color: string, ...p: number[]) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.closePath()
  c.fill()
}
export function line(c: Ctx, color: string, width: number, ...p: number[]) {
  c.beginPath()
  c.lineCap = "round"
  c.lineJoin = "round"
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
export function box(c: Ctx, color: string, x: number, y: number, w: number, h: number, r = 1) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = color
  c.fill()
}
export function light(c: Ctx, color: string, x: number, y: number, r: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + "00")
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function shade(c: Ctx, w: number, h: number) {
  for (let i = 0; i < 5; i++) oval(c, "#26452914", w * 0.15, 2, w * (1 - i * 0.1), h * (1 - i * 0.1))
}
const cache = new Map<string, HTMLCanvasElement>()
export function stamp(c: Ctx, key: string, paint: (ctx: Ctx) => void) {
  let canvas = cache.get(key)
  if (!canvas) {
    canvas = document.createElement("canvas")
    canvas.width = 400
    canvas.height = 420
    const ctx = canvas.getContext("2d") as Ctx
    ctx.scale(2, 2)
    ctx.translate(100, 155)
    paint(ctx)
    cache.set(key, canvas)
  }
  c.drawImage(canvas, -100, -155, 200, 210)
}
