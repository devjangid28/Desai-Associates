import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const PORT = 9333
const chrome = launchChrome(PORT, 'life-probe', { w: 1920, h: 1080 })
const paths = ['/', '/life', '/amenities', '/amenity', '/interiors', '/residences', '/about', '/contact', '/home', '/rooms', '/collection']
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  for (const p of paths) {
    await send('Page.navigate', { url: `https://reposeresidence.com${p}` })
    await sleep(3500)
    const info = await evalJS(send, `(() => {
      const has = (sel) => !!document.querySelector(sel)
      return {
        url: location.pathname,
        title: document.title,
        rpIndex: has('.rp-index'),
        life: has('#life'),
        rows: document.querySelectorAll('.rp-index-row').length,
        sections: [...document.querySelectorAll('section')].map(s => (s.id || '') + ':' + (s.className || '')).slice(0, 12),
      }
    })()`, true)
    console.log(JSON.stringify(info))
  }
} finally {
  chrome.kill()
}
