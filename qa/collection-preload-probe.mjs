import { launchChrome, connectCDP, evalJS, wheel, sleep } from './lib/cdp.mjs'

const chrome = launchChrome(9349, 'collection-img2', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(9349, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: 'http://127.0.0.1:4173/' })
  const t0 = Date.now()
  while (Date.now() - t0 < 60000) {
    if (await evalJS(send, `!!document.querySelector('#collection')`, true)) break
    await sleep(400)
  }
  await sleep(3500)
  for (let i = 0; i < 260; i++) {
    const s = await evalJS(send, `Math.round(document.querySelector('#collection').getBoundingClientRect().top)`, true)
    if (s < 1500) break
    await wheel(send, 220, 960, 540)
    await sleep(110)
  }
  await sleep(1200)
  const imgs = await evalJS(send, `[...document.querySelectorAll('#collection .rp-index-plate img')].map(i => ({ l: i.loading, c: i.complete, ok: i.complete && i.naturalWidth > 0 }))`, true)
  console.log(JSON.stringify(imgs))
} finally {
  chrome.kill()
}
