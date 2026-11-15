import { launchChrome, connectCDP, evalJS, wheel, sleep } from './lib/cdp.mjs'

const URL = 'http://127.0.0.1:4173/'
const PORT = 9345
const chrome = launchChrome(PORT, 'collection-mine', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: URL })
  // wait for app + section
  let ok = false
  const t0 = Date.now()
  while (Date.now() - t0 < 60000) {
    ok = await evalJS(send, `!!document.querySelector('#collection')`, true)
    if (ok) break
    await sleep(400)
  }
  console.log('collection mounted:', ok)
  await sleep(2500)
  const snap = () => evalJS(send, `(() => {
    const section = document.querySelector('#collection')
    const interiors = document.querySelector('#interiors')
    const stage = document.querySelector('#collection .rp-index-stage')
    const rows = [...document.querySelectorAll('#collection .rp-index-row')]
    const plates = [...document.querySelectorAll('#collection .rp-index-plate')]
    const titleSpans = [...document.querySelectorAll('#collection .rp-clip > span')]
    const ia = interiors ? interiors.getBoundingClientRect() : null
    const sa = section ? section.getBoundingClientRect() : null
    return {
      sy: Math.round(scrollY),
      iw: innerWidth, ih: innerHeight, docH: document.documentElement.scrollHeight,
      interiorsBottom: ia ? Math.round(ia.bottom) : null,
      sectionTop: sa ? Math.round(sa.top) : null,
      gap: ia && sa ? Math.round(sa.top - ia.bottom) : null,
      sectionBg: getComputedStyle(section).backgroundColor,
      stage: { rect: (() => { const r = stage.getBoundingClientRect(); return { t: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width) } })(), pos: getComputedStyle(stage).position, top: getComputedStyle(stage).top, aspect: getComputedStyle(stage).aspectRatio },
      titleY: titleSpans.map(s => { const m = new DOMMatrix(getComputedStyle(s).transform); return Math.round((m.f / s.getBoundingClientRect().height) * 100 - 100) }),
      isLive: document.querySelector('#collection .rp-index-list').classList.contains('is-live'),
      rows: rows.length,
      shown: plates.map((p, i) => p.hasAttribute('data-shown') ? i : null).filter(v => v !== null),
      active: rows.map((r, i) => r.hasAttribute('data-active') ? i : null).filter(v => v !== null),
      row0: rows[0] ? getComputedStyle(rows[0]).gridTemplateColumns : null,
    }
  })()`, true)
  console.log('INITIAL', JSON.stringify(await snap()))
  // scroll down through the section (wheel)
  let guard = 0
  let lastS = ''
  while (guard < 160) {
    await wheel(send, 200, 960, 540)
    await sleep(140)
    const s = await snap()
    const key = `${s.sy}|${JSON.stringify(s.active)}|${JSON.stringify(s.shown)}|${s.stage.rect.t}`
    if (key !== lastS) { console.log('scroll', key); lastS = key }
    guard++
    if (s.sy >= s.docH - s.ih - 40) break
  }
  // hover row 2 while at rest -> should activate 2
  const centers = await evalJS(send, `(() => [...document.querySelectorAll('#collection .rp-index-row')].slice(0,3).map(r => { const b = r.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) } }))()`, true)
  if (centers.length) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: centers[2].x, y: centers[2].y })
    await sleep(600)
    console.log('AFTER HOVER ROW2', JSON.stringify(await snap()))
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 20, y: 20 })
    await sleep(600)
    console.log('AFTER LEAVE', JSON.stringify(await snap()))
  }
} finally {
  chrome.kill()
}
