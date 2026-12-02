import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
for (let p = 0.585; p <= 0.86 + 1e-9; p += 0.05) {
  const a = new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(...getPortraitPose(p,ctx).quat))
  const b = new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(...getPortraitPose(Math.min(0.86, p+0.05),ctx).quat))
  const ang = Math.acos(Math.min(1, Math.max(-1, a.dot(b)))) / Math.PI * 180
  console.log(p.toFixed(3), 'deg per 0.05p', ang.toFixed(2), 'rate/10vh', (ang*25).toFixed(1))
}
