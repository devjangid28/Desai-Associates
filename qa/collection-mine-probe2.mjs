import { launchChrome, connectCDP, evalJS, wheel, sleep } from './lib/cdp.mjs'

const URL = 'http://127.0.0.1:4173/'
const PORT = 9346
const chrome = launchChrome(PORT, 'collection-mine2', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: URL })
  let ok = false
  const t0 = Date.now()
  while (Date.now() - t0 < 60000) {
    ok = await evalJS(send, `!!document.querySelector('#collection')`, true)
    if (ok) break
    await sleep(400)
  }
  // wait for preloader to finish (page transform -> none)
  await sleep(4000)
  const read = () => evalJS(send, `(() => {
    const section = document.querySelector('#collection')
    const stage = document.querySelector('#collection .rp-index-stage')
    const rows = [...document.querySelectorAll('#collection .rp-index-row')]
    const plates = [...document.querySelectorAll('#collection .rp-index-plate')]
    const pageTf = getComputedStyle(document.querySelector('.page')).transform
    return {
      sy: Math.round(scrollY), ih: innerHeight, docH: document.documentElement.scrollHeight,
      sectionTop: Math.round(section.getBoundingClientRect().top),
      pageTf,
      stageT: Math.round(stage.getBoundingClientRect().top),
      rowsTop: rows.slice(0, 3).map(r => Math.round(r.getBoundingClientRect().top)),
      rowsBottom: rows.slice(0, 3).map(r => Math.round(r.getBoundingClientRect().bottom)),
      shown: plates.map((p, i) => p.hasAttribute('data-shown') ? i : null).filter(v => v !== null),
      active: rows.map((r, i) => r.hasAttribute('data-active') ? i : null).filter(v => v !== null),
    }
  })()`, true)
  // scroll to section
  let guard = 0
  while (guard < 220) {
    await wheel(send, 140, 960, 540)
    await sleep(120)
    const s = await read()
    if (s.sectionTop < 900 && s.sectionTop > -100) break
    guard++
    if (s.sy >= s.docH - s.ih - 40) break
  }
  console.log('AT SECTION', JSON.stringify(await read()))
  // now step through the list slowly and record activation
  for (let i = 0; i < 60; i++) {
    await wheel(send, 90, 960, 540)
    await sleep(180)
    const s = await read()
    console.log('step', i, JSON.stringify({ sy: s.sy, stageT: s.stageT, shown: s.shown, active: s.active, rowsTop: s.rowsTop, rowsBottom: s.rowsBottom }))
    if (s.active.length) break
  }
  console.log('FINAL', JSON.stringify(await read()))
} finally {
  chrome.kill()
}
