import { LAP_SPLINE, LAP_LENGTH, buildRoundedPoly, LAP_WAYPOINTS } from '../src/lib/walkthrough/portrait-pose.js'
const poly = buildRoundedPoly(LAP_WAYPOINTS, 1.2)
console.log('poly', JSON.stringify(poly.map(p=>p.map(v=>+v.toFixed(2)))))
for (const u of [0, 0.04, 0.08, 0.10, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50, 0.60, 0.70, 0.80, 0.90, 1]) {
  const a = LAP_SPLINE.getPointAt(Math.max(0, u-0.02))
  const b = LAP_SPLINE.getPointAt(Math.min(1, u+0.02))
  const dx = b.x-a.x, dz = b.z-a.z
  const yaw = Math.atan2(dx, dz)/Math.PI*180
  const pt = LAP_SPLINE.getPointAt(u)
  console.log('u', u.toFixed(2), 'pt', pt.toArray().map(v=>+v.toFixed(2)), 'tangentYaw', yaw.toFixed(1))
}
