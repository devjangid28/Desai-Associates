import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
const P=[]; for(let i=0;i<=500;i++) P.push(i/500)
const poses=new Map(); for (const p of P) poses.set(p, getPortraitPose(p,ctx))
let prev=null, count=0, first=null
for (const p of P) { if (p<0.44||p>0.96) continue; const pos=poses.get(p).pos; if(prev){ const d=Math.hypot(pos[0]-prev[0],pos[1]-prev[1],pos[2]-prev[2]); if (!(d>0)){ count++; if(!first) first=p } } prev=pos }
console.log('mono bad', count, 'first', first)
let prevDoor=Infinity, doorBad=0, firstDoor=null
for (const p of P) { if (p<0.44||p>0.54) continue; const pos=poses.get(p).pos; const d=Math.hypot(pos[0]-1.15,pos[1]-1.5,pos[2]-4.88); if (!(d<prevDoor)){ doorBad++; if(!firstDoor) firstDoor=p } prevDoor=d }
console.log('door bad', doorBad, 'first', firstDoor)
let minDot=1, at=null
for(let i=1;i<P.length;i++){ const p=P[i]; if(p<0.44||p>0.96) continue; const f0=new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(...poses.get(p).quat)); const f1=new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(...poses.get(P[i-1]).quat)); const d=f0.dot(f1); if(d<minDot){minDot=d;at=p} }
console.log('minDot', minDot.toFixed(4), 'at', at)
