import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import {
  getPortraitPose,
  buildPortraitContext,
  cutYForPortrait,
  roofStatePortrait,
  portraitFovFor,
  projectWithLens,
  insideFovForAspect,
  LAP_LENGTH,
  EXIT_LENGTH,
  LAP_SPLINE,
  ISLAND_CENTRE,
} from '../src/lib/walkthrough/portrait-pose.js'

globalThis.self = globalThis
if (!globalThis.URL.createObjectURL) {
  globalThis.URL.createObjectURL = () => 'blob:shim'
  globalThis.URL.revokeObjectURL = () => {}
}
if (!globalThis.document) {
  class FakeImage { set src(v) { setTimeout(() => { if (this.onload) this.onload() }, 0) } }
  globalThis.document = { createElementNS: () => new FakeImage(), createElement: () => new FakeImage() }
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const bytes = readFileSync(join(root, 'public', 'assets', 'shop-small.glb'))
const gltf = await new Promise((resolve, reject) => {
  const l = new GLTFLoader()
  l.setMeshoptDecoder(MeshoptDecoder)
  l.parse(bytes.buffer, '', resolve, reject)
})
const scene = gltf.scene
const meshes = []
scene.traverse((o) => { if (o.isMesh) meshes.push(o) })
let maxTris = 0
let structure = null
for (const m of meshes) {
  const g = m.geometry
  const t = (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3
  if (t > maxTris) { maxTris = t; structure = m }
}
const box = new THREE.Box3().setFromObject(scene)
const center = new THREE.Vector3()
box.getCenter(center)
const floorY = box.min.y + 0.13
scene.position.set(-center.x, -floorY, -center.z)
scene.updateMatrixWorld(true)
const wbox = new THREE.Box3().setFromObject(scene)
const wsize = new THREE.Vector3()
wbox.getSize(wsize)
const H = wsize.y
const hx = wsize.x / 2
const hz = wsize.z / 2
const E = 1.15
const aspect = 390 / 844
const ctx = buildPortraitContext({ H, hx, hz, E, aspect })

const result = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`)

const P = []
for (let i = 0; i <= 500; i++) P.push(i / 500)

let nanBad = 0
const poses = new Map()
for (const p of P) {
  const pose = getPortraitPose(p, ctx)
  poses.set(p, pose)
  for (const v of [...pose.pos, ...pose.quat, pose.fov, pose.lensShift, pose.lensShiftX]) if (!Number.isFinite(v)) nanBad++
}
result('noNaN', nanBad === 0, `bad=${nanBad}`)

const inside = insideFovForAspect(aspect)
console.log(`INSIDE vFOV=${inside.toFixed(1)} hFOV=${(2 * Math.atan(aspect * Math.tan(inside / 2 * Math.PI / 180)) / Math.PI * 180).toFixed(1)}`)

let fovC = true
let fovM = true
let prevF = null
for (const p of P) {
  const f = portraitFovFor(p, ctx.aspect)
  if (p >= 0.585 && Math.abs(f - inside) > 1e-6) fovC = false
  if (p >= 0.54 && p <= 0.585) {
    if (prevF !== null && f < prevF - 1e-9) fovM = false
  }
  prevF = f
}
result('fovConst_ge585', fovC, `inside=${inside.toFixed(1)}`)
result('fovMonotonic_054_585', fovM)

let monoOk = true
let prevPos = null
for (const p of P) {
  if (p < 0.44 || p > 0.96) continue
  const pos = poses.get(p).pos
  if (prevPos) {
    const d = Math.hypot(pos[0] - prevPos[0], pos[1] - prevPos[1], pos[2] - prevPos[2])
    if (!(d > 0)) { monoOk = false; break }
  }
  prevPos = pos
}
result('arcMonotonic_044_096', monoOk)

let doorOk = true
let prevDoor = Infinity
for (const p of P) {
  if (p < 0.44 || p > 0.54) continue
  const pos = poses.get(p).pos
  const d = Math.hypot(pos[0] - E, pos[1] - 1.5, pos[2] - 4.88)
  if (!(d < prevDoor)) { doorOk = false; break }
  prevDoor = d
}
result('doorDistStrictDec_044_054', doorOk)

let centreOk = true
let marginOk = true
for (let i = 0; i <= 23; i++) {
  const p = 0.445 + i * 0.005
  const pose = getPortraitPose(p, ctx)
  const m = projectWithLens(pose.pos, pose.quat, pose.fov, pose.lensShift, ctx.aspect, ctx.cornersFull, pose.lensShiftX)
  if (m.widthPct < 92 && !(m.centreXPct >= 46 && m.centreXPct <= 54)) centreOk = false
  if (m.widthPct < 95 && !(m.leftPct >= 3 && m.rightPct >= 3)) marginOk = false
}
result('change2Centre46_54', centreOk)
result('change2Margins_ge3', marginOk)

let backOk = true
const fwdY = []
for (const p of P) {
  if (p < 0.44 || p > 0.96) continue
  const q = poses.get(p).quat
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(...q))
  fwdY.push({ p, fwd })
}
let minDot = 1
for (let i = 1; i < fwdY.length; i++) {
  minDot = Math.min(minDot, fwdY[i].fwd.dot(fwdY[i - 1].fwd))
}
backOk = minDot >= -0.2
result('noBackView_minDot', backOk, `minDot=${minDot.toFixed(3)}`)

let rateOk = true
let worstRate = 0
let worstAt = 0
for (let i = 0; i < fwdY.length; i++) {
  const pEnd = fwdY[i].p + 0.0111
  let j = i
  while (j + 1 < fwdY.length && fwdY[j + 1].p <= pEnd) j++
  const angle = Math.acos(Math.min(1, Math.max(-1, fwdY[i].fwd.dot(fwdY[j].fwd)))) / Math.PI * 180
  const rate = angle
  if (rate > worstRate) { worstRate = rate; worstAt = fwdY[i].p }
  if (rate > 35) { rateOk = false; break }
}
result('yawRate_le35_per10vh', rateOk, `worst=${worstRate.toFixed(1)}deg at p=${worstAt.toFixed(3)}`)

const shuffled = []
for (let i = 0; i <= 400; i++) shuffled.push(i / 400)
for (let i = shuffled.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1))
  ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
}
let wallEq = true
const wallVals = new Map()
for (const p of shuffled) {
  const v = cutYForPortrait(p, H)
  if (wallVals.has(p) && Math.abs(wallVals.get(p) - v) > 1e-9) { wallEq = false; break }
  wallVals.set(p, v)
}
result('wallForwardBackEqual', wallEq)

const CELL = 0.4
const tris = []
const bbox = []
const grid = new Map()
const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3()
for (const m of meshes) {
  const mat = m.material
  if (!mat || mat.transparent || mat.alphaTest > 0) continue
  const g = m.geometry
  const pos = g.attributes.position
  const idx = g.index
  const mm = m.matrixWorld
  const push = (a, b, c) => {
    const e1 = b.clone().sub(a)
    const e2 = c.clone().sub(a)
    if (e1.cross(e2).length() < 1e-9) return
    const start = tris.length
    tris.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
    let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
    for (const p of [a, b, c]) {
      if (p.x < minX) minX = p.x
      if (p.y < minY) minY = p.y
      if (p.z < minZ) minZ = p.z
      if (p.x > maxX) maxX = p.x
      if (p.y > maxY) maxY = p.y
      if (p.z > maxZ) maxZ = p.z
    }
    bbox.push(minX, minY, minZ, maxX, maxY, maxZ)
    for (let ix = Math.floor(minX / CELL); ix <= Math.floor(maxX / CELL); ix++) {
      for (let iy = Math.floor(minY / CELL); iy <= Math.floor(maxY / CELL); iy++) {
        for (let iz = Math.floor(minZ / CELL); iz <= Math.floor(maxZ / CELL); iz++) {
          const k = ix + ',' + iy + ',' + iz
          let list = grid.get(k)
          if (!list) { list = []; grid.set(k, list) }
          list.push(start / 9)
        }
      }
    }
  }
  if (!idx) {
    for (let i = 0; i < pos.count; i += 3) {
      va.fromBufferAttribute(pos, i).applyMatrix4(mm)
      vb.fromBufferAttribute(pos, i + 1).applyMatrix4(mm)
      vc.fromBufferAttribute(pos, i + 2).applyMatrix4(mm)
      push(va, vb, vc)
    }
  } else {
    for (let i = 0; i < idx.count; i += 3) {
      va.fromBufferAttribute(pos, idx.getX(i)).applyMatrix4(mm)
      vb.fromBufferAttribute(pos, idx.getX(i + 1)).applyMatrix4(mm)
      vc.fromBufferAttribute(pos, idx.getX(i + 2)).applyMatrix4(mm)
      push(va, vb, vc)
    }
  }
}
const triDist2D = (t, px, pz) => {
  const o = t * 9
  const ax = tris[o], az = tris[o + 2]
  const bx = tris[o + 3], bz = tris[o + 5]
  const cx = tris[o + 6], cz = tris[o + 8]
  const abx = bx - ax, abz = bz - az
  const acx = cx - ax, acz = cz - az
  const apx = px - ax, apz = pz - az
  const d00 = abx * abx + abz * abz
  const d01 = abx * acx + abz * acz
  const d11 = acx * acx + acz * acz
  const d20 = apx * abx + apz * abz
  const d21 = apx * acx + apz * acz
  const denom = d00 * d11 - d01 * d01
  let v = denom > 1e-12 ? (d11 * d20 - d01 * d21) / denom : 0
  let w = denom > 1e-12 ? (d00 * d21 - d01 * d20) / denom : 0
  if (v < 0) v = 0
  if (w < 0) w = 0
  if (v + w > 1) { const s = v + w; v /= s; w /= s }
  const sx = ax + v * abx + w * acx
  const sz = az + v * abz + w * acz
  return Math.hypot(px - sx, pz - sz)
}
const isInsideSolid = (x, y, z, r) => {
  const ix0 = Math.floor((x - r) / CELL), ix1 = Math.floor((x + r) / CELL)
  const iy0 = Math.floor((y - r) / CELL), iy1 = Math.floor((y + r) / CELL)
  const iz0 = Math.floor((z - r) / CELL), iz1 = Math.floor((z + r) / CELL)
  for (let ix = ix0; ix <= ix1; ix++) {
    for (let iy = iy0; iy <= iy1; iy++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const list = grid.get(ix + ',' + iy + ',' + iz)
        if (!list) continue
        for (const t of list) {
          const bb = t * 6
          if (x + r < bbox[bb] || x - r > bbox[bb + 3] || y + r < bbox[bb + 1] || y - r > bbox[bb + 4] || z + r < bbox[bb + 2] || z - r > bbox[bb + 5]) continue
          if (triDist2D(t, x, z) < r) return true
        }
      }
    }
  }
  return false
}
let colBad = 0
let colFirst = null
for (let q = 0.54; q <= 0.96 + 1e-9; q += 0.01) {
  const pose = getPortraitPose(q, ctx)
  if (isInsideSolid(pose.pos[0], pose.pos[1], pose.pos[2], 0.35)) {
    colBad++
    if (colFirst === null) colFirst = q
  }
}
result('collisionInside_035', colBad === 0, `bad=${colBad} first=${colFirst ?? '-'}`)

let windOk = true
let islandOk = true
let finalZOk = true
let signedArea = 0
for (let i = 1; i < 100; i++) {
  const p0 = 0.585 + (i - 1) * 0.00275
  const p1 = Math.min(0.86, 0.585 + i * 0.00275)
  const a = getPortraitPose(Math.min(0.86, p0), ctx).pos
  const b = getPortraitPose(p1, ctx).pos
  signedArea += (b[0] - a[0]) * (b[2] + a[2])
}
const clockwise = signedArea < 0
for (let i = 0; i <= 110; i++) {
  const p = 0.61 + i * 0.0025
  if (p > 0.82) break
  const pose = getPortraitPose(p, ctx)
  const q = new THREE.Quaternion(...pose.quat)
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q)
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0))
  const toIsland = new THREE.Vector3(ISLAND_CENTRE[0] - pose.pos[0], 0, ISLAND_CENTRE[2] - pose.pos[2])
  if (toIsland.dot(right) < -0.1) islandOk = false
}
const finalPose = getPortraitPose(0.94, ctx)
const fwdFinal = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(...finalPose.quat))
finalZOk = fwdFinal.dot(new THREE.Vector3(0, 0, 1)) > Math.cos(15 * Math.PI / 180)
result('windingClockwise', clockwise)
result('islandOnRight', islandOk)
result('finalLegFacesPlusZ', finalZOk, `dot=${fwdFinal.dot(new THREE.Vector3(0, 0, 1)).toFixed(3)}`)

console.log(`LAP_LENGTH=${LAP_LENGTH.toFixed(2)} EXIT_LENGTH=${EXIT_LENGTH.toFixed(2)}`)
console.log(`lap speed=${(LAP_LENGTH / 2.2).toFixed(2)} m/100vh; exit speed=${(EXIT_LENGTH / 0.8).toFixed(2)} m/100vh`)
