import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(root, 'qa', 'portrait-out')
const VITE_PORT = 5199
const vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://127.0.0.1:${VITE_PORT}/`); if (r.ok) break } catch {} await sleep(300) }
const chrome = launchChrome(9325, 'poster', { w: 390, h: 844 })
const cdp = await connectCDP(9325, 40000)
const { send } = cdp
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/?qa=1` })
for (let i = 0; i < 300; i++) { const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? st.modelReady : false } catch { return false } })()`); if (s) break; await sleep(250) }
const png = readFileSync(join(OUT, 'frame-390-0.png'))
const b64 = png.toString('base64')
const dataUrl = await evalJS(send, `new Promise((res) => {
  const img = new Image()
  img.onload = () => {
    const off = document.createElement('canvas')
    off.width = img.width
    off.height = img.height
    off.getContext('2d').drawImage(img, 0, 0)
    const d = off.toDataURL('image/webp', 0.88)
    res({ data: d, w: off.width, h: off.height })
  }
  img.src = 'data:image/png;base64,' + '${b64}'
})`, true)
const bytes = Buffer.from(dataUrl.data.split(',')[1], 'base64')
writeFileSync(join(root, 'public', 'assets', 'walkthrough-portrait-poster.webp'), bytes)
console.log('poster.webp', dataUrl.w + 'x' + dataUrl.h, 'bytes=' + bytes.length)
vite.kill(); chrome.kill()
