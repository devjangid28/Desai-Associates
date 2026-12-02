import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
const P=[]
for(let i=0;i<=500;i++) P.push(i/500)
const poses=new Map()
for (const p of P) poses.set(p, getPortraitPose(p,ctx))
let minDot=1, at=null
for(let i=1;i<P.length;i++){
  const p0=P[i], p1=P[i-1]
  const f0=new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(...poses.get(p0).quat))
  const f1=new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(...poses.get(p1).quat))
  const d=f0.dot(f1)
  if (d<minDot){minDot=d;at=p0}
}
console.log('minDot', minDot.toFixed(4), 'at', at)
