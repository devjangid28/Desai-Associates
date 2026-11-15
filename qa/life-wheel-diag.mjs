import { launchChrome, connectCDP, evalJS, wheel, sleep } from './lib/cdp.mjs'

const PORT = 9337
const chrome = launchChrome(PORT, 'life-wheel', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(6000)
  for (let i = 0; i < 30; i++) {
    await wheel(send, 300, 960, 540)
    await sleep(180)
    const st = await evalJS(send, `({ sy: Math.round(scrollY), docH: document.documentElement.scrollHeight, life: !!document.querySelector('#life'), topEl: (() => { const e = document.elementFromPoint(960, 540); return e ? e.tagName + '.' + ((e.className||'').toString().slice(0,40)) : null })() })`, true)
    if (i % 3 === 0 || st.life) console.log(i, JSON.stringify(st))
    if (st.life) break
  }
  console.log('final', JSON.stringify(await evalJS(send, `({ sy: Math.round(scrollY), docH: document.documentElement.scrollHeight, life: !!document.querySelector('#life'), sections: [...document.querySelectorAll('section')].map(s => (s.id || '') + ':' + s.className).slice(0, 15) })`, true)))
} finally {
  chrome.kill()
}
