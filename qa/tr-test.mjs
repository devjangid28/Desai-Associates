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

const chrome = launchChrome(CDP_PORT, 'trtest', { w: 1920, h: 1080 })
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

const poll = async (label, ms = 3500) => {
  const frames = []
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    const f = await evalJS(send, `(() => {
      const h = document.getElementById('app-home')
      const a = document.getElementById('app-about')
      const p = document.getElementById('app-projects')
      const c = document.getElementById('app-contact')
      const clip = el => el ? getComputedStyle(el).clipPath : '?'
      return {
        clipH: clip(h), clipA: clip(a), clipP: clip(p), clipC: clip(c),
        hidH: h ? h.hidden : null, hidA: a ? a.hidden : null,
        hidP: p ? p.hidden : null, hidC: c ? c.hidden : null,
        tr: document.documentElement.classList.contains('tr-running'),
        hash: location.hash,
      }
    })()`, true)
    frames.push({ t: Date.now() - t0, ...f })
    await sleep(25)
  }
  return frames
}

const clickNav = async (label) => {
  const done = await evalJS(send, `(() => {
    const btn = [...document.querySelectorAll('.demo-header__link')].find(b => b.textContent.trim().toLowerCase() === ${JSON.stringify(label)})
    if (!btn) return false
    btn.click()
    return true
  })()`)
  return done
}

const interp = (clip) => {
  if (!clip || clip === 'none') return 0
  const m = clip.match(/inset\((\d+(?:\.\d+)?)%/)
  return m ? parseFloat(m[1]) : -1
}

let fail = 0
const PASS = (name, ok, detail = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? '  ' + detail : ''))
  if (!ok) fail++
}

const showFrames = (frames) => {
  const clips = frames.map(f => `${f.t}ms clipH=${interp(f.clipH)}% tr=${f.tr ? 1 : 0} hidH=${f.hidH ? 1 : 0} hidA=${f.hidA ? 1 : 0}`)
  console.log(clips.join('\n'))
}

// ---- home -> about ----
{
  const ok = await clickNav('about us')
  PASS('click About found', ok)
  const frames = await poll('home->about')
  showFrames(frames)
  const vals = frames.map(f => interp(f.clipH))
  const uniq = [...new Set(vals)]
  PASS('about: home page becomes hidden at end', frames[frames.length - 1].hidH === true)
  PASS('about: about page visible at end', frames[frames.length - 1].hidA === false)
  PASS('about: transition busy flag toggled', frames.some(f => f.tr) && frames[frames.length - 1].tr === false)
  PASS('about: clip intermediate values seen (>2 distinct, not only 0/50)', uniq.length > 2, `uniq=${JSON.stringify(uniq)}`)
}

// ---- about -> projects ----
{
  await clickNav('projects')
  const frames = await poll('about->projects')
  showFrames(frames)
  const vals = frames.map(f => interp(f.clipA))
  const uniq = [...new Set(vals)]
  PASS('projects: about page becomes hidden at end', frames[frames.length - 1].hidA === true)
  PASS('projects: projects page visible at end', frames[frames.length - 1].hidP === false)
  PASS('projects: clip intermediate values seen', uniq.length > 2, `uniq=${JSON.stringify(uniq)}`)
}

// ---- projects -> contact ----
{
  await clickNav('contact')
  const frames = await poll('projects->contact')
  showFrames(frames)
  const vals = frames.map(f => interp(f.clipP))
  const uniq = [...new Set(vals)]
  PASS('contact: projects page hidden at end', frames[frames.length - 1].hidP === true)
  PASS('contact: contact page visible at end', frames[frames.length - 1].hidC === false)
  PASS('contact: clip intermediate values seen', uniq.length > 2, `uniq=${JSON.stringify(uniq)}`)
}

// ---- contact -> home via logo ----
{
  await evalJS(send, `document.querySelector('.demo-header__logo').click()`)
  const frames = await poll('contact->home')
  showFrames(frames)
  const vals = frames.map(f => interp(f.clipC))
  const uniq = [...new Set(vals)]
  PASS('home: contact page hidden at end', frames[frames.length - 1].hidC === true)
  PASS('home: home page visible at end', frames[frames.length - 1].hidH === false)
  PASS('home: clip intermediate values seen', uniq.length > 2, `uniq=${JSON.stringify(uniq)}`)
}

// ---- reduced-motion users still get an animation ----
{
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await sleep(300)
  await clickNav('about us')
  const frames = await poll('reduced home->about')
  showFrames(frames)
  const vals = frames.map(f => interp(f.clipH))
  const uniq = [...new Set(vals)]
  PASS('reduced-motion: clip still animates', uniq.length > 2, `uniq=${JSON.stringify(uniq)}`)
  PASS('reduced-motion: completes with correct visibility', frames[frames.length - 1].hidH === true && frames[frames.length - 1].hidA === false)
}

const errs = await evalJS(send, `window.__errs`, true)
PASS('no page errors', !errs || errs.length === 0, JSON.stringify(errs))

console.log(`\nRESULT: ${fail === 0 ? 'ALL PASS' : fail + ' FAILURES'}`)
process.exit(fail === 0 ? 0 : 1)
