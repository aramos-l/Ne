export function seedOf(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h
}
export function hash(x: number, y: number, seed: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 69069)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function smooth(t: number) {
  return t * t * (3 - 2 * t)
}
export function noise(x: number, y: number, s: number) {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = smooth(x - a),
    v = smooth(y - b)
  return (
    (hash(a, b, s) * (1 - u) + hash(a + 1, b, s) * u) * (1 - v) +
    (hash(a, b + 1, s) * (1 - u) + hash(a + 1, b + 1, s) * u) * v
  )
}
