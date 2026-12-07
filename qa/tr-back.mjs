import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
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
const chrome = launchChrome(CDP_PORT, 'trback', { w: 1920, h: 1080 })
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

const ids = { home: 'app-home', about: 'app-about', projects: 'app-projects', contact: 'app-contact' }
const clickNav = async (label) => evalJS(send, `(() => {
  const b = [...document.querySelectorAll('.demo-header__link')].find(x => x.textContent.trim().toLowerCase() === ${JSON.stringify(label)})
  if (!b) return false; b.click(); return true
})()`)

const interp = (clip) => {
  if (!clip || clip === 'none') return 0
  const m = clip.match(/inset\((\d+(?:\.\d+)?)%/)
  return m ? parseFloat(m[1]) : -1
}

const check = async (tag, from, to) => {
  const fromId = ids[from]
  const frames = []
  const t0 = Date.now()
  while (Date.now() - t0 < 1800) {
    const f = await evalJS(send, `(() => {
      const v = document.getElementById('tr-veil')
      return {
        clip: v ? getComputedStyle(v).clipPath : 'none',
        tr: document.documentElement.classList.contains('tr-running'),
        hash: location.hash,
        oldHid: document.getElementById(${JSON.stringify(ids[to])})?.hidden,
      }
    })()`, true)
    frames.push(f)
    await sleep(30)
  }
  const uniq = [...new Set(frames.map(f => interp(f.clip)))]
  const anim = uniq.filter(v => v > 0 && v < 50).length > 2
  const last = frames[frames.length - 1]
  console.log(`${tag} [${from} -> ${to}] anim=${anim} uniq=${JSON.stringify(uniq.slice(0,6))} hash=${last.hash} trEnd=${last.tr} oldPageHid=${last.oldHid}`)
  return anim
}

let fail = 0
const PASS = (n, ok) => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + n); if (!ok) fail++ }

// build history: home -> about -> projects
await clickNav('about us')
await sleep(1600)
await clickNav('projects')
await sleep(1600)

// back to about (revisit via Back button)
await evalJS(send, `history.back()`)
await sleep(200)
PASS('Back->about animates', await check('BACK1', 'projects', 'about'))

// back to home
await evalJS(send, `history.back()`)
await sleep(200)
PASS('Back->home animates', await check('BACK2', 'about', 'home'))

console.log(`RESULT: ${fail === 0 ? 'ALL PASS' : fail + ' FAILURES'}`)
process.exit(fail === 0 ? 0 : 1)
