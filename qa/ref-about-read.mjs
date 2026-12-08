import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep, setViewport } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const chrome = launchChrome(9351, 'refabout', { w: 390, h: 844 })
const cdp = await connectCDP(9351, 40000)
const { send } = cdp
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, screenWidth: 390, screenHeight: 844 })
await send('Page.enable')
await send('Runtime.enable')
await send('Page.navigate', { url: 'https://lenvalproperties.com/about' })
for (let i = 0; i < 120; i++) {
  const s = await evalJS(send, `document.readyState`, true)
  if (s === 'complete') break
  await sleep(300)
}
await sleep(4000)
await evalJS(send, `window.scrollTo(0,0); true`)
await sleep(900)

const sel = (expr) => `(() => {
  const el = ${expr};
  if (!el) return null;
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return {
    cls: el.className,
    font: cs.fontFamily.split(',')[0].trim(),
    size: cs.fontSize, lh: cs.lineHeight, ls: cs.letterSpacing,
    color: cs.color, bg: cs.backgroundColor, opacity: cs.opacity,
    mix: cs.mixBlendMode, transform: cs.transform,
    top: Math.round(r.top), bottom: Math.round(r.bottom),
    left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height),
    pad: cs.paddingTop + ' ' + cs.paddingRight + ' ' + cs.paddingBottom + ' ' + cs.paddingLeft,
    gap: cs.gap, justifyContent: cs.justifyContent,
  };
})()`

const out = {}
out.doc = await evalJS(send, `(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, sh: document.documentElement.scrollHeight, ih: window.innerHeight }))()`)
out.heroW = await evalJS(send, sel(`document.querySelector('.about-hero-w')`))
out.heroS = await evalJS(send, sel(`document.querySelector('.about-hero-s')`))
out.grid = await evalJS(send, sel(`document.querySelector('.about-hero-s .grid.fill')`))
out.s_l_t = await evalJS(send, sel(`document.querySelector('.about-hero-s_l_t')`))
out.s_c = await evalJS(send, sel(`document.querySelector('.about-hero-s_c')`))
out.s_r_t = await evalJS(send, sel(`document.querySelector('.about-hero-s_r_t')`))
out.s_r_b = await evalJS(send, sel(`document.querySelector('.about-hero-s_r_b.b-mob')`))
out.u8 = await evalJS(send, sel(`document.querySelector('.about-hero-s .u-8')`))
out.u32 = await evalJS(send, sel(`document.querySelector('.about-hero-s .u-32')`))
out.h1 = await evalJS(send, sel(`document.querySelector('.about-hero-s_c .h1')`))
out.l1 = await evalJS(send, sel(`document.querySelector('.about-hero-s .l1')`))
out.p1 = await evalJS(send, sel(`document.querySelector('.about-hero-s_r_t .p1')`))
out.lineTb = await evalJS(send, sel(`document.querySelector('.w_bg .line-t-b')`))
out.lineDiag = await evalJS(send, sel(`document.querySelector('.w_bg .line-lb-rt')`))
out.shadow = await evalJS(send, sel(`document.querySelector('.w_shadow')`))
out.shadowVideo = await evalJS(send, sel(`document.querySelector('.w_shadow video')`))
out.parallax = await evalJS(send, sel(`document.querySelector('[data-parallax-s-out]')`))

await evalJS(send, `window.scrollTo(0, document.documentElement.scrollHeight); true`)
await sleep(1200)
out.parallaxEnd = await evalJS(send, sel(`document.querySelector('[data-parallax-s-out]')`))
out.scrollAtEnd = await evalJS(send, `window.scrollY`)

console.log(JSON.stringify(out, null, 1))
chrome.kill()
