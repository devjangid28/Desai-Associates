import { buildPortraitContext, getPortraitPose, LAP_LENGTH, ROUTE_SPLINES } from '../src/lib/walkthrough/portrait-pose.js'
console.log('LAP_LENGTH', LAP_LENGTH)
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
let prev=null
for (let p=0.585; p<=0.62+1e-9; p+=0.002){
  const pos=getPortraitPose(p,ctx).pos
  const d = prev? Math.hypot(pos[0]-prev[0],pos[1]-prev[1],pos[2]-prev[2]) : 0
  console.log(p.toFixed(3), pos.map(v=>+v.toFixed(3)), d.toFixed(3))
  prev=pos
}
