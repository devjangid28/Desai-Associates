import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
let prev=null, count=0, first=null
let prevFwd=null, prevYaw=null, minDot=1, atMin=null, maxDeg=0, atMax=null
for (let p=0.44; p<=0.96+1e-9; p+=0.002){
  const pose = getPortraitPose(p, ctx)
  const pos = pose.pos
  if (prev){ const d=Math.hypot(pos[0]-prev[0],pos[1]-prev[1],pos[2]-prev[2]); if (!(d>0)){ count++; if(!first) first=p } }
  prev=pos
  const q = new THREE.Quaternion(...pose.quat)
  const fwd = new THREE.Vector3(0,0,-1).applyQuaternion(q)
  if (prevFwd){ const dot=prevFwd.dot(fwd); if (dot<minDot){minDot=dot; atMin=p} }
  const yaw = Math.atan2(fwd.x, fwd.z)
  if (prevYaw !== null){ let dd=yaw-prevYaw; while(dd>Math.PI)dd-=2*Math.PI; while(dd<-Math.PI)dd+=2*Math.PI; const deg=Math.abs(dd)/Math.PI*180; if (deg>maxDeg){maxDeg=deg; atMax=p} }
  prevYaw=yaw; prevFwd=fwd
}
console.log('mono non-increasing', count, 'first', first)
console.log('minDot', minDot.toFixed(4), 'at', atMin.toFixed(3), 'maxDeg/step', maxDeg.toFixed(3), 'at', atMax.toFixed(3))
