import { buildPortraitContext, getPortraitPose, LAP_LENGTH } from '../src/lib/walkthrough/portrait-pose.js'
console.log('LAP_LENGTH', LAP_LENGTH.toFixed(2))
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
let prev=null, count=0, first=null
for (let p=0.44; p<=0.96+1e-9; p+=0.002){
  const pos=getPortraitPose(p,ctx).pos
  if (prev){ const d=Math.hypot(pos[0]-prev[0],pos[1]-prev[1],pos[2]-prev[2]); if (!(d>0)){ count++; if(!first) first=p } }
  prev=pos
}
console.log('non-increasing samples', count, 'first at', first)
for (const p of [0.585,0.60,0.65,0.70,0.75,0.80,0.85,0.86]) console.log(p, getPortraitPose(p,ctx).pos.map(v=>+v.toFixed(2)))
