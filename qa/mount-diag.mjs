import { launchChrome, connectCDP, evalJS, setViewport, wheel, sleep } from './lib/cdp.mjs'

const PORT = 9296
const chrome = launchChrome(PORT, 'mount-diag', { w: 1920, h: 1080 })
const { ws, send } = await connectCDP(PORT)

try {
  await send('Runtime.enable')
  await setViewport(send, 1920, 1080)
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(12000)
  let found = -1
  for (let i = 0; i < 600; i++) {
    await wheel(send, 300, 960, 540)
    await sleep(120)
    if (i % 20 === 19) {
      const st = await evalJS(send, `(() => {
        const ids = ['life','rhythm','water','terrace','family','interiors','essentials','connected','amenities-map','finale']
        const present = ids.filter(id => !!document.getElementById(id))
        return JSON.stringify({ sy: Math.round(window.scrollY), present, docH: document.documentElement.scrollHeight })
      })()`).catch(() => 'ERR')
      console.log(i, st)
      if (String(st).includes('interiors')) { found = i; break }
    }
  }
  console.log('found at', found)
} finally {
  ws.close()
  chrome.kill()
}
