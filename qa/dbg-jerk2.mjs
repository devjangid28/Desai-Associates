import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
const yaw = (p) => { const q=new THREE.Quaternion(...getPortraitPose(p,ctx).quat); const f=new THREE.Vector3(0,0,-1).applyQuaternion(q); return Math.atan2(f.x,f.z)/Math.PI*180 }
for (const p of [0.83,0.835,0.84,0.842,0.844,0.846,0.848,0.85,0.852,0.854]) console.log(p.toFixed(3), yaw(p).toFixed(1))
