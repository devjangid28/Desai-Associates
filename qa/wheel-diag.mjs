import { launchChrome, connectCDP, evalJS, setViewport, wheel, sleep } from './lib/cdp.mjs'

const PORT = 9297
const chrome = launchChrome(PORT, 'wheel-diag', { w: 1920, h: 1080 })
const { ws, send } = await connectCDP(PORT)

try {
  await send('Runtime.enable')
  await setViewport(send, 1920, 1080)
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(15000)
  const before = await evalJS(send, 'window.scrollY')
  for (let i = 0; i < 20; i++) {
    await wheel(send, 600, 960, 540)
    await sleep(100)
  }
  const after = await evalJS(send, 'window.scrollY')
  console.log('scrollY before=', before, 'after=', after)
  await sleep(2000)
  const after2 = await evalJS(send, 'window.scrollY')
  console.log('scrollY settled=', after2)
  console.log(await evalJS(send, `(() => { const r = document.querySelector('#root'); const b = document.body.innerText.slice(0, 200); return JSON.stringify({ rootKids: r ? r.childElementCount : -1, bodyText: b, docH: document.documentElement.scrollHeight }) })()`))
} finally {
  ws.close()
  chrome.kill()
}
