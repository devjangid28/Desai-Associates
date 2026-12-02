import { readFileSync, writeFileSync } from 'node:fs'
const f = 'src/lib/walkthrough/portrait-pose.js'
let c = readFileSync(f, 'utf8')

const headStart = c.indexOf('export const ROUTE_WAYPOINTS = [')
const headEnd = c.indexOf('function quatFromLook')
const newHead = `export const INNER_WAYPOINTS = [
  [1.15, 9.38],
  [1.15, 7.0],
  [1.15, 5.6],
  [1.15, 3.05],
  [0.55, 2.6],
  [-1.57, 2.5],
  [-2.4, 2.5],
  [-2.4, -1.4],
  [0.8, -1.4],
  [0.8, 2.1],
  [0.95, 2.5],
  [1.15, 2.6],
  [1.15, 4.4],
  [1.15, 6.5],
]
export const ISLAND_CENTRE = [0.24, 1.3, 0.46]
export const CORNER_RADIUS = 1.2

export function buildRoundedPoly(pts, r) {
  const poly = [pts[0].slice()]
  for (let i = 1; i < pts.length - 1; i++) {
    const ax = pts[i - 1][0], az = pts[i - 1][1]
    const bx = pts[i][0], bz = pts[i][1]
    const cx = pts[i + 1][0], cz = pts[i + 1][1]
    const d1 = Math.hypot(bx - ax, bz - az)
    const d2 = Math.hypot(cx - bx, cz - bz)
    const r1 = Math.min(r, d1 / 2)
    const r2 = Math.min(r, d2 / 2)
    poly.push([bx + ((ax - bx) / Math.max(1e-9, d1)) * r1, bz + ((az - bz) / Math.max(1e-9, d1)) * r1])
    poly.push([bx + ((cx - bx) / Math.max(1e-9, d2)) * r2, bz + ((cz - bz) / Math.max(1e-9, d2)) * r2])
  }
  poly.push(pts[pts.length - 1].slice())
  const out = []
  for (const p of poly) {
    if (!out.length || Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) > 1e-6) out.push(p)
  }
  return out
}

export function makeSpline(pts) {
  const v = pts.map((p) => new THREE.Vector3(...p))
  const N = 260
  const samples = []
  let acc = 0
  samples.push({ s: 0, p: v[0].clone() })
  const lerp = (a, b, t) => a.clone().lerp(b, t)
  for (let i = 1; i < N; i++) {
    const seg = (i / N) * (v.length - 1)
    const k = Math.floor(seg)
    const u = seg - k
    const p0 = v[Math.max(0, k - 1)]
    const p1 = v[k]
    const p2 = v[Math.min(v.length - 1, k + 1)]
    const p3 = v[Math.min(v.length - 1, k + 2)]
    const d01 = Math.sqrt(p1.distanceTo(p0))
    const d12 = Math.sqrt(p2.distanceTo(p1))
    const d23 = Math.sqrt(p3.distanceTo(p2))
    const t0 = 0, t1 = t0 + d01, t2 = t1 + d12, t3 = t2 + d23
    const tt = t1 + (t2 - t1) * u
    const w = (a, b, t) => lerp(a, b, (t - t0) / Math.max(1e-9, t1 - t0))
    const w2 = (a, b, t) => lerp(a, b, (t - t1) / Math.max(1e-9, t2 - t1))
    const w3 = (a, b, t) => lerp(a, b, (t - t2) / Math.max(1e-9, t3 - t2))
    const a1 = w(p0, p1, tt)
    const a2 = w2(p1, p2, tt)
    const a3 = w3(p2, p3, tt)
    const b1 = lerp(a1, a2, (tt - t0) / Math.max(1e-9, t2 - t0))
    const b2 = lerp(a2, a3, (tt - t1) / Math.max(1e-9, t3 - t1))
    const c = lerp(b1, b2, (tt - t1) / Math.max(1e-9, t2 - t1))
    acc += samples[samples.length - 1].p.distanceTo(c)
    samples.push({ s: acc, p: c })
  }
  const total = acc
  const getPointAt = (s) => {
    const t = clamp(s, 0, 1) * total
    let lo = 0
    let hi = samples.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (samples[mid].s < t) lo = mid
      else hi = mid
    }
    const a = samples[lo]
    const b = samples[hi]
    const span = Math.max(1e-6, b.s - a.s)
    const f = (t - a.s) / span
    return a.p.clone().lerp(b.p, clamp(f, 0, 1))
  }
  return { getPointAt, total }
}

export function buildInnerRouteSplines() {
  const ctrl = buildRoundedPoly(INNER_WAYPOINTS, CORNER_RADIUS).map((p) => [p[0], EYE_INSIDE_Y, p[1]])
  const spl = makeSpline(ctrl)
  return spl
}

export const INNER_ROUTE = buildInnerRouteSplines()
export const INNER_LENGTH = INNER_ROUTE.total

`
c = c.slice(0, headStart) + newHead + c.slice(headEnd)

const branchStart = c.indexOf('  } else if (p <= 0.585) {')
const branchEnd = c.indexOf('  } else {\n    const t = smootherstep((p - 0.96)')
const newBranch = `  } else if (p <= 0.96) {
    const sU = (p - 0.54) / 0.42
    const pt = INNER_ROUTE.getPointAt(sU)
    pos = [pt.x, EYE_INSIDE_Y, pt.z]
    const leadU = clamp(sU + 2.0 / INNER_LENGTH, 0, 0.999)
    const lead = INNER_ROUTE.getPointAt(leadU)
    const current = new THREE.Vector3(...pos)
    let dir = new THREE.Vector3(lead.x - current.x, 0, lead.z - current.z)
    if (dir.length() < 1e-4) {
      const a = INNER_ROUTE.getPointAt(Math.max(0, sU - 0.01))
      const b = INNER_ROUTE.getPointAt(Math.min(1, sU + 0.01))
      dir = new THREE.Vector3(b.x - a.x, 0, b.z - a.z)
    }
    dir.normalize()
    const right = new THREE.Vector3().crossVectors(dir, UP).normalize()
    const fwd = dir.clone().multiplyScalar(Math.cos(10 * DEG)).addScaledVector(right, Math.sin(10 * DEG)).normalize()
    const horiz = 3.5
    const look = current.clone().addScaledVector(fwd, horiz)
    look.y = pos[1] + Math.tan(PITCH_INSIDE_DEG * DEG) * horiz * -1
    quat = quatFromLook(current, look, UP).toArray()
  } else {
`
c = c.slice(0, branchStart) + newBranch + c.slice(branchEnd)
c = c.replace('const end = [EXIT_END[0], EYE_INSIDE_Y, EXIT_END[1] + 0.6]', 'const end = [INNER_WAYPOINTS[INNER_WAYPOINTS.length - 1][0], EYE_INSIDE_Y, INNER_WAYPOINTS[INNER_WAYPOINTS.length - 1][1] + 0.6]')
c = c.replace('const start = [EXIT_END[0], EYE_INSIDE_Y, EXIT_END[1]]', 'const start = [INNER_WAYPOINTS[INNER_WAYPOINTS.length - 1][0], EYE_INSIDE_Y, INNER_WAYPOINTS[INNER_WAYPOINTS.length - 1][1]]')
writeFileSync(f, c)
console.log('rewritten; inner length?')
