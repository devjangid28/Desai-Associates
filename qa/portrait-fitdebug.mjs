import * as THREE from 'three'

const DEG = Math.PI / 180
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const quatFromLook = (pos, target, up) => {
  const m = new THREE.Matrix4().lookAt(pos, target, up)
  return new THREE.Quaternion().setFromRotationMatrix(m)
}
const hx = 4.191, hz = 4.877, H = 2.845, pw = 0.55
const aspect = 390 / 844
const modelCorners = [
  [-hx, 0, -hz], [hx, 0, -hz], [-hx, 0, hz], [hx, 0, hz],
  [-hx, H, -hz], [hx, H, -hz], [-hx, H, hz], [hx, H, hz],
].map((c) => new THREE.Vector3(...c))
const planCorners = [
  [-hx, 0, -hz], [hx, 0, -hz], [-hx, 0, hz], [hx, 0, hz],
  [-hx, pw, -hz], [hx, pw, -hz], [-hx, pw, hz], [hx, pw, hz],
].map((c) => new THREE.Vector3(...c))

function proj(pos, look, fov, corners) {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.05, 300)
  cam.position.copy(pos)
  cam.quaternion.copy(quatFromLook(pos, look, new THREE.Vector3(0, 1, 0)))
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld(true)
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  for (const c of corners) {
    const v = c.clone().project(cam)
    if (v.z > 1) continue
    x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x)
    y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y)
  }
  return { w: (x1 - x0) / 2, yc: (y0 + y1) / 2, yh: (y1 - y0) / 2, h: y1 - y0 }
}

function solve({ az, elev, fov, width, centre, pivot, corners }) {
  const dir = new THREE.Vector3(Math.sin(az * DEG) * Math.cos(elev * DEG), Math.sin(elev * DEG), Math.cos(az * DEG) * Math.cos(elev * DEG))
  const fitDist = (dy) => {
    let lo = Math.max(hz + 0.5, 3)
    let hi = 60
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2
      const pos = pivot.clone().addScaledVector(dir, mid)
      pos.y += dy
      const r = proj(pos, pivot, fov, corners)
      if (r.w > width) lo = mid
      else hi = mid
    }
    return (lo + hi) / 2
  }
  let dy = 0
  let last = null
  for (let iter = 0; iter < 6; iter++) {
    const d = fitDist(dy)
    const pos = pivot.clone().addScaledVector(dir, d)
    pos.y += dy
    const r = proj(pos, pivot, fov, corners)
    const want = 1 - 2 * (centre / 100)
    const err = want - r.yc
    last = { d, pos, r, err }
    if (Math.abs(err) < 0.005) return last
    dy += err * d * 0.55
  }
  return last
}

function solve2({ az, elev, fov, width, centre, pivot, corners }) {
  const dir = new THREE.Vector3(Math.sin(az * DEG) * Math.cos(elev * DEG), Math.sin(elev * DEG), Math.cos(az * DEG) * Math.cos(elev * DEG))
  const fitDist = (look) => {
    let lo = Math.max(hz + 0.5, 3)
    let hi = 90
    for (let i = 0; i < 44; i++) {
      const mid = (lo + hi) / 2
      const pos = pivot.clone().addScaledVector(dir, mid)
      const r = proj(pos, look, fov, corners)
      if (r.w > width) lo = mid
      else hi = mid
    }
    return (lo + hi) / 2
  }
  const look = pivot.clone()
  const want = 1 - 2 * (centre / 100)
  let d = fitDist(look)
  for (let iter = 0; iter < 8; iter++) {
    const pos = pivot.clone().addScaledVector(dir, d)
    const r = proj(pos, look, fov, corners)
    const err = want - r.yc
    console.log(`  iter${iter} d=${d.toFixed(1)} w=${r.w.toFixed(3)} yc=${r.yc.toFixed(3)} yh=${r.yh.toFixed(3)} look.y=${look.y.toFixed(2)} err=${err.toFixed(3)}`)
    if (Math.abs(err) < 0.004) return { d, pos, r, err }
    look.y += err * d * 0.75
    d = fitDist(look)
  }
  const pos = pivot.clone().addScaledVector(dir, d)
  const r = proj(pos, look, fov, corners)
  return { d, pos, r, err: want - r.yc }
}

console.log('START solve2:')
const sStart = solve2({ az: -30, elev: 40, fov: 40, width: 0.745, centre: 56, pivot: new THREE.Vector3(0, 1, 0), corners: modelCorners })
console.log('START result', JSON.stringify({ d: +sStart.d.toFixed(2), pos: sStart.pos.toArray().map((v) => +v.toFixed(2)), w: +sStart.r.w.toFixed(3), yc: +sStart.r.yc.toFixed(3), yh: +sStart.r.yh.toFixed(3) }))
console.log('PLAN solve2:')
const sPlan = solve2({ az: 0, elev: 70, fov: 40, width: 0.85, centre: 42, pivot: new THREE.Vector3(0, 0.28, 0), corners: planCorners })
console.log('PLAN result', JSON.stringify({ d: +sPlan.d.toFixed(2), pos: sPlan.pos.toArray().map((v) => +v.toFixed(2)), w: +sPlan.r.w.toFixed(3), yc: +sPlan.r.yc.toFixed(3), yh: +sPlan.r.yh.toFixed(3) }))

for (const d of [10, 20, 30, 40, 50, 60, 70, 80, 90]) {
  const pivot = new THREE.Vector3(0, 1, 0)
  const dir = new THREE.Vector3(Math.sin(-30 * DEG) * Math.cos(40 * DEG), Math.sin(40 * DEG), Math.cos(-30 * DEG) * Math.cos(40 * DEG))
  const pos = pivot.clone().addScaledVector(dir, d)
  const r = proj(pos, pivot, 40, modelCorners)
  console.log(`d=${d} w=${r.w.toFixed(3)} yc=${r.yc.toFixed(3)} yh=${r.yh.toFixed(3)}`)
}
