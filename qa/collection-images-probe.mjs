import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const URL = 'http://127.0.0.1:4173/'
const PORT = 9348
const chrome = launchChrome(PORT, 'collection-img', { w: 1920, h: 1080 })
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
  await sleep(3500)
  const info = await evalJS(send, `(async () => {
    const imgs = [...document.querySelectorAll('#collection .rp-index-plate img')]
    const out = []
    for (const img of imgs) {
      const ok = img.complete && img.naturalWidth > 0
      out.push({ src: img.getAttribute('src'), loading: img.loading, complete: img.complete, ok })
    }
    return out
  })()`, true)
  console.log('plates with img:', info.length)
  for (const i of info) console.log(JSON.stringify(i))
  const noImg = await evalJS(send, `document.querySelectorAll('#collection .rp-index-plate__fb').length`, true)
  console.log('gradient fallbacks remaining:', noImg)
} finally {
  chrome.kill()
}
