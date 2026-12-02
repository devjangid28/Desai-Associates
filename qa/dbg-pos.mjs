import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
for (const p of [0.50,0.52,0.53,0.535,0.54,0.545,0.55,0.555,0.56,0.57,0.58,0.585,0.60,0.65,0.80,0.85,0.90,0.95,0.96,0.98,1.0]) {
  const pose = getPortraitPose(p, ctx)
  console.log(p.toFixed(3), pose.pos.map(v=>+v.toFixed(2)).join(','), 'fov', pose.fov.toFixed(1))
}
