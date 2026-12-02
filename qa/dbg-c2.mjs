import { buildPortraitContext, getPortraitPose, projectWithLens } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
for (let p = 0.4; p <= 0.56 + 1e-9; p += 0.02) {
  const pose = getPortraitPose(p, ctx)
  const m = projectWithLens(pose.pos, pose.quat, pose.fov, pose.lensShift, ctx.aspect, ctx.cornersFull, pose.lensShiftX)
  console.log(p.toFixed(2), 'width', m.widthPct.toFixed(1), 'centreX', m.centreXPct.toFixed(1), 'L', m.leftPct.toFixed(1), 'R', m.rightPct.toFixed(1), 'lensX', pose.lensShiftX.toFixed(3), 'fov', pose.fov.toFixed(1))
}
let prevFwd=null, minDot=1, maxDeg=0, atMin=null
for (let p=0.44; p<=0.96+1e-9; p+=0.002){
  const q = new THREE.Quaternion(...getPortraitPose(p,ctx).quat)
  const fwd = new THREE.Vector3(0,0,-1).applyQuaternion(q)
  if (prevFwd){ const dot=prevFwd.dot(fwd); if (dot<minDot){minDot=dot; atMin=p} }
  prevFwd=fwd
}
console.log('minDot', minDot.toFixed(4), 'at', atMin)
