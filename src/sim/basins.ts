import { hash, noise } from "./noise"

// Work in a rotated drainage frame. The seams of consecutive catchments
// lie in dry uplands (u) or deep sea (v), never across a river.
export function basins(seed: number) {
  const angle = hash(17, 29, seed) * Math.PI * 2
  const c = Math.cos(angle),
    d = Math.sin(angle)
  const offset = 12 + hash(12, 2, seed) * 3
  const width = 172 + hash(3, 14, seed) * 48,
    height = 222 + hash(8, 41, seed) * 60
  const sin = Math.sin
  return (x: number, y: number, coastOnly = false) => {
    const a = x * c + y * d,
      b = y * c - x * d
    const u = a + offset + 12 * sin(b / 55) * sin(a / 81)
    const v = b + Math.min(1, Math.hypot(a, b) / 80) * (noise(a / 75, b / 83, seed + 7) - 0.5) * 43
    const i = Math.round(u / width),
      j = Math.round(v / height)
    const h = u - i * width,
      t = v - j * height
    const shore = height / 2 - Math.abs(t) - 7 - 44 * noise(u / 86, v / 59, seed + 11) ** 2
    if (coastOnly) return shore
    if (shore < -6) return -5
    const r = hash(i, j, seed),
      q = hash(i, j, seed + 15)
    const sign = r > 0.5 ? 1 : -1
    const z = sign * t
    const head = -height * (0.18 + 0.13 * q)
    const bend = (l: number) =>
      (sin(l / (13 + q * 9) + r * 7) * 10 + sin(l / 7 + r * 10) * 3 + l * (q - 0.5) * 0.24) *
      Math.min(1, Math.abs(l) / 43)
    const center = bend(Math.max(head, z))
    const river = Math.max(head - z, Math.abs(h - center) - (1.85 + 1.5 * r + z / 110 + 0.32 * sin(z / 6)))
    const lake = (dx: number, dy: number, rx: number, ry: number) =>
      (Math.hypot(dx / rx, dy / ry) - 1) * Math.min(rx, ry) + (noise(u / 10, v / 10, seed + 47) - 0.5) * 4
    const source = lake(h - bend(head), z - head, 6 + 12 * r, 5 + 10 * q)
    // A smaller lateral lake feeds the main channel upstream of its mouth.
    const join = 8 + q * 30,
      mouth = bend(join),
      length = 34 + r * 16
    const along = Math.max(0, Math.min(length, mouth - h))
    const fork = join - along * (0.42 + r * 0.55) + 3 * sin(along / 6)
    const tributary = Math.hypot(h - mouth + along, z - fork) - 1.48
    const feeder = lake(
      h - mouth + length,
      z - (join - length * (0.42 + r * 0.55) + 3 * sin(length / 6)),
      5 + q * 9,
      4 + 8 * r,
    )
    const side = hash(i, j, seed + 89)
    const lagoon = side > 0.4 ? lake(h - 50, z - 52 * q + 25, 7 + side * 10, 6 + 13 * r) : 5
    const distance = Math.min(5, shore, source, river, lagoon, q > 0.15 ? Math.min(tributary, feeder) : 5)
    return Math.max(
      -5,
      Math.min(
        4,
        distance + (noise(x / 3, y / 3, seed + 10) - 0.5) * 0.55 + (noise(x, y, seed + 11) - 0.5) * 0.21,
      ),
    )
  }
}
