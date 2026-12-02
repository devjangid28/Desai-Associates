import { buildPortraitContext, getPortraitPose, ROUTE_SPLINES, LAP_LENGTH } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
const UP=new THREE.Vector3(0,1,0)
const quatFromLook=(pos,target,up)=>{const m=new THREE.Matrix4().lookAt(pos,target,up);return new THREE.Quaternion().setFromRotationMatrix(m)}
const p=0.586
const u=(p-0.585)/0.03*0.08
const pt=ROUTE_SPLINES.lap.getPointAt(u)
const pos=[pt.x,1.45,pt.z]
const leadU=Math.min(u+2.0/LAP_LENGTH,0.999)
const lead=ROUTE_SPLINES.lap.getPointAt(leadU)
const current=new THREE.Vector3(...pos)
let dir=new THREE.Vector3(lead.x-current.x,0,lead.z-current.z)
dir.normalize()
const right=new THREE.Vector3().crossVectors(dir,UP).normalize()
const fwd=dir.clone().multiplyScalar(Math.cos(10*Math.PI/180)).addScaledVector(right,Math.sin(10*Math.PI/180)).normalize()
const lookLap=current.clone().addScaledVector(fwd,3.5)
lookLap.y=pos[1]+Math.tan(-4*Math.PI/180)*3.5*-1
const qLap=quatFromLook(current,lookLap,UP)
const lookCross=new THREE.Vector3(pos[0],1.45,pos[2]-2.6)
const qCross=quatFromLook(current,lookCross,UP)
const tBlend=(()=>{const x=Math.min(1,Math.max(0,(p-0.585)/0.03));return x*x*x*(x*(x*6-15)+10)})()
const qFin=qCross.clone().slerp(qLap,tBlend)
const fwdFin=new THREE.Vector3(0,0,-1).applyQuaternion(qFin)
console.log('u',u,'tBlend',tBlend,'dir',dir.toArray().map(v=>+v.toFixed(2)),'fwdFin',fwdFin.toArray().map(v=>+v.toFixed(3)),'yaw',Math.atan2(fwdFin.x,fwdFin.z)/Math.PI*180)
