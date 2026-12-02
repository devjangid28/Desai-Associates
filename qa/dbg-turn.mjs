import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
const P=[]; for(let i=0;i<=500;i++) P.push(i/500)
const yaw = (p) => { const q=new THREE.Quaternion(...getPortraitPose(p,ctx).quat); const f=new THREE.Vector3(0,0,-1).applyQuaternion(q); return Math.atan2(f.x,f.z)/Math.PI*180 }
for (const p of [0.84,0.846,0.848,0.850,0.852,0.854,0.856,0.858,0.860,0.865,0.87]) console.log(p.toFixed(3), yaw(p).toFixed(2))
