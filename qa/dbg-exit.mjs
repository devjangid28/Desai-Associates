import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
for (const p of [0.880,0.882,0.884,0.885,0.886,0.888,0.890,0.895]) {
  const q=new THREE.Quaternion(...getPortraitPose(p,ctx).quat)
  const f=new THREE.Vector3(0,0,-1).applyQuaternion(q)
  const yaw=Math.atan2(f.x,f.z)/Math.PI*180, pitch=Math.asin(f.y)/Math.PI*180
  console.log(p.toFixed(3),'yaw',yaw.toFixed(2),'pitch',pitch.toFixed(2))
}
