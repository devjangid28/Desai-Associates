import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
let prevYaw=null, prevP=null
for (let p=0.440; p<=0.460+1e-9; p+=0.002){
  const q=new THREE.Quaternion(...getPortraitPose(p,ctx).quat)
  const f=new THREE.Vector3(0,0,-1).applyQuaternion(q)
  const yaw=Math.atan2(f.x,f.z)
  if (prevYaw!==null){ let d=yaw-prevYaw; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; console.log(p.toFixed(3), 'ddeg', (Math.abs(d)/Math.PI*180).toFixed(2)) }
  prevYaw=yaw; prevP=p
}
