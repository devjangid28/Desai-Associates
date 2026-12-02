import { buildRoundedPoly, ROUTE_WAYPOINTS, makeSpline } from '../src/lib/walkthrough/portrait-pose.js'
const poly = buildRoundedPoly(ROUTE_WAYPOINTS, 0.8)
console.log('poly', JSON.stringify(poly.map(p=>p.map(v=>+v.toFixed(2)))))
const spl = makeSpline(poly.map(p=>[p[0],1.45,p[1]]))
console.log('total', spl.total.toFixed(2))
for (const u of [0,0.05,0.1,0.2,0.4,0.6,0.8,0.9,1]) {
  const pt = spl.getPointAt(u)
  console.log('u', u, pt.toArray().map(v=>+v.toFixed(2)))
}
