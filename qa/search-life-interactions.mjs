import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const txt = readFileSync(join(process.cwd(), 'qa', 'ref', 'life-scripts', 'ReposeLifestyle-BY1s50md.js_004.js'), 'utf8')
const terms = ['pointerenter', 'pointerleave', 'pointermove', 'mouseenter', 'mouseleave', 'mouseover', 'mouseout', 'focusin', 'focusout', 'focus', 'onPointerEnter', 'onPointerLeave', 'onPointerMove', 'onMouseEnter', 'onMouseLeave', 'onFocus', 'onClick', 'touchstart', 'touchmove', 'touchend', 'is-live', 'data-active', 'data-shown', 'toggleAttribute', 'aria', 'tabIndex', 'tabindex', 'role', 'hover']
for (const term of terms) {
  let count = 0
  let pos = 0
  const firsts = []
  while (pos < txt.length && count < 6) {
    const i = txt.indexOf(term, pos)
    if (i < 0) break
    count++
    if (firsts.length < 6) firsts.push(i)
    pos = i + term.length
  }
  if (count) console.log(term, count, firsts.join(','))
}
