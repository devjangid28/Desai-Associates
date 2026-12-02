import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
const P=[]; for(let i=0;i<=500;i++) P.push(i/500)
const yawY=[]
for (const p of P) { if (p<0.44||p>0.96) continue; const q=new THREE.Quaternion(...getPortraitPose(p,ctx).quat); const f=new THREE.Vector3(0,0,-1).applyQuaternion(q); yawY.push({p, yaw: Math.atan2(f.x,f.z)}) }
let worst=0, at=null
for (let i=1;i<yawY.length;i++){
  const pStart=yawY[i].p, pEnd=pStart+1.25
  let acc=0
  for (let j=i;j<yawY.length && yawY[j].p<=pEnd;j++){
    let d=yawY[j].yaw-yawY[j-1].yaw
    while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI
    acc+=Math.abs(d)/Math.PI*180
  }
  if(acc>worst){worst=acc;at=pStart}
}
console.log('worst window deg', worst.toFixed(2), 'at', at.toFixed(3))
