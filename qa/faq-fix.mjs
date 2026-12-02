import * as THREE from 'three'
import { readFileSync } from 'node:fs'
import { getPortraitPose, buildPortraitContext, portraitExposure, cutYForPortrait, roofStatePortrait, portraitPlanAmt, portraitInsideAmt, smootherstep, DEG } from '../src/lib/walkthrough/portrait-pose.js'

const H = 2.845, hx = 4.191, hz = 4.877, E = 1.15
const aspects = [390 / 844, 360 / 800, 430 / 932]
const STEP = 0.0005
let fail = 0
const PASS = (name, ok, detail = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? '  ' + detail : ''))
  if (!ok) fail++
}

const fadeFor = (p) => (p >= 0.985 ? 0 : p > 0.955 ? 1 - smootherstep((p - 0.955) / 0.03) : 1)

function sample(p, ctx) {
  const pose = getPortraitPose(p, ctx)
  const q = new THREE.Quaternion(...pose.quat)
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q)
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ')
  const rs = roofStatePortrait(p)
  return {
    x: pose.pos[0], y: pose.pos[1], z: pose.pos[2],
    yaw: e.y / DEG, pitch: Math.asin(Math.max(-1, Math.min(1, fwd.y))) / DEG,
    fov: pose.fov, lensY: pose.lensShift, lensX: pose.lensShiftX,
    exp: portraitExposure(p), cutY: cutYForPortrait(p, H),
    roofLift: rs.liftT, roofOp: rs.opacity,
    plan: portraitPlanAmt(p), inside: portraitInsideAmt(p), fade: fadeFor(p),
  }
}

// ---- Fix 1 scan ----
for (const aspect of aspects) {
  const ctx = buildPortraitContext({ H, hx, hz, E, aspect })
  const names = ['x', 'y', 'z', 'yaw', 'pitch', 'fov', 'lensY', 'lensX', 'exp', 'cutY', 'roofLift', 'roofOp', 'plan', 'inside', 'fade']
  const series = {}
  for (const n of names) series[n] = []
  let p = 0
  while (p <= 1 + 1e-9) {
    const s = sample(p, ctx)
    for (const n of names) series[n].push(s[n])
    p += STEP
  }
  // forward vectors for wrap-free angular change
  const fwdSeries = []
  p = 0
  while (p <= 1 + 1e-9) {
    const pose = getPortraitPose(p, ctx)
    const q = new THREE.Quaternion(...pose.quat)
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q)
    fwdSeries.push(fwd)
    p += STEP
  }
  const flags = []
  for (const n of names) {
    const arr = series[n]
    for (let i = 1; i < arr.length; i++) {
      let d
      if (n === 'yaw') {
        d = Math.acos(Math.max(-1, Math.min(1, fwdSeries[i].dot(fwdSeries[i - 1])))) / DEG
      } else {
        d = Math.abs(arr[i] - arr[i - 1])
      }
      if (d <= (n === 'yaw' ? 1e-3 : 1e-5)) continue
      const lo = Math.max(0, i - 10), hi = Math.min(arr.length - 1, i + 10, fwdSeries.length - 1)
      const meds = []
      for (let k = Math.max(1, lo); k <= hi; k++) {
        if (k === i) continue
        meds.push(n === 'yaw' ? Math.acos(Math.max(-1, Math.min(1, fwdSeries[k].dot(fwdSeries[k - 1])))) / DEG : Math.abs(arr[k] - arr[k - 1]))
      }
      meds.sort((a, b) => a - b)
      const med = meds.length ? meds[Math.floor(meds.length / 2)] : 0
      if (d > Math.max(4 * med, n === 'yaw' ? 1e-3 : 1e-5)) {
        let neighbors = 0
        for (let k = Math.max(1, i - 5); k <= Math.min(arr.length - 1, i + 5); k++) {
          if (k === i) continue
          const dk = n === 'yaw' ? Math.acos(Math.max(-1, Math.min(1, fwdSeries[k].dot(fwdSeries[k - 1])))) / DEG : Math.abs(arr[k] - arr[k - 1])
          if (dk >= d * 0.7) neighbors++
        }
        if (neighbors < 2) flags.push({ p: (i * STEP).toFixed(4), q: n, a: arr[i - 1], b: arr[i] })
      }
    }
  }
  PASS(`(a) scan flags nothing [${aspect.toFixed(3)}]`, flags.length === 0, flags.slice(0, 4).map((f) => `${f.p}:${f.q} ${f.a.toPrecision(4)}->${f.b.toPrecision(4)}`).join(' '))
}

// ---- Fix 2 motion floor ----
for (const aspect of aspects) {
  const ctx = buildPortraitContext({ H, hx, hz, E, aspect })
  let worst = 1
  let worstWin = 0
  for (let p0 = 0.02; p0 <= 0.985 - 0.0125 + 1e-9; p0 += 0.0125) {
    let move = 0, rot = 0, distCh = 0, fovCh = 0
    let prev = null
    let inside = false
    for (let p = p0; p <= p0 + 0.0125 + 1e-9; p += 0.0025) {
      const s = sample(p, ctx)
      if (s.z < 4.88) inside = true
      if (prev) {
        move += Math.hypot(s.x - prev.x, s.y - prev.y, s.z - prev.z)
        rot = Math.max(rot, Math.abs(s.yaw - prev.yaw))
        const dP = Math.hypot(s.x, s.y - 1.3, s.z)
        const dQ = Math.hypot(prev.x, prev.y - 1.3, prev.z)
        distCh = Math.max(distCh, Math.abs(dP - dQ) / Math.max(1e-9, dQ))
        fovCh = Math.max(fovCh, Math.abs(s.fov - prev.fov))
      }
      prev = s
    }
    const ok = move >= (inside ? 0.3 : 0.8) || rot >= 1.5 || distCh >= 0.02 || fovCh >= 1
    const m = Math.min(1, move / (inside ? 0.3 : 0.8), rot / 1.5, distCh / 0.02, fovCh / 1)
    if (m < worst) { worst = m; worstWin = p0 }
    if (!ok) PASS(`(b) [${aspect.toFixed(3)}] window ${p0.toFixed(3)}`, false, `move=${move.toFixed(2)} rot=${rot.toFixed(2)} dist=${(distCh * 100).toFixed(1)}% fov=${fovCh.toFixed(2)}`)
  }
  PASS(`(b) [${aspect.toFixed(3)}] all windows move`, true, `worst margin=${worst.toFixed(3)} @p=${worstWin.toFixed(3)}`)
}

// ---- Fix 3 joints ----
const joints = [0.07, 0.18, 0.25, 0.4, 0.44, 0.56, 0.645, 0.945]
const ctx = buildPortraitContext({ H, hx, hz, E, aspect: 390 / 844 })
let jointBad = 0
for (const b of joints) {
  const a = sample(Math.max(0, b - 0.002), ctx)
  const c = sample(Math.min(1, b + 0.002), ctx)
  const dPos = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z)
  const dYaw = Math.min(Math.abs(c.yaw - a.yaw), 360 - Math.abs(c.yaw - a.yaw))
  const dPitch = Math.abs(c.pitch - a.pitch)
  const dFov = Math.abs(c.fov - a.fov)
  const dLens = Math.abs(c.lensY - a.lensY) + Math.abs(c.lensX - a.lensX)
  if (dPos > 1.0 || dYaw > 6 || dPitch > 4 || dFov > 10 || dLens > 0.02) {
    jointBad++
    console.log('joint', b, 'dPos', dPos.toFixed(3), 'dYaw', dYaw.toFixed(2), 'dPitch', dPitch.toFixed(2), 'dFov', dFov.toFixed(2), 'dLens', dLens.toFixed(4))
  }
}
PASS('(c) joints continuous at beat boundaries', jointBad === 0, `bad=${jointBad}`)

// distance-to-facade derivative sign from approach start to lap start
let sign = 0, signBad = 0
let prevZ = null
for (let p = 0.44; p <= 0.645 + 1e-9; p += 0.001) {
  const s = sample(p, ctx)
  if (prevZ !== null) {
    const d = s.z - prevZ
    if (d < -1e-9) {
      if (sign === 0) sign = -1
      else if (sign !== -1) signBad++
    } else if (d > 1e-9) {
      if (sign === 0) sign = 1
      else if (sign !== 1) signBad++
    }
  }
  prevZ = s.z
}
PASS('(c) distance to facade monotonic 0.44-0.645', signBad === 0, `sign=${sign}`)

// ---- (d) grep toggles / compile ----
const ctrl = readFileSync('src/lib/walkthrough/controller.js', 'utf8')
const updateEffects = ctrl.slice(ctrl.indexOf('updateEffects()'), ctrl.indexOf('effectsKey('))
const updateMood = ctrl.slice(ctrl.indexOf('updateMood()'), ctrl.indexOf('computeDirections()'))
const badTok = /\.visible\s*=\s*(fxScale|gAmt|rs\.opacity)|roofGroup\.visible|l\.mesh\.visible|g\.mesh\.visible|mat\.depthWrite|mat\.transparent/
const toggleBad = badTok.test(updateEffects) || badTok.test(updateMood)
const compileOk = /renderer\.compile\(this\.scene,\s*this\.camera\)/.test(ctrl)
PASS('(d) no per-frame visible/transparent/depthWrite toggles', !toggleBad, '')
PASS('(d) renderer.compile warm-up present', compileOk, '')

console.log(fail === 0 ? 'FIX QA: ALL PASS' : `FIX QA: ${fail} FAILURES`)
process.exit(fail === 0 ? 0 : 1)
