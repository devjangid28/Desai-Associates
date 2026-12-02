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
  if (p < 0.955) return 0.95
  if (p < 0.985) return 0.95 + 0.05 * smootherstep((p - 0.955) / 0.03)
  return 1.0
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

const APPROACH_P0 = 0.44
const APPROACH_P1 = 0.56
const CROSS_P0 = 0.56
const CROSS_P1 = 0.645
const LAP_P0 = 0.645
const APPROACH_Z_END = 5.6
const EYE_APPROACH_Y = 1.45
const APPROACH_START_LOOK_X = 1.84

function approachA(ctx) {
  if (!ctx._approachA) ctx._approachA = getPortraitPose(0.44, ctx)
  return ctx._approachA
}

function approachS(t) {
  const x = clamp(t, 0, 1)
  return 0.05 * smootherstep(x / 0.05) + 0.95 * x
}

function approachY(t, ctx) {
  const y0 = approachA(ctx).pos[1]
  return EYE_APPROACH_Y + (y0 - EYE_APPROACH_Y) * (1 - smootherstep(clamp(t / 0.5, 0, 1)))
}

function approachZ(t, ctx) {
  const z0 = approachA(ctx).pos[2]
  return z0 + (APPROACH_Z_END - z0) * approachS(t)
}

function approachLookAt(z, xSlide, y, t) {
  const d = z - 4.88
  const wClose = smootherstep(clamp((12 - d) / 6, 0, 1))
  const lookX = xSlide + APPROACH_START_LOOK_X * (1 - smootherstep(clamp(t / 0.25, 0, 1)))
  let lookY = 1.45 + (1.45 + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.5 - 1.45) * wClose
  const lookZ = 4.88 + ((z - 3.5) - 4.88) * wClose
  if (y < 2.5) {
    const req = y - Math.tan(2 * DEG) * Math.max(0.5, z - lookZ)
    lookY = Math.min(y, Math.max(lookY, req))
  }
  return new THREE.Vector3(lookX, lookY, lookZ)
}

function buildApproachGlide(ctx) {
  if (ctx._glide) return ctx._glide
  let p0 = 0.56
  for (let q = APPROACH_P0; q <= APPROACH_P1 + 1e-9; q += 0.001) {
    const t = (q - APPROACH_P0) / (APPROACH_P1 - APPROACH_P0)
    const y = approachY(t, ctx)
    const z = approachZ(t, ctx)
    const fov = portraitFovFor(q, ctx.aspect)
    const cam = new THREE.PerspectiveCamera(fov, ctx.aspect, 0.05, 300)
    cam.position.set(0, y, z)
    cam.quaternion.copy(quatFromLook(cam.position, approachLookAt(z, 0, y, t), UP))
    cam.fov = fov
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)
    let x0 = 1e9
    let x1 = -1e9
    for (const c of ctx.cornersFull) {
      const v = c.clone().project(cam)
      if (v.z > 1) continue
      if (v.x < x0) x0 = v.x
      if (v.x > x1) x1 = v.x
    }
    if ((x1 - x0) / 2 > 1.05) {
      p0 = q
      break
    }
  }
  if (p0 > 0.54) p0 = 0.52
  ctx._glide = { p0 }
  return ctx._glide
}

function approachGlideX(p, ctx) {
  const { p0 } = ctx._glide || buildApproachGlide(ctx)
  if (p <= p0) return 0
  return ctx.E * smootherstep((p - p0) / (APPROACH_P1 - p0))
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
    const s = solveFit({ az: -48 + 24 * t, elev: 32 + 10 * t, fov: FOV_OUT, width: 0.72 + 0.02 * t, centre: 56, pivot: pivotStart, corners: ctx.cornersFull, aspect: ctx.aspect })
    pos = s.pos
    quat = s.quat
    lensShift = s.lensShift
  } else if (p <= 0.18) {
    const t = (p - 0.07) / 0.11
    const pivot = [pivotStart[0] + (pivotPlan[0] - pivotStart[0]) * t, pivotStart[1] + (pivotPlan[1] - pivotStart[1]) * t, pivotStart[2] + (pivotPlan[2] - pivotStart[2]) * t]
    const s = solveFit({ az: -24 + 24 * t, elev: 42 + 28 * t, fov: FOV_OUT, width: 0.74 + 0.11 * t, centre: 56 - 14 * t, pivot, corners: ctx.cornersFull, aspect: ctx.aspect })
    pos = s.pos
    quat = s.quat
    lensShift = s.lensShift
  } else if (p <= 0.25) {
    const t = (p - 0.18) / 0.07
    const elev = 70 + t
    const s = solveFit({ az: 0, elev, fov: FOV_OUT, width: 0.85, centre: 42 + 2 * t, pivot: pivotPlan, corners: ctx.cornersFull, aspect: ctx.aspect })
    const f = 1 - 0.06 * t
    const dir = new THREE.Vector3(0, Math.sin(elev * DEG), Math.cos(elev * DEG))
    const posV = new THREE.Vector3(...pivotPlan).addScaledVector(dir, s.dist * f)
    pos = [posV.x, posV.y, posV.z]
    quat = quatFromLook(posV, new THREE.Vector3(...pivotPlan), UP).toArray()
    lensShift = s.lensShift
  } else if (p <= 0.4) {
    if (!ctx._planAnchor) {
      const s = solveFit({ az: 0, elev: 71, fov: FOV_OUT, width: 0.85, centre: 44, pivot: pivotPlan, corners: ctx.cornersFull, aspect: ctx.aspect })
      ctx._planAnchor = { dist: s.dist * 0.94, lensShift: s.lensShift }
    }
    if (!ctx._b5Base) {
      ctx._b5Base = solveFit({ az: 0, elev: 22, fov: FOV_OUT, width: 0.77, centre: 54, pivot: pivotFront, corners: ctx.cornersFull, aspect: ctx.aspect })
    }
    const tR = (p - 0.25) / 0.15
    const t = 0.15 * smootherstep(tR / 0.15) + 0.85 * tR
    const pivot = [pivotPlan[0] + (pivotFront[0] - pivotPlan[0]) * t, pivotPlan[1] + (pivotFront[1] - pivotPlan[1]) * t, pivotPlan[2] + (pivotFront[2] - pivotPlan[2]) * t]
    const az = 0
    const elev = 71 + (22 - 71) * t
    const dist = ctx._planAnchor.dist + (ctx._b5Base.dist - ctx._planAnchor.dist) * t
    const dir = new THREE.Vector3(Math.sin(az * DEG) * Math.cos(elev * DEG), Math.sin(elev * DEG), Math.cos(az * DEG) * Math.cos(elev * DEG))
    const posV = new THREE.Vector3(...pivot).addScaledVector(dir, dist)
    pos = [posV.x, posV.y, posV.z]
    const lookT = new THREE.Vector3(0, 1.3 + (1.45 - 1.3) * t, 0 + (4.88 - 0) * t)
    quat = quatFromLook(posV, lookT, UP).toArray()
    lensShift = ctx._planAnchor.lensShift + (ctx._b5Base.lensShift - ctx._planAnchor.lensShift) * t
  } else if (p <= 0.44) {
    if (!ctx._b5Base) {
      ctx._b5Base = solveFit({ az: 0, elev: 22, fov: FOV_OUT, width: 0.77, centre: 54, pivot: pivotFront, corners: ctx.cornersFull, aspect: ctx.aspect })
    }
    const t = (p - 0.4) / 0.04
    const base = ctx._b5Base.pos
    const f = 1 - 0.08 * t
    pos = [0, pivotFront[1] + (base[1] - pivotFront[1]) * f, pivotFront[2] + (base[2] - pivotFront[2]) * f]
    const swayZ = 0.06 * Math.sin(t * Math.PI)
    const look = new THREE.Vector3(1.84 * t, 1.45, 4.88 + swayZ)
    quat = quatFromLook(new THREE.Vector3(...pos), look, UP).toArray()
    lensShift = ctx._b5Base.lensShift
  } else if (p <= 0.56) {
    const t = clamp((p - APPROACH_P0) / (APPROACH_P1 - APPROACH_P0), 0, 1)
    const xSlide = approachGlideX(p, ctx)
    const y = approachY(t, ctx)
    const z = approachZ(t, ctx)
    pos = [xSlide, y, z]
    const look = approachLookAt(z, xSlide, y, t)
    quat = quatFromLook(new THREE.Vector3(...pos), look, UP).toArray()
    lensShift = (ctx._b5Base ? ctx._b5Base.lensShift : 0) * (1 - smootherstep(clamp(t / 0.15, 0, 1)))
  } else if (p <= CROSS_P1) {
    const t = (p - CROSS_P0) / (CROSS_P1 - CROSS_P0)
    const z = 5.6 - 2.55 * clamp(t, 0, 1)
    pos = [E, EYE_INSIDE_Y, z]
    const tTurn = smootherstep((p - 0.6333) / 0.0117)
    const pLap0 = LAP_SPLINE.getPointAt(0)
    const pLap1 = LAP_SPLINE.getPointAt(Math.min(2.0 / LAP_LENGTH, 0.999))
    const lapDir0 = new THREE.Vector3(pLap1.x - pLap0.x, 0, pLap1.z - pLap0.z).normalize()
    const right = new THREE.Vector3().crossVectors(lapDir0, UP).normalize()
    const fwdLap = lapDir0.clone().multiplyScalar(Math.cos(10 * DEG * tTurn)).addScaledVector(right, Math.sin(10 * DEG * tTurn)).normalize()
    const fwd = new THREE.Vector3(0, 0, -1).lerp(fwdLap, tTurn).normalize()
    const look = new THREE.Vector3(pos[0], EYE_INSIDE_Y, z).addScaledVector(fwd, 3.5)
    look.y = EYE_INSIDE_Y + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.5
    quat = quatFromLook(new THREE.Vector3(...pos), look, UP).toArray()
  } else if (p <= 0.945) {
    const u = (p - LAP_P0) / (0.945 - LAP_P0)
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
    if (dir.length() < 1e-4) {
      dir = new THREE.Vector3(LAP_END_DIR[0], 0, LAP_END_DIR[2])
    }
    dir.normalize()
    if (u > 0.82) {
      const w = smootherstep((u - 0.82) / 0.18)
      dir.lerp(new THREE.Vector3(0, 0, 1), w).normalize()
    }
    const right = new THREE.Vector3().crossVectors(dir, UP).normalize()
    const leadTaper = u > 0.82 ? 1 - smootherstep((u - 0.82) / 0.18) : 1
    const leadA = 10 * leadTaper * DEG
    const fwd = dir.clone().multiplyScalar(Math.cos(leadA)).addScaledVector(right, Math.sin(leadA)).normalize()
    const horiz = 3.5
    const look = current.clone().addScaledVector(fwd, horiz)
    look.y = pos[1] + Math.tan(PITCH_INSIDE_DEG * DEG) * horiz
    quat = quatFromLook(current, look, UP).toArray()
  } else if (p <= 0.985) {
    const t = smootherstep((p - 0.945) / 0.04)
    const z = LAP_END[1] + (4.3 - LAP_END[1]) * t
    pos = [EXIT_X, EYE_INSIDE_Y, z]
    const look = new THREE.Vector3(pos[0], EYE_INSIDE_Y + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.5, pos[2] + 3.5)
    quat = quatFromLook(new THREE.Vector3(...pos), look, UP).toArray()
  } else {
    pos = [EXIT_X, EYE_INSIDE_Y, 4.3]
    const look = new THREE.Vector3(pos[0], EYE_INSIDE_Y + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.5, pos[2] + 3.5)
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


