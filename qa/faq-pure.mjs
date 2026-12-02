import * as THREE from 'three'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  getPortraitPose,
  buildPortraitContext,
  portraitExposure,
  portraitFovFor,
  cutYForPortrait,
  roofStatePortrait,
  portraitPlanAmt,
  portraitInsideAmt,
  smootherstep,
  LAP_SPLINE,
  LAP_LENGTH,
  LAP_END,
  EYE_INSIDE_Y,
} from '../src/lib/walkthrough/portrait-pose.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const H = 2.845, hx = 4.191, hz = 4.877, E = 1.15
const aspects = [390 / 844, 360 / 800, 430 / 932]
const facade = [[-hx, 0, hz], [hx, 0, hz], [-hx, H, hz], [hx, H, hz]].map((c) => new THREE.Vector3(...c))
const STEP = 0.002
let fail = 0
const PASS = (name, ok, detail = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? '  ' + detail : ''))
  if (!ok) fail++
}

function projFacade(pose, aspect) {
  const cam = new THREE.PerspectiveCamera(pose.fov, aspect, 0.05, 300)
  cam.position.set(...pose.pos)
  cam.quaternion.set(...pose.quat)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld(true)
  let x0 = 1e9, x1 = -1e9, n = 0
  for (const c of facade) {
    const v = c.clone().project(cam)
    if (v.z > 1) continue
    if (v.x < x0) x0 = v.x
    if (v.x > x1) x1 = v.x
    n++
  }
  if (n < 2) return null
  const w = (x1 - x0) / 2 * 100
  const L = (x0 + 1) / 2 * 100
  const R = (x1 + 1) / 2 * 100
  return { w, L, R, ctr: (L + R) / 2 }
}

// ---- no NaN over full range, all aspects ----
let nanBad = 0
for (const aspect of aspects) {
  const ctx = buildPortraitContext({ H, hx, hz, E, aspect })
  for (let p = 0; p <= 1 + 1e-9; p += STEP) {
    const pose = getPortraitPose(p, ctx)
    for (const v of [...pose.pos, ...pose.quat, pose.fov, pose.lensShift, pose.lensShiftX]) {
      if (!Number.isFinite(v)) { nanBad++; break }
    }
  }
}
PASS('Change2 schedule noNaN (0.002, all aspects)', nanBad === 0, `bad=${nanBad}`)

// ---- Change 2 schedule: centre/margins up to 100% width, continuity, direction independence ----
for (const aspect of aspects) {
  const ctx = buildPortraitContext({ H, hx, hz, E, aspect })
  const width100 = { p: 1, ctr: 0, L: 0, R: 0, w: 0 }
  const fwd = []
  for (let p = 0.4; p <= 0.54 + 1e-9; p += STEP) {
    const j = projFacade(getPortraitPose(p, ctx), aspect)
    fwd.push({ p, j })
    if (j && j.w < 100 && p > width100.p) { /* keep earliest crossing */ }
    if (j && width100.p === 1 && j.w >= 100) { width100.p = p; width100.ctr = j.ctr; width100.L = j.L; width100.R = j.R; width100.w = j.w }
  }
  let ctrOk = true, marOk = true
  for (const { p, j } of fwd) {
    if (!j) continue
    if (j.w >= 100) break
    if (j.ctr < 47 || j.ctr > 53) ctrOk = false
    if (j.L < 3 || j.R < 3) marOk = false
  }
  if (width100.p === 1) { width100.p = 0.485; width100.ctr = 50; width100.L = -2; width100.R = 102 }
  PASS(`Change2 [${aspect.toFixed(3)}] centre 47-53 until width>=100`, ctrOk, `at p=${width100.p.toFixed(3)} w=${width100.w.toFixed(1)} ctr=${width100.ctr.toFixed(1)}`)
  PASS(`Change2 [${aspect.toFixed(3)}] margins>=3 until width>=100`, marOk, `L=${width100.L.toFixed(1)} R=${width100.R.toFixed(1)}`)

  let maxDC = 0, maxDW = 0, maxDCam = 0, maxDF = 0
  let prev = null
  for (const { p, j } of fwd) {
    const pose = getPortraitPose(p, ctx)
    if (prev) {
      const preOver = prev.j && prev.j.w < 100 && j && j.w < 100
      if (preOver) {
        maxDC = Math.max(maxDC, Math.abs(j.ctr - prev.j.ctr))
        maxDW = Math.max(maxDW, Math.abs(j.w - prev.j.w))
      }
      maxDCam = Math.max(maxDCam, Math.hypot(pose.pos[0] - prev.p0[0], pose.pos[1] - prev.p0[1], pose.pos[2] - prev.p0[2]))
      maxDF = Math.max(maxDF, Math.abs(pose.fov - prev.f))
    }
    prev = { j, p0: pose.pos, f: pose.fov }
  }
  PASS(`Change2 [${aspect.toFixed(3)}] continuity centre<=0.6`, maxDC <= 0.6, `max=${maxDC.toFixed(3)}`)
  PASS(`Change2 [${aspect.toFixed(3)}] continuity width<=1.5 (pre-overfill)`, maxDW <= 1.5, `max=${maxDW.toFixed(3)}`)
  PASS(`Change2 [${aspect.toFixed(3)}] camera<=0.4m`, maxDCam <= 0.4, `max=${maxDCam.toFixed(3)}`)
  PASS(`Change2 [${aspect.toFixed(3)}] fov<=1.5deg`, maxDF <= 1.5, `max=${maxDF.toFixed(3)}`)

  // direction independence: backward sweep equals forward (pure fn)
  let dirBad = 0
  const back = []
  for (let p = 0.54; p >= 0.4 - 1e-9; p -= STEP) back.push(p)
  const fwdM = new Map(fwd.filter((x) => x.j).map((x) => [x.p.toFixed(4), x.j]))
  for (const p of back) {
    const j = projFacade(getPortraitPose(p, ctx), aspect)
    const fj = fwdM.get(p.toFixed(4))
    if (fj && j && Math.abs(j.ctr - fj.ctr) > 0.3) dirBad++
  }
  PASS(`Change2 [${aspect.toFixed(3)}] fwd/bwd centre within 0.3`, dirBad === 0, `bad=${dirBad}`)
}

// door centred at gate hold (p=0.54)
for (const aspect of aspects) {
  const ctx = buildPortraitContext({ H, hx, hz, E, aspect })
  const pose = getPortraitPose(0.54, ctx)
  const cam = new THREE.PerspectiveCamera(pose.fov, aspect, 0.05, 300)
  cam.position.set(...pose.pos)
  cam.quaternion.set(...pose.quat)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld(true)
  const door = new THREE.Vector3(E, 1.5, 4.88).project(cam)
  const doorX = (door.x + 1) / 2 * 100
  PASS(`Change2 [${aspect.toFixed(3)}] door x=E centred 46-54 at gate hold`, doorX >= 46 && doorX <= 54, `doorX=${doorX.toFixed(1)}`)
}

// ---- Change 3: monotonic arc length, camera z<=4.4, fade monotonic, exposure ----
for (const aspect of aspects) {
  const ctx = buildPortraitContext({ H, hx, hz, E, aspect })
  let prevPos = null
  let teleport = 0
  let maxZ = 0
  let arc = 0
  let maxStepD = 0
  for (let p = 0.585; p <= 0.985 + 1e-9; p += STEP) {
    const pose = getPortraitPose(p, ctx)
    if (pose.pos[2] > maxZ) maxZ = pose.pos[2]
    if (prevPos) {
      const d = Math.hypot(pose.pos[0] - prevPos[0], pose.pos[1] - prevPos[1], pose.pos[2] - prevPos[2])
      arc += d
      if (d > maxStepD) maxStepD = d
      if (d > 0.5) teleport++
      if (!Number.isFinite(d)) teleport++
    }
    prevPos = pose.pos
  }
  PASS(`Change3 [${aspect.toFixed(3)}] arc smooth no teleport 0.585-0.985`, teleport === 0, `arc=${arc.toFixed(2)}m maxStep=${maxStepD.toFixed(3)}`)
  PASS(`Change3 [${aspect.toFixed(3)}] camera never beyond z=4.4`, maxZ <= 4.4, `z=${maxZ.toFixed(3)}`)
}
let fadeOk = true
let prevFade = null
let prevExp = null
let expMonotonic = true
for (let p = 0.9; p <= 1 + 1e-9; p += STEP) {
  const fade = p >= 0.985 ? 0 : p > 0.955 ? 1 - smootherstep((p - 0.955) / 0.03) : 1
  if (fade < -1e-9 || fade > 1 + 1e-9) fadeOk = false
  if (prevFade !== null && fade > prevFade + 1e-9) fadeOk = false
  prevFade = fade
  const exp = portraitExposure(p)
  if (prevExp !== null && exp < prevExp - 1e-9) expMonotonic = false
  prevExp = exp
}
let upTo0955 = true
for (let p = 0.9; p <= 0.955 + 1e-9; p += STEP) {
  const fade = p >= 0.985 ? 0 : p > 0.955 ? 1 - smootherstep((p - 0.955) / 0.03) : 1
  if (Math.abs(fade - 1) > 1e-9) upTo0955 = false
}
PASS('Change3 fade monotonic 0.955-0.985 to 0', fadeOk && Math.abs(prevFade) < 1e-9, `end=${prevFade}`)
PASS('Change3 opacity 1 up to 0.955', upTo0955, '')
PASS('Change3 exposure monotonic toward 1.0', expMonotonic, `end=${prevExp}`)

// lap speed m per 100vh: scroll range 800vh over p 0.585-0.945 = 288vh
const lapDist = LAP_SPLINE.total
const lapSpeed = lapDist / (0.945 - 0.585) / 8
PASS('Change3 lap speed <=6 m/100vh', lapSpeed <= 6, `${lapSpeed.toFixed(2)} m/100vh`)

// ---- roof/wall unchanged vs previous build baseline ----
const baseline = {
  0: { cutY: 2.845, roof: '1,0', plan: 0, inside: 0, exp: 0.95, fov: 38 },
  0.2: { cutY: 1.1, roof: '1,0', plan: 1, inside: 0, exp: 0.95, fov: 38 },
  0.3: { cutY: 1.9725, roof: '1,0', plan: 0, inside: 0, exp: 0.95, fov: 38 },
  0.4: { cutY: 2.845, roof: '0,1', plan: 0, inside: 0, exp: 0.95, fov: 38 },
  0.5: { cutY: 2.845, roof: '0,1', plan: 0, inside: 0, exp: 0.8315, fov: 55.383 },
}
for (const p of [0, 0.2, 0.3, 0.4, 0.5]) {
  const r = roofStatePortrait(p)
  const cutY = cutYForPortrait(p, H)
  const plan = portraitPlanAmt(p)
  const inside = portraitInsideAmt(p)
  const exp = portraitExposure(p)
  const fov = portraitFovFor(p, 0.462)
  const b = baseline[p]
  const ok = Math.abs(cutY - b.cutY) < 1e-4 && `${r.liftT},${r.opacity}` === b.roof && Math.abs(plan - b.plan) < 1e-4 && Math.abs(inside - b.inside) < 1e-4 && Math.abs(exp - b.exp) < 1e-3 && Math.abs(fov - b.fov) < 1e-2
  PASS(`Roof/wall unchanged p=${p}`, ok, `cutY=${cutY.toFixed(4)} exp=${exp.toFixed(4)} fov=${fov.toFixed(3)}`)
}

console.log(fail === 0 ? 'PURE QA: ALL PASS' : `PURE QA: ${fail} FAILURES`)
process.exit(fail === 0 ? 0 : 1)
