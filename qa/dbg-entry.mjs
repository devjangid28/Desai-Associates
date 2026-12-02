import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
let prev=null
for (let p=0.578; p<=0.592+1e-9; p+=0.002){
  const pose=getPortraitPose(p,ctx)
  const fwd=new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(...pose.quat))
  const yaw=Math.atan2(fwd.x,fwd.z)/Math.PI*180
  const dot=prev? prev.dot(fwd):null
  console.log(p.toFixed(3), 'yaw', yaw.toFixed(1), 'dot', dot===null?'':dot.toFixed(3), 'pos', pose.pos.map(v=>+v.toFixed(2)))
  prev=fwd
}
