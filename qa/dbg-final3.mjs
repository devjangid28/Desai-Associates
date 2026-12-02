import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
let prevFwd=null, prevYaw=null, minDot=1, atMin=null, maxDeg=0, atMax=null
for (let p=0.44; p<=0.96+1e-9; p+=0.002){
  const q = new THREE.Quaternion(...getPortraitPose(p,ctx).quat)
  const fwd = new THREE.Vector3(0,0,-1).applyQuaternion(q)
  if (prevFwd){ const dot=prevFwd.dot(fwd); if (dot<minDot){minDot=dot; atMin=p} }
  const yaw = Math.atan2(fwd.x, fwd.z)
  if (prevYaw !== null){ let dd=yaw-prevYaw; while(dd>Math.PI)dd-=2*Math.PI; while(dd<-Math.PI)dd+=2*Math.PI; const deg=Math.abs(dd)/Math.PI*180; if (deg>maxDeg){maxDeg=deg; atMax=p} }
  prevYaw=yaw; prevFwd=fwd
}
console.log('minDot', minDot.toFixed(4), 'at', atMin.toFixed(3), 'maxDeg/step', maxDeg.toFixed(3), 'at', atMax.toFixed(3))
let bad=[]
for (let i=0;i<=96;i++){ const p=0.6+i*0.0025; if(p>0.84) break; const pose=getPortraitPose(p,ctx); const q2=new THREE.Quaternion(...pose.quat); const fwd=new THREE.Vector3(0,0,-1).applyQuaternion(q2); const right=new THREE.Vector3().crossVectors(fwd,new THREE.Vector3(0,1,0)); const ti=new THREE.Vector3(0.24-pose.pos[0],0,0.46-pose.pos[2]); if (ti.dot(right)<-0.1) bad.push([+p.toFixed(3), +ti.dot(right).toFixed(2)]) }
console.log('islandLeft samples', bad.length, bad.slice(0,8).map(x=>x.join(':')).join(' '))
