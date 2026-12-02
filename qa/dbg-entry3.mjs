import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
const pose = getPortraitPose(0.586, ctx)
const fwd = new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(...pose.quat))
console.log('pose yaw', Math.atan2(fwd.x,fwd.z)/Math.PI*180, 'pos', pose.pos.map(v=>+v.toFixed(2)))
console.log('quat', pose.quat.map(v=>+v.toFixed(4)))
