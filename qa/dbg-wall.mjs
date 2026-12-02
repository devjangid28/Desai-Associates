import { cutYForPortrait } from '../src/lib/walkthrough/portrait-pose.js'
const H = 2.845
let prev = null
for (let p = 0; p <= 1.0001; p += 0.002) {
  const v = cutYForPortrait(p, H)
  if (prev !== null) {
    if (p >= 0.09 && p <= 0.15) { if (!(v <= prev + 1e-9)) console.log('dec fail', p.toFixed(3), prev.toFixed(4), v.toFixed(4)) }
    else if (p >= 0.15 && p <= 0.26) { if (Math.abs(v - prev) > 1e-9) console.log('plat fail', p.toFixed(3), prev.toFixed(4), v.toFixed(4)) }
    else if (p >= 0.26 && p <= 0.34) { if (!(v >= prev - 1e-9)) console.log('inc fail', p.toFixed(3), prev.toFixed(4), v.toFixed(4)) }
  }
  prev = v
}
console.log('done')
