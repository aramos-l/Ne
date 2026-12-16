import Phaser from "phaser"
import "@fontsource/nunito/latin-700.css"
import "@fontsource/nunito/latin-800.css"
import "@fontsource/fraunces/latin-600.css"
import "./ui/style.css"
import { App } from "./ui/app"

class Valley extends Phaser.Scene {
  private app!: App
  private surface!: Phaser.Textures.CanvasTexture
  create() {
    const { width, height } = this.scale
    this.surface = this.textures.createCanvas("valley", width, height) as Phaser.Textures.CanvasTexture
    const image = this.add.image(0, 0, "valley").setOrigin(0)
    this.scale.on("resize", ({ width, height }: Phaser.Structs.Size) => {
      this.surface.setSize(width, height)
      image.setSizeToFrame()
    })
    this.app = new App(this.game.canvas)
  }
  update(_time: number, delta: number) {
    this.app.update(delta / 1000)
    this.app.view.draw(this.surface.context, this.scale.width, this.scale.height, this.app.time)
  }
}
new Phaser.Game({
  type: Phaser.CANVAS,
  parent: "world",
  scene: Valley,
  banner: false,
  scale: { mode: Phaser.Scale.RESIZE, width: innerWidth, height: innerHeight },
  backgroundColor: "#a8c98b",
  audio: { noAudio: true },
  input: { keyboard: false, mouse: false, touch: false },
  fps: { target: 60, smoothStep: false },
})
