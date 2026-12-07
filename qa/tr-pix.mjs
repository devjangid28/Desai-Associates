import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decodePNG } from './png.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const names = process.argv.slice(2)
for (const n of names) {
  const { width, height, data } = decodePNG(readFileSync(join(root, 'qa', n + '.png')))
  const px = (fx, fy) => {
    const x = Math.round((width - 1) * fx)
    const y = Math.round((height - 1) * fy)
    const i = (y * width + x) * 4
    return [data[i], data[i + 1], data[i + 2]]
  }
  const corners = [0.05, 0.95].map(fx => [0.05, 0.95].map(fy => px(fx, fy)))
  const center = px(0.5, 0.5)
  console.log(`${n}: 1920x1080 center=[${center}] corners=${JSON.stringify(corners)}`)
}
