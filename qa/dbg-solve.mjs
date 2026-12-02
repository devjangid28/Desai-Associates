import * as THREE from 'three'
import { buildPortraitContext } from '../src/lib/walkthrough/portrait-pose.js'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
const DEG = Math.PI/180
const UP = new THREE.Vector3(0,1,0)
const az=-12, elev=22, fov=38, width=0.78
const pivot = new THREE.Vector3(0,1.3,0)
const dir = new THREE.Vector3(Math.sin(az*DEG)*Math.cos(elev*DEG), Math.sin(elev*DEG), Math.cos(az*DEG)*Math.cos(elev*DEG))
const cam = new THREE.PerspectiveCamera(fov, ctx.aspect, 0.05, 300)
const quatFromLook = (pos, target, up) => { const m = new THREE.Matrix4().lookAt(pos, target, up); return new THREE.Quaternion().setFromRotationMatrix(m) }
for (const dist of [10, 20, 30, 40, 42, 45, 60]) {
  const pos = pivot.clone().addScaledVector(dir, dist)
  cam.position.copy(pos); cam.quaternion.copy(quatFromLook(pos, pivot, UP)); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true)
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9, behind=0
  for (const c of ctx.cornersFull) { const v = c.clone().project(cam); if (v.z>1){behind++;continue}; if(v.x<x0)x0=v.x; if(v.x>x1)x1=v.x; if(v.y<y0)y0=v.y; if(v.y>y1)y1=v.y }
  console.log('dist', dist, 'w', ((x1-x0)/2).toFixed(3), 'yc', ((y0+y1)/2).toFixed(3), 'behind', behind, 'pos', pos.toArray().map(v=>v.toFixed(1)).join(','))
}
