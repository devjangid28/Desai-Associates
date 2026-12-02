import * as THREE from 'three'
import { INSIDE_DIAG_FOV } from './config.js'

export const DEG = Math.PI / 180
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const smootherstep = (t) => {
  const x = clamp(t, 0, 1)
  return x * x * x * (x * (x * 6 - 15) + 10)
}

const UP = new THREE.Vector3(0, 1, 0)

export const FOV_OUT = 38
export const FOV_GATE = 60
export const PLAN_WALL_PLAN = 1.1
export const EYE_INSIDE_Y = 1.45
export const PITCH_INSIDE_DEG = -4

export function insideFovForAspect(aspect) {
  const T = Math.tan((INSIDE_DIAG_FOV / 2) * DEG)
  const tv = T / Math.sqrt(1 + aspect * aspect)
  return 2 * Math.atan(tv) / DEG
}

export function cutYForPortrait(p, H) {
  if (p < 0.09) return H
  if (p < 0.15) return H - (H - PLAN_WALL_PLAN) * smootherstep((p - 0.09) / 0.06)
  if (p < 0.26) return PLAN_WALL_PLAN
  if (p < 0.34) return PLAN_WALL_PLAN + (H - PLAN_WALL_PLAN) * smootherstep((p - 0.26) / 0.08)
  return H
}

export function roofStatePortrait(p) {
  if (p < 0.3) return { liftT: 1, opacity: 0 }
  if (p < 0.38) {
    const t = smootherstep((p - 0.3) / 0.08)
    return { liftT: 1 - t, opacity: t }
  }
  return { liftT: 0, opacity: 1 }
}

export function glassPlanAmtPortrait() {
  return 1
}

export function portraitPlanAmt(p) {
  if (p < 0.09 || p > 0.25) return 0
  return smootherstep((p - 0.09) / 0.04) * (1 - smootherstep((p - 0.21) / 0.04))
}

export function portraitInsideAmt(p) {
  if (p <= 0.5) return 0
  return clamp(smootherstep((p - 0.5) / 0.1), 0, 1)
}

export function portraitExposure(p) {
  if (p < 0.44) return 0.95
  if (p < 0.53) return 0.95 + (0.8 - 0.95) * smootherstep((p - 0.44) / 0.09)
  if (p < 0.565) return 0.8 + (0.72 - 0.8) * smootherstep((p - 0.53) / 0.035)
  if (p < 0.6) return 0.72 + (0.95 - 0.72) * smootherstep((p - 0.565) / 0.035)
  if (p < 0.86) return 0.95
  return 0.95 + (1.0 - 0.95) * smootherstep((p - 0.86) / 0.1)
}

export function portraitFovFor(p, aspect) {
  const inside = insideFovForAspect(aspect)
  if (p <= 0.44) return FOV_OUT
  if (p < 0.53) return FOV_OUT + (FOV_GATE - FOV_OUT) * smootherstep((p - 0.44) / 0.09)
  if (p < 0.54) return FOV_GATE
  if (p < 0.585) return FOV_GATE + (inside - FOV_GATE) * smootherstep((p - 0.54) / 0.045)
  return inside
}

export const LAP_WAYPOINTS = [
  [1.15, 3.05],
  [0.55, 2.6],
  [-1.57, 2.5],
  [-2.4, 2.5],
  [-2.4, -1.4],
  [0.8, -1.4],
  [0.8, 2.1],
  [0.95, 2.5],
  [1.15, 2.6],
]
export const LAP_END = [1.15, 2.6]
export const LAP_END_DIR = [0.7071, 0, 0.7071]
export const EXIT_X = 1.15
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

export function buildLapSpline() {
  const ctrl = buildRoundedPoly(LAP_WAYPOINTS, CORNER_RADIUS).map((p) => [p[0], EYE_INSIDE_Y, p[1]])
  return makeSpline(ctrl)
}

export const LAP_SPLINE = buildLapSpline()
export const LAP_LENGTH = LAP_SPLINE.total
export const EXIT_LENGTH = 6.5 - 2.6

function quatFromLook(pos, target, up) {
  const m = new THREE.Matrix4().lookAt(pos, target, up)
  return new THREE.Quaternion().setFromRotationMatrix(m)
}


export function solveFit({ az, elev, fov, width, centre, pivot, corners, aspect }) {
  const dir = new THREE.Vector3(
    Math.sin(az * DEG) * Math.cos(elev * DEG),
    Math.sin(elev * DEG),
    Math.cos(az * DEG) * Math.cos(elev * DEG)
  )
  const pivotV = new THREE.Vector3(...pivot)
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.05, 300)
  let proj = (pos) => {
    cam.position.copy(pos)
    cam.quaternion.copy(quatFromLook(pos, pivotV, UP))
    cam.fov = fov
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)
    let x0 = 1e9
    let x1 = -1e9
    let y0 = 1e9
    let y1 = -1e9
    for (const c of corners) {
      const v = c.clone().project(cam)
      if (v.z > 1) continue
      if (v.x < x0) x0 = v.x
      if (v.x > x1) x1 = v.x
      if (v.y < y0) y0 = v.y
      if (v.y > y1) y1 = v.y
    }
    return { w: (x1 - x0) / 2, yc: (y0 + y1) / 2 }
  }
  let lo = 3
  let hi = 90
  for (let i = 0; i < 44; i++) {
    const mid = (lo + hi) / 2
    const pos = pivotV.clone().addScaledVector(dir, mid)
    const r = proj(pos)
    if (r.w > width) lo = mid
    else hi = mid
  }
  const dist = (lo + hi) / 2
  const pos = pivotV.clone().addScaledVector(dir, dist)
  const r = proj(pos)
  const want = 1 - 2 * (centre / 100)
  const lensShift = clamp((want - r.yc) / 2, -0.25, 0.25)
  return {
    pos: [pos.x, pos.y, pos.z],
    quat: quatFromLook(pos, pivotV, UP).toArray(),
    dist,
    lensShift,
  }
}

function projectCentreX(posArr, quatArr, fov, aspect, corners) {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.05, 300)
  cam.position.set(...posArr)
  cam.quaternion.set(...quatArr)
  cam.fov = fov
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld(true)
  let x0 = 1e9
  let x1 = -1e9
  let n = 0
  for (const c of corners) {
    const v = c.clone().project(cam)
    if (v.z > 1) continue
    if (v.x < x0) x0 = v.x
    if (v.x > x1) x1 = v.x
    n++
  }
  if (!n) return 0
  return (x0 + x1) / 2
}

function buildDescentSpline(ctx) {
  if (ctx._descent) return ctx._descent
  const A = getPortraitPose(0.44, ctx)
  const gate = ctx.gatePos
  ctx._descent = {
    a: A.pos,
    g: gate,
    getPointAt: (u) => {
      const t = clamp(u, 0, 1)
      return new THREE.Vector3(
        A.pos[0] + (gate[0] - A.pos[0]) * t,
        A.pos[1] + (gate[1] - A.pos[1]) * t,
        A.pos[2] + (gate[2] - A.pos[2]) * t
      )
    },
  }
  return ctx._descent
}

export function getPortraitPose(p, ctx) {
  const E = ctx.E
  const door = [E, 1.5, ctx.facadeOuterZ]
  const pivotStart = [0, 1.3, 0]
  const pivotPlan = [0, 0.28, 0]
  const pivotFront = [0, 1.3, 0]
  const insideFov = insideFovForAspect(ctx.aspect)
  let pos
  let quat
  let lensShift = 0
  let lensShiftX = 0

  if (p <= 0.07) {
    const t = smootherstep(p / 0.07)
    const s = solveFit({ az: -30 + 6 * t, elev: 40 + 2 * t, fov: FOV_OUT, width: 0.72 + 0.04 * t, centre: 56, pivot: pivotStart, corners: ctx.cornersFull, aspect: ctx.aspect })
    pos = s.pos
    quat = s.quat
    lensShift = s.lensShift
  } else if (p <= 0.18) {
    const t = smootherstep((p - 0.07) / 0.11)
    const pivot = [pivotStart[0] + (pivotPlan[0] - pivotStart[0]) * t, pivotStart[1] + (pivotPlan[1] - pivotStart[1]) * t, pivotStart[2] + (pivotPlan[2] - pivotStart[2]) * t]
    const corners = p < 0.135 ? ctx.cornersFull : ctx.cornersPlan
    const s = solveFit({ az: -24 + 24 * t, elev: 42 + 28 * t, fov: FOV_OUT, width: 0.74 + 0.11 * t, centre: 56 - 14 * t, pivot, corners, aspect: ctx.aspect })
    pos = s.pos
    quat = s.quat
    lensShift = s.lensShift
  } else if (p <= 0.25) {
    const t = smootherstep((p - 0.18) / 0.07)
    const s = solveFit({ az: 0, elev: 70 - 2 * t, fov: FOV_OUT, width: 0.85, centre: 38 + 6 * t, pivot: pivotPlan, corners: ctx.cornersPlan, aspect: ctx.aspect })
    pos = s.pos
    quat = s.quat
    lensShift = s.lensShift
  } else if (p <= 0.4) {
    const t = smootherstep((p - 0.25) / 0.15)
    const pivot = [pivotPlan[0] + (pivotFront[0] - pivotPlan[0]) * t, pivotPlan[1] + (pivotFront[1] - pivotPlan[1]) * t, pivotPlan[2] + (pivotFront[2] - pivotPlan[2]) * t]
    const corners = p >= 0.33 ? ctx.cornersFull : ctx.cornersPlan
    const s = solveFit({ az: 0 - 12 * t, elev: 68 - 46 * t, fov: FOV_OUT, width: 0.77, centre: 44 + 10 * t, pivot, corners, aspect: ctx.aspect })
    pos = s.pos
    quat = s.quat
    lensShift = s.lensShift
  } else if (p <= 0.44) {
    if (!ctx._b5Base) {
      ctx._b5Base = solveFit({ az: -12, elev: 22, fov: FOV_OUT, width: 0.77, centre: 54, pivot: pivotFront, corners: ctx.cornersFull, aspect: ctx.aspect })
    }
    const t = smootherstep((p - 0.4) / 0.04)
    const base = ctx._b5Base.pos
    pos = [base[0], base[1], base[2] - 0.9 * t]
    const sway = 0.35 * Math.sin(t * Math.PI)
    const look = new THREE.Vector3(E + sway, 1.45, 4.88)
    quat = quatFromLook(new THREE.Vector3(...pos), look, UP).toArray()
    lensShift = ctx._b5Base.lensShift
  } else if (p <= 0.53) {
    const u = smootherstep((p - 0.44) / 0.09)
    const spl = buildDescentSpline(ctx)
    const pt = spl.getPointAt(u)
    pos = [pt.x, pt.y, pt.z]
    const look = new THREE.Vector3(door[0], door[1], door[2])
    quat = quatFromLook(new THREE.Vector3(...pos), look, UP).toArray()
    const fov = portraitFovFor(p, ctx.aspect)
    const cx = projectCentreX(pos, quat, fov, ctx.aspect, ctx.cornersFull)
    lensShiftX = clamp(cx / 2, -0.35, 0.35)
  } else if (p <= 0.585) {
    const t = (p - 0.54) / 0.045
    const z = 5.6 - 2.55 * t
    pos = [E, EYE_INSIDE_Y, z]
    const tTurn = smootherstep((p - 0.555) / 0.03)
    const lead = LAP_SPLINE.getPointAt(Math.min(2.0 / LAP_LENGTH, 1))
    const dirLap = new THREE.Vector3(lead.x - pos[0], 0, lead.z - z).normalize()
    const right = new THREE.Vector3().crossVectors(dirLap, UP).normalize()
    const fwdLap = dirLap.clone().multiplyScalar(Math.cos(10 * DEG * tTurn)).addScaledVector(right, Math.sin(10 * DEG * tTurn)).normalize()
    const fwd = new THREE.Vector3(0, 0, -1).lerp(fwdLap, tTurn).normalize()
    const look = new THREE.Vector3(pos[0], EYE_INSIDE_Y, z).addScaledVector(fwd, 3.5)
    look.y = EYE_INSIDE_Y + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.5
    quat = quatFromLook(new THREE.Vector3(...pos), look, UP).toArray()
  } else if (p <= 0.85) {
    const u = (p - 0.585) / 0.265 * 0.92
    const pt = LAP_SPLINE.getPointAt(u)
    pos = [pt.x, EYE_INSIDE_Y, pt.z]
    const leadU = clamp(u + 2.0 / LAP_LENGTH, 0, 0.999)
    const lead = LAP_SPLINE.getPointAt(leadU)
    const current = new THREE.Vector3(...pos)
    let dir = new THREE.Vector3(lead.x - current.x, 0, lead.z - current.z)
    if (dir.length() < 1e-4) {
      const a = LAP_SPLINE.getPointAt(Math.max(0, u - 0.01))
      const b = LAP_SPLINE.getPointAt(Math.min(1, u + 0.01))
      dir = new THREE.Vector3(b.x - a.x, 0, b.z - a.z)
    }
    dir.normalize()
    if (u > 0.82) {
      const w = smootherstep((u - 0.82) / 0.1)
      dir.lerp(new THREE.Vector3(LAP_END_DIR[0], 0, LAP_END_DIR[2]), w).normalize()
    }
    const right = new THREE.Vector3().crossVectors(dir, UP).normalize()
    const fwd = dir.clone().multiplyScalar(Math.cos(10 * DEG)).addScaledVector(right, Math.sin(10 * DEG)).normalize()
    const horiz = 3.5
    const look = current.clone().addScaledVector(fwd, horiz)
    look.y = pos[1] + Math.tan(PITCH_INSIDE_DEG * DEG) * horiz
    quat = quatFromLook(current, look, UP).toArray()
  } else if (p <= 0.885) {
    const t = smootherstep((p - 0.85) / 0.035)
    pos = [LAP_END[0], EYE_INSIDE_Y, LAP_END[1] + ((p - 0.85) / 0.035) * 0.15]
    const current = new THREE.Vector3(...pos)
    const dir = new THREE.Vector3(LAP_END_DIR[0], 0, LAP_END_DIR[2]).normalize()
    const right = new THREE.Vector3().crossVectors(dir, UP).normalize()
    const fwdLap = dir.clone().multiplyScalar(Math.cos(10 * DEG)).addScaledVector(right, Math.sin(10 * DEG)).normalize()
    const fwd = fwdLap.lerp(new THREE.Vector3(0, 0, 1), t).normalize()
    const look = current.clone().addScaledVector(fwd, 3.5)
    look.y = pos[1] + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.5
    quat = quatFromLook(current, look, UP).toArray()
  } else if (p <= 0.96) {
    const t = (p - 0.885) / 0.075
    const z = 2.75 + t * (6.5 - 2.75)
    pos = [EXIT_X, EYE_INSIDE_Y, z]
    const look = new THREE.Vector3(pos[0], EYE_INSIDE_Y + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.0, pos[2] + 3.0)
    quat = quatFromLook(new THREE.Vector3(...pos), look, UP).toArray()
  } else {
    const t = smootherstep((p - 0.96) / 0.04)
    const start = [EXIT_X, EYE_INSIDE_Y, 6.5]
    const end = [EXIT_X, EYE_INSIDE_Y, 7.1]
    pos = [start[0], start[1], start[2] + (end[2] - start[2]) * t]
    const look = new THREE.Vector3(pos[0], EYE_INSIDE_Y, pos[2] + 3.0)
    quat = quatFromLook(new THREE.Vector3(...pos), look, UP).toArray()
  }

  return { pos, quat, fov: portraitFovFor(p, ctx.aspect), lensShift, lensShiftX }
}

export function buildPortraitContext({ H, hx, hz, E, aspect }) {
  const pw = PLAN_WALL_PLAN
  const cornersFull = [
    [-hx, 0, -hz], [hx, 0, -hz], [-hx, 0, hz], [hx, 0, hz],
    [-hx, H, -hz], [hx, H, -hz], [-hx, H, hz], [hx, H, hz],
  ].map((c) => new THREE.Vector3(...c))
  const cornersPlan = [
    [-hx, 0, -hz], [hx, 0, -hz], [-hx, 0, hz], [hx, 0, hz],
    [-hx, pw, -hz], [hx, pw, -hz], [-hx, pw, hz], [hx, pw, hz],
  ].map((c) => new THREE.Vector3(...c))
  return {
    H, hx, hz, E, aspect,
    cornersFull, cornersPlan,
    gateZ: 9.38,
    facadeOuterZ: 4.88,
    gatePos: [E, 1.5, 9.38],
    doorPos: [E, 1.5, 4.88],
  }
}

export function projectWithLens(posArr, quatArr, fov, lensShift, aspect, corners, lensShiftX = 0) {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.05, 300)
  cam.position.set(...posArr)
  cam.quaternion.set(...quatArr)
  cam.updateMatrixWorld(true)
  const w = 1024
  const h = Math.round(1024 / aspect)
  if (Math.abs(lensShift) > 1e-4 || Math.abs(lensShiftX) > 1e-4) {
    cam.setViewOffset(w, h, lensShiftX * w, lensShift * h, w, h)
  }
  cam.updateProjectionMatrix()
  let x0 = 1e9
  let x1 = -1e9
  let y0 = 1e9
  let y1 = -1e9
  for (const c of corners) {
    const v = c.clone().project(cam)
    if (v.z > 1) continue
    if (v.x < x0) x0 = v.x
    if (v.x > x1) x1 = v.x
    if (v.y < y0) y0 = v.y
    if (v.y > y1) y1 = v.y
  }
  return {
    widthPct: ((x1 - x0) / 2) * 100,
    leftPct: ((x0 + 1) / 2) * 100,
    rightPct: ((x1 + 1) / 2) * 100,
    centrePct: ((y1 + y0) / 2) * 100,
    heightPct: ((y1 - y0) / 2) * 100,
    centreXPct: ((x1 + x0) / 2 + 1) / 2 * 100,
  }
}


