import { buildPortraitContext, getPortraitPose, LAP_SPLINE, LAP_LENGTH } from '../src/lib/walkthrough/portrait-pose.js'
import * as THREE from 'three'
const ctx = buildPortraitContext({ H: 2.845, hx: 4.191, hz: 4.877, E: 1.15, aspect: 390/844 })
const u = 0.08 + (0.850 - 0.615) / 0.235 * 0.92
console.log('u', u)
const pt = LAP_SPLINE.getPointAt(u)
const pos = [pt.x, 1.45, pt.z]
const leadU = Math.min(u + 2.0 / LAP_LENGTH, 0.999)
const lead = LAP_SPLINE.getPointAt(leadU)
console.log('pt', pos.map(v=>+v.toFixed(2)), 'lead', lead.toArray().map(v=>+v.toFixed(2)))
const dir = new THREE.Vector3(lead.x - pos[0], 0, lead.z - pos[2]).normalize()
console.log('dir', dir.toArray().map(v=>+v.toFixed(3)), 'yaw', Math.atan2(dir.x, dir.z)/Math.PI*180)
