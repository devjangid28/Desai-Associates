import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep, setViewport } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const vite = spawn('npx', ['vite', '--port', '5292', '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) { try { const r = await fetch('http://127.0.0.1:5292/'); if (r.ok) break } catch {} await sleep(300) }
const chrome = launchChrome(9362, 'mabdiag', { w: 386, h: 800 })
const cdp = await connectCDP(9362, 40000)
const { send } = cdp
await setViewport(send, 386, 800)
await send('Page.enable'); await send('Runtime.enable')
await send('Page.navigate', { url: 'http://127.0.0.1:5292/?qa=1' })
await sleep(7000)

const info = await evalJS(send, `(() => {
  const q = (sel) => {
    const el = document.querySelector(sel)
    if (!el) return null
    const cs = getComputedStyle(el)
    const b = el.getBoundingClientRect()
    return { cls: el.className, transform: cs.transform, opacity: cs.opacity, rectW: Math.round(b.width), rectH: Math.round(b.height), offsetW: el.offsetWidth, offsetH: el.offsetHeight, top: Math.round(b.top), vis: cs.visibility, display: cs.display }
  }
  return {
    page: q('.page'),
    aboutMobile: q('#app-about-mobile'),
    hero: q('.mab-hero'),
    parallax: q('.mab-parallax'),
    para: q('.mab-para'),
    preloader: q('.preloader'),
    html: (() => { const cs = getComputedStyle(document.documentElement); return { zoom: cs.zoom, tf: cs.transform } })(),
    scrollY: window.scrollY, innerHeight: window.innerHeight,
  }
})()`)
console.log(JSON.stringify(info, null, 1))
vite.kill(); chrome.kill()
