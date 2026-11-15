import { launchChrome, connectCDP, evalJS, wheel, sleep } from './lib/cdp.mjs'

const URL = 'http://127.0.0.1:4173/'
const PORT = 9347
const chrome = launchChrome(PORT, 'collection-mine3', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: URL })
  const t0 = Date.now()
  while (Date.now() - t0 < 60000) {
    if (await evalJS(send, `!!document.querySelector('#collection')`, true)) break
    await sleep(400)
  }
  await sleep(4000)
  const read = () => evalJS(send, `(() => {
    const section = document.querySelector('#collection')
    const stage = document.querySelector('#collection .rp-index-stage')
    const rows = [...document.querySelectorAll('#collection .rp-index-row')]
    const plates = [...document.querySelectorAll('#collection .rp-index-plate')]
    return {
      sy: Math.round(scrollY),
      sectionTop: Math.round(section.getBoundingClientRect().top),
      stageT: Math.round(stage.getBoundingClientRect().top),
      shown: plates.map((p, i) => p.hasAttribute('data-shown') ? i : null).filter(v => v !== null),
      active: rows.map((r, i) => r.hasAttribute('data-active') ? i : null).filter(v => v !== null),
    }
  })()`, true)
  // fast-forward to section
  for (let i = 0; i < 240; i++) {
    const s = await read()
    if (s.sectionTop < 1000) break
    await wheel(send, 200, 960, 540)
    await sleep(110)
  }
  for (let i = 0; i < 90; i++) {
    await wheel(send, 70, 960, 540)
    await sleep(170)
    const s = await read()
    console.log(i, JSON.stringify(s))
    if (s.shown[0] > 9) break
  }
} finally {
  chrome.kill()
}
