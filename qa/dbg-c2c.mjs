import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
for (const p of [0.40, 0.42]) {
  const pose = getPortraitPose(p, ctx)
  const fwd = new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(...pose.quat))
  const yaw = Math.atan2(fwd.x, fwd.z) / Math.PI * 180
  const pitch = Math.asin(fwd.y) / Math.PI * 180
  console.log(p, 'yaw', yaw.toFixed(2), 'pitch', pitch.toFixed(2), 'fwd', fwd.toArray().map(v=>+v.toFixed(3)))
}
