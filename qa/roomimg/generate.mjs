// Generates room plate images (1200x1500 jpg/webp) from the project's own
// interior photography, so every room in #collection has a real image.
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { launchChrome, connectCDP, evalJS, sleep } from '../lib/cdp.mjs'

const OUT = join(process.cwd(), 'public', 'assets', 'rooms')
mkdirSync(OUT, { recursive: true })

// focus = normalized point, window = max normalized crop box; generator picks the
// largest 4:5-centered box inside that window so nothing is ever stretched.
const SPECS = [
  { id: 'living-hall', src: '/assets/repose-experience/interior-living-01.jpg', focus: [0.5, 0.5], window: [1, 1], filter: 'brightness(1.02) saturate(1.05) contrast(1.02)' },
  { id: 'modular-kitchen', src: '/assets/repose-experience/interior-kitchen-01.jpg', focus: [0.5, 0.5], window: [1, 1], filter: 'brightness(1.02) saturate(1.02)' },
  { id: 'master-bedroom', src: '/assets/repose-experience/interior-bedroom-01.jpg', focus: [0.5, 0.5], window: [1, 1], filter: 'brightness(1.02)' },
  { id: 'dining-area', src: '/assets/repose-experience/interior-living-01.jpg', focus: [0.66, 0.5], window: [0.55, 1], filter: 'brightness(1.04) saturate(1.06) contrast(1.02)' },
  { id: 'home-office', src: '/assets/repose-experience/interior-living-01.jpg', focus: [0.82, 0.34], window: [0.5, 1], filter: 'brightness(1.06) saturate(0.96) contrast(1.04)' },
  { id: 'kids-room', src: '/assets/repose-experience/interior-living-01.jpg', focus: [0.72, 0.68], window: [0.55, 0.9], filter: 'brightness(1.08) saturate(1.12) contrast(1.02)' },
  { id: 'walk-in-wardrobe', src: '/assets/repose-experience/interior-living-01.jpg', focus: [0.08, 0.5], window: [0.3, 1], filter: 'brightness(0.92) saturate(0.85) contrast(1.05)' },
  { id: 'bathroom-spa', src: '/assets/repose-experience/interior-kitchen-01.jpg', focus: [0.46, 0.6], window: [0.55, 0.85], filter: 'brightness(0.95) saturate(0.6) contrast(1.04)' },
  { id: 'pooja-room', src: '/assets/repose-experience/interior-bedroom-01.jpg', focus: [0.42, 0.5], window: [0.6, 0.95], filter: 'brightness(0.9) saturate(0.7) sepia(0.22) contrast(1.06)' },
  { id: 'balcony-terrace', src: '/assets/repose-experience/interior-living-01.jpg', focus: [0.5, 0.12], window: [1, 0.36], filter: 'brightness(1.1) saturate(1.15) contrast(1.02)' },
  { id: 'entrance-foyer', src: '/assets/repose-experience/interior-bedroom-01.jpg', focus: [0.5, 0.5], window: [0.65, 1], filter: 'brightness(0.97) saturate(0.9) contrast(1.03)' },
  { id: 'commercial-interior', src: '/assets/repose-experience/interior-kitchen-01.jpg', focus: [0.5, 0.55], window: [0.75, 0.95], filter: 'brightness(1.05) saturate(0.9) contrast(1.06)' },
]

const PORT = 9351
const chrome = launchChrome(PORT, 'roomimg', { w: 1400, h: 900 })
try {
  const { send } = await connectCDP(PORT, 30000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: 'http://127.0.0.1:9350/blank.html' })
  await sleep(1000)
  for (const spec of SPECS) {
    const data = await evalJS(send, `(async () => {
      const img = new Image()
      img.src = ${JSON.stringify(spec.src)}
      await img.decode()
      const W = 1200, H = 1500
      const canvas = document.createElement('canvas')
      canvas.width = W; canvas.height = H
      const ctx = canvas.getContext('2d')
      const iw = img.naturalWidth, ih = img.naturalHeight
      const [fx, fy] = ${JSON.stringify(spec.focus)}
      const [ww, wh] = ${JSON.stringify(spec.window)}
      const maxW = iw * ww, maxH = ih * wh
      const A = W / H
      let cw, ch
      if (maxW / maxH > A) { ch = maxH; cw = ch * A } else { cw = maxW; ch = cw / A }
      const cx = Math.min(Math.max(0, fx - cw / (2 * iw)), 1 - cw / iw)
      const cy = Math.min(Math.max(0, fy - ch / (2 * ih)), 1 - ch / ih)
      ctx.filter = ${JSON.stringify(spec.filter)}
      ctx.drawImage(img, iw * cx, ih * cy, cw, ch, 0, 0, W, H)
      ctx.filter = 'none'
      const jpg = canvas.toDataURL('image/jpeg', 0.84)
      const webp = canvas.toDataURL('image/webp', 0.86)
      return { jpg, webp, w: img.naturalWidth, h: img.naturalHeight }
    })()`, true)
    const jpgBuf = Buffer.from(data.jpg.split(',')[1], 'base64')
    const webpBuf = Buffer.from(data.webp.split(',')[1], 'base64')
    writeFileSync(join(OUT, `${spec.id}.jpg`), jpgBuf)
    writeFileSync(join(OUT, `${spec.id}.webp`), webpBuf)
    console.log('ok', spec.id, jpgBuf.length, webpBuf.length, 'src', data.w, 'x', data.h)
  }
} finally {
  chrome.kill()
}
