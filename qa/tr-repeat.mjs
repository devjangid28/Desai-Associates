import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'
import { launchChrome, connectCDP, evalJS } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const VITE_PORT = 5299
const CDP_PORT = 9322
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${VITE_PORT}/`); if (r.ok) break } catch {}
  await sleep(300)
}

const chrome = launchChrome(CDP_PORT, 'trrep', { w: 1920, h: 1080 })
const cdp = await connectCDP(CDP_PORT, 40000)
const { send } = cdp
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'try { sessionStorage.setItem("hasVisited", "true") } catch(e) {}' })
await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/` })
for (let i = 0; i < 120; i++) {
  const ok = await evalJS(send, `!!document.querySelector('.demo-header__link') && !!window.__lenis`, true).catch(() => false)
  if (ok) break
  await sleep(250)
}
await sleep(3500)
await evalJS(send, `window.__errs=[]; window.addEventListener('error', e => window.__errs.push('ERR ' + e.message)); window.addEventListener('unhandledrejection', e => window.__errs.push('REJ ' + String(e.reason)))`)

const ids = { home: 'app-home', about: 'app-about', projects: 'app-projects', contact: 'app-contact' }

const clickNav = async (label) => {
  const done = await evalJS(send, `(() => {
    const btn = [...document.querySelectorAll('.demo-header__link')].find(b => b.textContent.trim().toLowerCase() === ${JSON.stringify(label)})
    if (!btn) return false
    btn.click(); return true
  })()`)
  return done
}

const clickLogo = async () => evalJS(send, `document.querySelector('.demo-header__logo').click(); true`)

const interp = (clip) => {
  if (!clip || clip === 'none') return 0
  const m = clip.match(/inset\((\d+(?:\.\d+)?)%/)
  return m ? parseFloat(m[1]) : -1
}

const shot = async (name) => {
  try {
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(join(root, 'qa', name + '.png'), Buffer.from(data, 'base64'))
  } catch (e) { console.log('shot fail', name, String(e)) }
}

const runNav = async (via, label, to) => {
  const fromId = ids[via]
  const toId = ids[to]
  if (to === 'home') await clickLogo()
  else await clickNav(label)
  const frames = []
  const t0 = Date.now()
  while (Date.now() - t0 < 2400) {
    const f = await evalJS(send, `(() => {
      const v = document.getElementById('tr-veil')
      const o = document.getElementById(${JSON.stringify(fromId)})
      const n = document.getElementById(${JSON.stringify(toId)})
      return {
        clip: v ? getComputedStyle(v).clipPath : 'none',
        hidO: o ? o.hidden : null,
        hidN: n ? n.hidden : null,
        opacityN: n ? getComputedStyle(n).opacity : '?',
        tr: document.documentElement.classList.contains('tr-running'),
        hash: location.hash,
      }
    })()`, true)
    frames.push({ t: Date.now() - t0, ...f })
    await sleep(30)
  }
  const vals = frames.map(f => interp(f.clip))
  const uniq = [...new Set(vals)]
  const anim = uniq.filter(v => v > 0 && v < 50).length > 2
  console.log(`[${via} -> ${to}] anim=${anim} uniq=${JSON.stringify(uniq.slice(0, 8))}... endHidO=${frames[frames.length - 1].hidO} endHidN=${frames[frames.length - 1].hidN} endOp=${frames[frames.length - 1].opacityN} trToggle=${frames.some(f => f.tr)}`)
  return anim
}

const seq = [
  ['home', 'about us', 'about'],
  ['about', 'projects', 'projects'],
  ['projects', 'about us', 'about'],   // USER: fails
  ['about', 'contact', 'contact'],
  ['contact', 'about us', 'about'],     // USER: fails
  ['about', 'projects', 'projects'],    // USER: fails (2nd time)
  ['projects', 'contact', 'contact'],   // USER: fails (2nd time)
  ['contact', 'projects', 'projects'],  // USER: fails (2nd time)
  ['projects', 'home', 'home'],
]

let fail = 0
for (const [via, label, to] of seq) {
  const anim = await runNav(via, label, to)
  const name = `${via}->${to}`
  console.log((anim ? 'PASS' : 'FAIL') + ' animation ' + name)
  if (!anim) fail++
  await sleep(1500)
}

const errs = await evalJS(send, `window.__errs`, true)
console.log('errors:', JSON.stringify(errs))
console.log(`RESULT: ${fail === 0 ? 'ALL PASS' : fail + ' FAILURES'}`)
process.exit(fail === 0 ? 0 : 1)
