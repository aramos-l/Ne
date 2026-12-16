import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"

// A self-contained copy of the static build for desktop browsers.
const read = (file) => readFile(path.join("dist", file), "utf8")
const data = async (file, type) =>
  `data:${type};base64,${(await readFile(path.join("dist", file))).toString("base64")}`
let html = await read("index.html")
const src = html.match(/<script[^>]+src="([^"]+)"[^>]*><\/script>/)
const style = html.match(/<link rel="stylesheet"[^>]+href="([^"]+)">/)
if (!src || !style) throw Error("Falta el script o la hoja de estilos")
let css = await read(style[1])
for (const match of css.matchAll(/url\(["']?([^)"']+\.(woff2?))["']?\)/g)) {
  css = css.replace(match[0], `url(${await data(match[1], `font/${match[2]}`)})`)
}
const js = await data(src[1], "text/javascript")
const licenses = await read("LICENSES.txt")
html = html
  .replace("./leaf.svg", await data("leaf.svg", "image/svg+xml"))
  .replace(style[0], () => `<style>${css}</style>`)
  .replace(src[0], () => `<script type="module" src="${js}"></script>`)
  .replace("</body>", () => `<script type="text/plain" id="licenses">${licenses}</script></body>`)
await writeFile("dist/Ne.html", html)
