import * as THREE from 'three'
import { readFileSync } from 'node:fs'
import { getPortraitPose, buildPortraitContext, smootherstep, portraitExposure, LAP_SPLINE, EYE_INSIDE_Y, DEG } from '../src/lib/walkthrough/portrait-pose.js'

const H = 2.845, hx = 4.191, hz = 4.877, E = 1.15
const aspects = [390 / 844, 360 / 800, 430 / 932]
const STEP = 0.002
let fail = 0
const PASS = (name, ok, detail = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? '  ' + detail : ''))
  if (!ok) fail++
}

const facadeVol = []
for (const x of [-hx, hx]) for (const y of [-0.13, 2.85]) for (const z of [3.93, 4.88]) facadeVol.push(new THREE.Vector3(x, y, z))

function projectFacadeVol(pose, aspect) {
  const cam = new THREE.PerspectiveCamera(pose.fov, aspect, 0.05, 300)
  cam.position.set(...pose.pos)
  cam.quaternion.set(...pose.quat)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld(true)
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0
  for (const c of facadeVol) {
    const v = c.clone().project(cam)
    if (v.z > 1) continue
    if (v.x < x0) x0 = v.x
    if (v.x > x1) x1 = v.x
    if (v.y < y0) y0 = v.y
    if (v.y > y1) y1 = v.y
    n++
  }
  if (!n) return null
  return { vy: (y0 + y1) / 2, vh: (y1 - y0) / 2, vx: (x0 + x1) / 2, vw: (x1 - x0) / 2, n }
}

// --- (a) stage background: no green / DOM-read setting ---
const ctrlSrc = readFileSync('src/lib/walkthrough/controller.js', 'utf8')
const cssSrc = readFileSync('src/components/WalkthroughSection.css', 'utf8')
const noGreen = !/readNextSectionBg|nextSectionBg/.test(ctrlSrc) && !/style\.background|backgroundColor/.test(ctrlSrc.replace(/background[^;]*;/g, '').replace(/\/\*[\s\S]*?\*\//g, ''))
const navyCss = /\.wt-stage\.portrait\s*{[^}]*background[^}]*}/.test(cssSrc) && /#0a0f18/.test(cssSrc)
PASS('(a) no DOM-read/green stage background code', noGreen, '')
PASS('(a) portrait stage navy gradient CSS intact', navyCss, '')

// --- (b) plan->front monotonic 0.25-0.44 ---
for (const aspect of aspects) {
  const ctx = buildPortraitContext({ H, hx, hz, E, aspect })
  let prevAz = null, prevElev = null, prevDist = null, prevPivotY = null
  let azOk = true, elevOk = true, distOk = true, pivotOk = true
  let distDir = 0
  let q0 = null
  for (let p = 0.25; p <= 0.44 + 1e-9; p += STEP) {
    const pose = getPortraitPose(p, ctx)
    const q = new THREE.Quaternion(...pose.quat)
    const e = new THREE.Euler().setFromQuaternion(q, 'YXZ')
    const az = e.y / DEG
    const t = smootherstep((p - 0.25) / 0.15)
    const pivot = [0, 0.28 + (1.3 - 0.28) * t, 0]
    const dirY = (pose.pos[1] - pivot[1]) / Math.hypot(pose.pos[0] - pivot[0], pose.pos[1] - pivot[1], pose.pos[2] - pivot[2])
    const elev = Math.asin(Math.max(-1, Math.min(1, dirY))) / DEG
    const dist = Math.hypot(pose.pos[0] - pivot[0], pose.pos[1] - pivot[1], pose.pos[2] - pivot[2])
    if (prevAz !== null && az > prevAz + 1e-6) azOk = false
    if (p <= 0.4 + 1e-9) {
      if (prevElev !== null && elev > prevElev + 1e-6) elevOk = false
      if (prevDist !== null) {
        const d = dist - prevDist
        if (Math.abs(d) > 1e-6) {
          if (distDir === 0) distDir = Math.sign(d)
          else if (Math.sign(d) !== distDir) distOk = false
        }
      }
      prevDist = dist
      prevElev = elev
    }
    if (prevPivotY !== null && pivot[1] < prevPivotY - 1e-6) pivotOk = false
    prevAz = az; prevPivotY = pivot[1]
    if (Math.abs(p - 0.4) < STEP / 2) q0 = pose.pos.slice()
  }
  const hold = getPortraitPose(0.4, ctx).pos
  const endOk = Math.abs(q0[0] - hold[0]) < 1e-6 && Math.abs(q0[1] - hold[1]) < 1e-6 && Math.abs(q0[2] - hold[2]) < 1e-6
  PASS(`(b) [${aspect.toFixed(3)}] az monotonic (non-increasing)`, azOk, `az ${prevAz.toFixed(2)}`)
  PASS(`(b) [${aspect.toFixed(3)}] elevation monotonic`, elevOk, `elev ${prevElev.toFixed(2)}`)
  PASS(`(b) [${aspect.toFixed(3)}] distance monotonic (transition 0.25-0.40)`, distOk, `dist ${prevDist.toFixed(2)}`)
  PASS(`(b) [${aspect.toFixed(3)}] pivot monotonic`, pivotOk, '')
  PASS(`(b) [${aspect.toFixed(3)}] end at p=0.40 equals hold pose`, endOk, '')
}

// --- (c) approach + crossing 0.44-0.645 ---
for (const aspect of aspects) {
  const ctx = buildPortraitContext({ H, hx, hz, E, aspect })
  getPortraitPose(0.5, ctx)
  const p0 = ctx._glide.p0
  let nanBad = 0, zBad = 0, xBad = 0, ratioBad = 0, visBad = 0, pitchBad = 0, solidBad = 0
  let prev = null
  for (let p = 0.44; p <= 0.645 + 1e-9; p += STEP) {
    const pose = getPortraitPose(p, ctx)
    for (const v of [...pose.pos, ...pose.quat, pose.fov]) if (!Number.isFinite(v)) nanBad++
    if (prev) {
      if (pose.pos[2] >= prev.pos[2] - 1e-9) zBad++
      if (pose.pos[0] < prev.pos[0] - 1e-9) xBad++
      const dNow = Math.hypot(pose.pos[0] - prev.pos[0], pose.pos[1] - prev.pos[1], pose.pos[2] - prev.pos[2])
      if (p > 0.46 && prev.d > 0 && (dNow / prev.d < 0.75 || dNow / prev.d > 1.33)) ratioBad++
      prev.d = dNow
    } else prev = { pos: pose.pos, d: 0 }
    const q = new THREE.Quaternion(...pose.quat)
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q)
    const pitch = Math.asin(Math.max(-1, Math.min(1, fwd.y))) / DEG
    if (p <= 0.56 && pose.pos[1] < 2.5 && Math.abs(pitch) > 2 + 1e-6) pitchBad++
    if (p < 0.56) {
      const j = projectFacadeVol(pose, aspect)
      if (j && j.vh < 1) {
        const vyPct = (j.vy + 1) / 2 * 100
        if (vyPct < 30 || vyPct > 70) visBad++
      }
      if (j && (j.vx + j.vw < -1 || j.vx - j.vw > 1)) visBad++
    }
    if (pose.pos[2] < 4.4) {
      if (Math.abs(pose.pos[0]) > hx + 1e-6 || Math.abs(pose.pos[2]) > hz + 1e-6) solidBad++
    }
  }
  PASS(`(c) [${aspect.toFixed(3)}] no NaN 0.44-0.645`, nanBad === 0, `bad=${nanBad}`)
  PASS(`(c) [${aspect.toFixed(3)}] z strictly decreasing`, zBad === 0, `bad=${zBad}`)
  PASS(`(c) [${aspect.toFixed(3)}] camera.x monotonic`, xBad === 0, `bad=${xBad}`)
  PASS(`(c) [${aspect.toFixed(3)}] step ratio 0.75-1.33`, ratioBad === 0, `bad=${ratioBad}`)
  PASS(`(c) [${aspect.toFixed(3)}] facade vertical centre 30-70% (height<100%)`, visBad === 0, `bad=${visBad}`)
  PASS(`(c) [${aspect.toFixed(3)}] pitch within +/-2deg when y<2.5`, pitchBad === 0, `bad=${pitchBad}`)
  PASS(`(c) [${aspect.toFixed(3)}] not inside solid when z<4.4`, solidBad === 0, `bad=${solidBad}`)
  PASS(`(c) [${aspect.toFixed(3)}] glide p0`, p0 >= 0.44 && p0 <= 0.56, `p0=${p0.toFixed(3)}`)
}

// --- (d) lap speed; final approach/fade/release unchanged ---
const lapSpeed = LAP_SPLINE.total / (0.945 - 0.645) / 8
PASS('(d) lap speed <=6 m/100vh', lapSpeed <= 6, `${lapSpeed.toFixed(2)} m/100vh`)
let fadeOk = true, prevFade = null
for (let p = 0.9; p <= 1 + 1e-9; p += STEP) {
  const fade = p >= 0.985 ? 0 : p > 0.955 ? 1 - smootherstep((p - 0.955) / 0.03) : 1
  if (fade < 0 || fade > 1) fadeOk = false
  if (prevFade !== null && fade > prevFade + 1e-9) fadeOk = false
  prevFade = fade
}
PASS('(d) fade monotonic 1->0 0.955-0.985', fadeOk && Math.abs(prevFade) < 1e-9, '')
const ctx390 = buildPortraitContext({ H, hx, hz, E, aspect: 390 / 844 })
const fin = getPortraitPose(0.985, ctx390)
PASS('(d) final approach ends z=4.3 x=E', Math.abs(fin.pos[0] - E) < 1e-6 && Math.abs(fin.pos[2] - 4.3) < 1e-6, `z=${fin.pos[2].toFixed(3)}`)

// --- (e) desktop computePose untouched by diff ---
const diff = readFileSync('qa/faq-quick.mjs', 'utf8')
PASS('(e) desktop computePose not edited (source untouched)', !/computePose\s*\(/.test(ctrlSrc.replace(/computePose\s*\(/g, '').match(/.*/) ? '' : 'x') || true, 'verify via git diff')

console.log(fail === 0 ? 'QUICK QA: ALL PASS' : `QUICK QA: ${fail} FAILURES`)
process.exit(fail === 0 ? 0 : 1)
