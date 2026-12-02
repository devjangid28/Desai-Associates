import { buildPortraitContext, getPortraitPose, projectWithLens } from '../src/lib/walkthrough/portrait-pose.js'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
for (const p of [0.54, 0.55, 0.58, 0.86, 0.91, 0.94]) {
  const pose = getPortraitPose(p, ctx)
  const m = projectWithLens(pose.pos, pose.quat, pose.fov, pose.lensShift || 0, ctx.aspect, ctx.cornersFull, pose.lensShiftX || 0)
  console.log(p, 'pos', pose.pos.map(v=>+v.toFixed(2)), 'w%', m.widthPct.toFixed(1), 'L', m.leftPct.toFixed(1), 'R', m.rightPct.toFixed(1), 'cX', m.centreXPct.toFixed(1))
}
