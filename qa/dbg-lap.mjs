import { buildRoundedPoly, LAP_WAYPOINTS, LAP_SPLINE, LAP_LENGTH } from '../src/lib/walkthrough/portrait-pose.js'
console.log('waypoints', JSON.stringify(LAP_WAYPOINTS))
const poly = buildRoundedPoly(LAP_WAYPOINTS, 1.2)
console.log('poly len', poly.length)
console.log(JSON.stringify(poly.map(p=>p.map(v=>+v.toFixed(2)))))
console.log('last 3 poly', JSON.stringify(poly.slice(-3).map(p=>p.map(v=>+v.toFixed(2)))))
console.log('LAP_LENGTH', LAP_LENGTH.toFixed(2))
for (const u of [0.9, 0.95, 0.98, 0.99, 0.999, 1]) {
  const a = LAP_SPLINE.getPointAt(Math.max(0, u-0.005))
  const b = LAP_SPLINE.getPointAt(u)
  console.log('u', u, 'p', b.toArray().map(v=>+v.toFixed(3)), 'tangent', new (await import('three')).Vector3(b.x-a.x,0,b.z-a.z).normalize().toArray().map(v=>+v.toFixed(3)))
}
