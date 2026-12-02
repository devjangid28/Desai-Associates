import { cutYForPortrait } from '../src/lib/walkthrough/portrait-pose.js'
const H = 2.845
const P = []
for (let i = 0; i <= 500; i++) P.push(i / 500)
let prevCut = null
let wallMono = true
let failAt = null
for (const p of P) {
  const v = cutYForPortrait(p, H)
  if (prevCut !== null) {
    if (p >= 0.09 && p <= 0.15) { if (!(v <= prevCut + 5e-4)) { wallMono = false; failAt = [p, prevCut, v, 'dec']; break } }
    if (p >= 0.15 && p <= 0.26) { if (Math.abs(v - prevCut) > 5e-4) { wallMono = false; failAt = [p, prevCut, v, 'plat']; break } }
    if (p >= 0.26 && p <= 0.34) { if (!(v >= prevCut - 5e-4)) { wallMono = false; failAt = [p, prevCut, v, 'inc']; break } }
  }
  prevCut = v
}
console.log('wallMono', wallMono, failAt)
