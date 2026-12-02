import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const mkctx = () => buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
const yaw = (ctx, p) => { const q=new THREE.Quaternion(...getPortraitPose(p,ctx).quat); const f=new THREE.Vector3(0,0,-1).applyQuaternion(q); return Math.atan2(f.x,f.z)/Math.PI*180 }
const c1 = mkctx()
console.log('sequential warm:')
for (const p of [0.44,0.50,0.70,0.84,0.846,0.848,0.850,0.852,0.854,0.856,0.860,0.865]) console.log(p.toFixed(3), yaw(c1,p).toFixed(2))
const c2 = mkctx()
console.log('prewarm map:')
const P=[]; for(let i=0;i<=500;i++) P.push(i/500)
const poses=new Map(); for (const p of P) poses.set(p, getPortraitPose(p,c2))
for (const p of [0.84,0.846,0.848,0.850,0.852,0.854,0.856,0.860,0.865]) { const q=new THREE.Quaternion(...poses.get(p).quat); const f=new THREE.Vector3(0,0,-1).applyQuaternion(q); console.log(p.toFixed(3), (Math.atan2(f.x,f.z)/Math.PI*180).toFixed(2)) }
