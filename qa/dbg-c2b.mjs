import { buildPortraitContext, getPortraitPose } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
for (const p of [0.40, 0.42, 0.44]) {
  const pose = getPortraitPose(p, ctx)
  const cam = new THREE.PerspectiveCamera(pose.fov, ctx.aspect, 0.05, 300)
  cam.position.set(...pose.pos)
  cam.quaternion.set(...pose.quat)
  cam.updateMatrixWorld(true)
  cam.updateProjectionMatrix()
  let x0=1e9,x1=-1e9
  for (const c of ctx.cornersFull){ const v=c.clone().project(cam); if (v.z>1) continue; if(v.x<x0)x0=v.x; if(v.x>x1)x1=v.x }
  console.log(p, 'pos', pose.pos.map(v=>+v.toFixed(2)), 'x0', x0.toFixed(3), 'x1', x1.toFixed(3), 'centreX%', (((x0+x1)/2+1)/2*100).toFixed(1), 'width%', ((x1-x0)/2*100).toFixed(1))
}
