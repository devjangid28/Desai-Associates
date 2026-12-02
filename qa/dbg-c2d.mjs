import { buildPortraitContext, getPortraitPose, projectWithLens } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
for (let i = 0; i <= 24; i++) {
  const p = 0.44 + i * 0.005
  const pose = getPortraitPose(p, ctx)
  const m = projectWithLens(pose.pos, pose.quat, pose.fov, pose.lensShift, ctx.aspect, ctx.cornersFull, pose.lensShiftX)
  const flag = (m.widthPct < 92 && !(m.centreXPct >= 46 && m.centreXPct <= 54)) || (m.widthPct < 95 && !(m.leftPct >= 3 && m.rightPct >= 3))
  if (flag || i % 4 === 0) console.log(p.toFixed(3), 'w', m.widthPct.toFixed(1), 'cx', m.centreXPct.toFixed(1), 'L', m.leftPct.toFixed(1), 'R', m.rightPct.toFixed(1), 'fov', pose.fov.toFixed(1), 'lensX', pose.lensShiftX.toFixed(3), flag ? 'FAIL' : '')
}
let prevFwd=null, prevYaw=null, minDot=1, atMin=null, maxDeg=0, atMax=null
for (let p=0.44; p<=0.96+1e-9; p+=0.002){
  const q = new THREE.Quaternion(...getPortraitPose(p,ctx).quat)
  const fwd = new THREE.Vector3(0,0,-1).applyQuaternion(q)
  if (prevFwd){ const dot=prevFwd.dot(fwd); if (dot<minDot){minDot=dot; atMin=p} }
  const yaw = Math.atan2(fwd.x, fwd.z)
  if (prevYaw !== null){ let d=yaw-prevYaw; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; const deg=Math.abs(d)/Math.PI*180; if (deg>maxDeg){maxDeg=deg; atMax=p} }
  prevYaw=yaw; prevFwd=fwd
}
console.log('minDot', minDot.toFixed(4), 'at', atMin.toFixed(3), 'maxDeg/step', maxDeg.toFixed(3), 'at', atMax.toFixed(3))
