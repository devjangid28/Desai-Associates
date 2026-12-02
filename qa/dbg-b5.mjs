import * as THREE from 'three'
import { buildPortraitContext, solveFit, projectWithLens, FOV_OUT } from '../src/lib/walkthrough/portrait-pose.js'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
for (const width of [0.76, 0.765, 0.77, 0.775, 0.78]) {
  const s = solveFit({ az: -12, elev: 22, fov: FOV_OUT, width, centre: 54, pivot: [0, 1.3, 0], corners: ctx.cornersFull, aspect: ctx.aspect })
  const m = projectWithLens(s.pos, s.quat, FOV_OUT, s.lensShift, ctx.aspect, ctx.cornersFull)
  console.log('w', width, '-> widthPct', m.widthPct.toFixed(1), 'L', m.leftPct.toFixed(1), 'R', m.rightPct.toFixed(1), 'centre', m.centrePct.toFixed(1), 'dist', s.dist.toFixed(1))
}
