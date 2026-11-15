import { launchChrome, connectCDP, evalJS, setViewport, sleep } from './lib/cdp.mjs'

const PORT = 9295
const chrome = launchChrome(PORT, 'mount2', { w: 1920, h: 1080 })
const { ws, send } = await connectCDP(PORT)

try {
  await send('Runtime.enable')
  await setViewport(send, 1920, 1080)
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(12000)
  for (const y of [5000, 9000, 12000, 14000]) {
    await evalJS(send, `window.scrollTo(0, ${y})`)
    await sleep(1200)
    const st = await evalJS(send, `(() => {
      const ids = ["life","rhythm","water","terrace","family","interiors","essentials","connected","amenities-map","finale"]
      const present = ids.filter(id => !!document.getElementById(id))
      return JSON.stringify({ sy: Math.round(window.scrollY), present, docH: document.documentElement.scrollHeight })
    })()`)
    console.log(y, st)
  }
} finally {
  ws.close()
  chrome.kill()
}
