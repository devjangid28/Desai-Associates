import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const chrome = launchChrome(9363, 'refvalues', { w: 390, h: 844 })
const cdp = await connectCDP(9363, 40000)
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
await evalJS(send, `window.scrollTo(0, 900); true`)
await sleep(1200)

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
    transform: cs.transform,
    top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height),
    pad: cs.paddingTop + ' ' + cs.paddingRight + ' ' + cs.paddingBottom + ' ' + cs.paddingLeft,
    margin: cs.marginTop + ' ' + cs.marginRight + ' ' + cs.marginBottom + ' ' + cs.marginLeft,
    display: cs.display, flex: cs.flexDirection + '/' + cs.justifyContent + '/' + cs.alignItems,
    ff: cs.fontWeight,
  };
})()`

const out = {}
out.section = await evalJS(send, sel(`document.querySelector('.theme_on-dark')`))
out.aboutW = await evalJS(send, sel(`document.querySelector('.about-w')`))
out.aboutS = await evalJS(send, sel(`document.querySelector('.about-s')`))
out.title = await evalJS(send, sel(`document.querySelector('.about-s_title')`))
out.quoteMarks = await evalJS(send, sel(`document.querySelector('.about-s_title_quote_marks')`))
out.a1 = await evalJS(send, sel(`document.querySelector('.about-s_title_quote_marks .a1')`))
out.redline = await evalJS(send, sel(`document.querySelector('.red-line_title')`))
out.redlineBefore = await evalJS(send, `(() => { const el = document.querySelector('.red-line_title'); if (!el) return null; const cs = getComputedStyle(el, '::before'); const r = el.getBoundingClientRect(); return { content: cs.content, bg: cs.backgroundColor, w: cs.width, h: cs.height, top: Math.round(r.top) } })()`)
out.h2 = await evalJS(send, sel(`document.querySelector('.about-s_title .h2')`))
out.u64 = await evalJS(send, sel(`document.querySelector('.about-s_title .u-64')`))
out.author = await evalJS(send, sel(`document.querySelector('.amen-s_quote_author')`))
out.authorL1 = await evalJS(send, sel(`document.querySelector('.amen-s_quote_author .l1')`))
out.authorH3 = await evalJS(send, sel(`document.querySelector('.amen-s_quote_author .h3.s')`))
out.u128 = await evalJS(send, sel(`document.querySelector('.about-s .u-128')`))
out.divider = await evalJS(send, sel(`document.querySelector('.about-s .page-divider')`))
out.lineH = await evalJS(send, sel(`document.querySelector('.about-s .page-divider .line-h')`))

console.log(JSON.stringify(out, null, 1))
chrome.kill()
