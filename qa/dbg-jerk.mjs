import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
let prev=null, worst=0, at=null
for (let p=0.44; p<=0.96+1e-9; p+=0.002){
  const f=new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(...getPortraitPose(p,ctx).quat))
  if (prev){ const ang=Math.acos(Math.min(1,Math.max(-1,prev.dot(f))))/Math.PI*180; if(ang>worst){worst=ang;at=p} }
  prev=f
}
console.log('worst step', worst.toFixed(2), 'at', at.toFixed(3))
