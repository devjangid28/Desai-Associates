import { launchChrome, connectCDP, evalJS, wheel, sleep } from './lib/cdp.mjs'

const PORT = 9338
const chrome = launchChrome(PORT, 'life-wheel2', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(6000)
  let last = ''
  for (let i = 0; i < 180; i++) {
    await wheel(send, 500, 960, 540)
    await sleep(240)
    const st = await evalJS(send, `({ sy: Math.round(scrollY), docH: document.documentElement.scrollHeight, life: !!document.querySelector('#life'), sections: [...document.querySelectorAll('section')].map(s => (s.id || '')).filter(Boolean).join(',') })`, true)
    const key = `${st.sy}|${st.life}|${st.sections}`
    if (key !== last) { console.log(i, JSON.stringify(st)); last = key }
    if (st.life) break
    if (Date.now() % 3 === 0) await sleep(400)
  }
  console.log('done')
} finally {
  chrome.kill()
}
