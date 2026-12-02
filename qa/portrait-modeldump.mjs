import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

globalThis.self = globalThis
if (!globalThis.URL.createObjectURL) {
  globalThis.URL.createObjectURL = () => 'blob:shim'
  globalThis.URL.revokeObjectURL = () => {}
}
if (!globalThis.document) {
  class FakeImage { set src(v) { setTimeout(() => { if (this.onload) this.onload() }, 0) } }
  globalThis.document = { createElementNS: () => new FakeImage(), createElement: () => new FakeImage() }
}

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const bytes = readFileSync(join(root, 'public', 'assets', 'shop-small.glb'))
const gltf = await new Promise((resolve, reject) => {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  loader.parse(bytes.buffer, '', resolve, reject)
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
const props = meshes.filter((m) => m !== structure)
const glassMeshes = props.filter((m) => m.material && m.material.transparent)

const box = new THREE.Box3().setFromObject(scene)
const size = new THREE.Vector3()
box.getSize(size)
const center = new THREE.Vector3()
box.getCenter(center)
console.log('BEFORE reposition: min', box.min.toArray().map((v) => +v.toFixed(3)), 'max', box.max.toArray().map((v) => +v.toFixed(3)), 'size', size.toArray().map((v) => +v.toFixed(3)), 'center', center.toArray().map((v) => +v.toFixed(3)))

const floorY = box.min.y + 0.13
scene.position.set(-center.x, -floorY, -center.z)
scene.updateMatrixWorld(true)
const wbox = new THREE.Box3().setFromObject(scene)
const wsize = new THREE.Vector3()
wbox.getSize(wsize)
const H = wsize.y, hx = wsize.x / 2, hz = wsize.z / 2, D = Math.max(wsize.x, wsize.y, wsize.z)
console.log('AFTER centering: min', wbox.min.toArray().map((v) => +v.toFixed(3)), 'max', wbox.max.toArray().map((v) => +v.toFixed(3)), 'size', wsize.toArray().map((v) => +v.toFixed(3)), 'H', +H.toFixed(3), 'hx', +hx.toFixed(3), 'hz', +hz.toFixed(3))

for (let i = 0; i < meshes.length; i++) {
  const m = meshes[i]
  const b = new THREE.Box3().setFromObject(m)
  const s = new THREE.Vector3()
  b.getSize(s)
  const mat = m.material
  console.log(`mesh[${i}]`, JSON.stringify({
    name: m.name,
    matName: mat ? (mat.name || '(unnamed)') : '(none)',
    transparent: mat ? !!mat.transparent : false,
    alphaTest: mat ? mat.alphaTest || 0 : 0,
    box: { min: b.min.toArray().map((v) => +v.toFixed(3)), max: b.max.toArray().map((v) => +v.toFixed(3)), size: s.toArray().map((v) => +v.toFixed(3)) },
    tris: Math.round((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3),
    isStructure: m === structure,
    isGlass: glassMeshes.includes(m),
  }))
}

const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3()
const meshTris = new Map()
for (const m of meshes) {
  const mat = m.material
  if (mat && mat.transparent) continue
  const g = m.geometry
  const pos = g.attributes.position
  const idx = g.index
  const mm = m.matrixWorld
  const arr = []
  const e1 = new THREE.Vector3()
  const e2 = new THREE.Vector3()
  const push = (a, b, c) => {
    e1.subVectors(b, a)
    e2.subVectors(c, a)
    if (e1.cross(e2).length() < 1e-9) return
    arr.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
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
  meshTris.set(m.name || `#${meshes.indexOf(m)}`, arr)
}

const CELL = 0.5
const grid = new Map()
const tris = []
const triBBox = []
const triOwner = []
const meshNames = []
for (const [name, arr] of meshTris) {
  const oi = meshNames.length
  meshNames.push(name)
  for (let i = 0; i < arr.length; i += 9) {
    const start = tris.length
    for (let k = 0; k < 9; k++) tris.push(arr[i + k])
    triOwner.push(oi)
    let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
    for (let k = 0; k < 9; k += 3) {
      const x = tris[start + k], y = tris[start + k + 1], z = tris[start + k + 2]
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (z < minZ) minZ = z
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
      if (z > maxZ) maxZ = z
    }
    triBBox.push(minX, minY, minZ, maxX, maxY, maxZ)
    const ix0 = Math.floor(minX / CELL), ix1 = Math.floor(maxX / CELL)
    const iy0 = Math.floor(minY / CELL), iy1 = Math.floor(maxY / CELL)
    const iz0 = Math.floor(minZ / CELL), iz1 = Math.floor(maxZ / CELL)
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iy = iy0; iy <= iy1; iy++) {
        for (let iz = iz0; iz <= iz1; iz++) {
          const k = ix + ',' + iy + ',' + iz
          let list = grid.get(k)
          if (!list) { list = []; grid.set(k, list) }
          list.push(start / 9)
        }
      }
    }
  }
}

const triDist = (t, px, py, pz) => {
  const ax = tris[t * 9], ay = tris[t * 9 + 1], az = tris[t * 9 + 2]
  const bx = tris[t * 9 + 3], by = tris[t * 9 + 4], bz = tris[t * 9 + 5]
  const cx = tris[t * 9 + 6], cy = tris[t * 9 + 7], cz = tris[t * 9 + 8]
  const abx = bx - ax, aby = by - ay, abz = bz - az
  const acx = cx - ax, acy = cy - ay, acz = cz - az
  const apx = px - ax, apy = py - ay, apz = pz - az
  let nx = aby * acz - abz * acy
  let ny = abz * acx - abx * acz
  let nz = abx * acy - aby * acx
  const nl2 = nx * nx + ny * ny + nz * nz
  if (nl2 < 1e-18) return Infinity
  const nd = (nx * apx + ny * apy + nz * apz) / nl2
  const qx = px - nx * nd
  const qy = py - ny * nd
  const qz = pz - nz * nd
  const qax = qx - ax, qay = qy - ay, qaz = qz - az
  const qbx = qx - bx, qby = qy - by, qbz = qz - bz
  const qcx = qx - cx, qcy = qy - cy, qcz = qz - cz
  const d00 = qax * qax + qay * qay + qaz * qaz
  const d01 = qax * qbx + qay * qby + qaz * qbz
  const d02 = qax * qcx + qay * qcy + qaz * qcz
  const d11 = qbx * qbx + qby * qby + qbz * qbz
  const d12 = qbx * qcx + qby * qcy + qbz * qcz
  const d22 = qcx * qcx + qcy * qcy + qcz * qcz
  const inv = 1 / Math.max(1e-18, d00 * d11 * d22 + 2 * d01 * d12 * d02 - d00 * d12 * d12 - d11 * d02 * d02 - d22 * d01 * d01)
  let u = (d11 * d22 - d12 * d12) * d00 + (d02 * d12 - d01 * d22) * d01 + (d01 * d12 - d02 * d11) * d02
  let v = (d02 * d12 - d01 * d22) * d00 + (d00 * d22 - d02 * d02) * d01 + (d01 * d02 - d00 * d12) * d02
  u *= inv
  v *= inv
  let w = 1 - u - v
  if (u < 0) u = 0
  if (v < 0) v = 0
  if (w < 0) w = 0
  const s = u + v + w
  if (s > 0) { u /= s; v /= s; w /= s }
  const sx = u * ax + v * bx + w * cx
  const sy = u * ay + v * by + w * cy
  const sz = u * az + v * bz + w * cz
  const dx = px - sx, dy = py - sy, dz = pz - sz
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

const distQ = (px, py, pz, r = 0) => {
  const ix0 = Math.floor((px - r) / CELL), ix1 = Math.floor((px + r) / CELL)
  const iy0 = Math.floor((py - r) / CELL), iy1 = Math.floor((py + r) / CELL)
  const iz0 = Math.floor((pz - r) / CELL), iz1 = Math.floor((pz + r) / CELL)
  let best = Infinity
  for (let ix = ix0; ix <= ix1; ix++) {
    for (let iy = iy0; iy <= iy1; iy++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const list = grid.get(ix + ',' + iy + ',' + iz)
        if (!list) continue
        for (const t of list) {
          const bb = t * 6
          if (px + r < triBBox[bb] || px - r > triBBox[bb + 3] || py + r < triBBox[bb + 1] || py - r > triBBox[bb + 4] || pz + r < triBBox[bb + 2] || pz - r > triBBox[bb + 5]) continue
          const d = triDist(t, px, py, pz)
          if (d < best) best = d
        }
      }
    }
  }
  return best
}

const nearestMeshReport = (px, py, pz) => {
  const rows = []
  for (const [name, arr] of meshTris) {
    let best = Infinity
    for (let i = 0; i < arr.length; i += 9) {
      let d = 0
      const ax = arr[i], ay = arr[i + 1], az = arr[i + 2]
      const bx = arr[i + 3], by = arr[i + 4], bz = arr[i + 5]
      const cx = arr[i + 6], cy = arr[i + 7], cz = arr[i + 8]
      d = 0
      void ax; void ay; void az; void bx; void by; void bz; void cx; void cy; void cz
      // use global triDist via mesh-owned local array index mapping is skipped; approximate by global query per point instead
    }
    rows.push([name, best])
  }
  return rows
}

if (process.env.DEBUG_GRID) {
  console.log('GRID debug: solidTris', tris.length / 9, 'cells', grid.size)
  const probe = [1.15, 1.5, 4.4]
  const ix0 = Math.floor((probe[0] - 0.5) / CELL), ix1 = Math.floor((probe[0] + 0.5) / CELL)
  const iy0 = Math.floor((probe[1] - 0.5) / CELL), iy1 = Math.floor((probe[1] + 0.5) / CELL)
  const iz0 = Math.floor((probe[2] - 0.5) / CELL), iz1 = Math.floor((probe[2] + 0.5) / CELL)
  let cand = 0
  let best = Infinity
  for (let ix = ix0; ix <= ix1; ix++) for (let iy = iy0; iy <= iy1; iy++) for (let iz = iz0; iz <= iz1; iz++) {
    const list = grid.get(ix + ',' + iy + ',' + iz)
    if (!list) continue
    cand += list.length
    for (const t of list) {
      const bb = t * 6
      if (probe[0] + 0.5 < triBBox[bb] || probe[0] - 0.5 > triBBox[bb + 3] || probe[1] + 0.5 < triBBox[bb + 1] || probe[1] - 0.5 > triBBox[bb + 4] || probe[2] + 0.5 < triBBox[bb + 2] || probe[2] - 0.5 > triBBox[bb + 5]) continue
      const d = triDist(t, probe[0], probe[1], probe[2])
      if (d < best) best = d
    }
  }
  console.log('GRID probe candidate count', cand, 'best', best === Infinity ? 'Inf' : best.toFixed(3))
  console.log('sample key cell (1,3,8) size=', (grid.get('1,3,8') || []).length)
  for (const k of ['2,3,8', '3,3,8', '1,2,7', '2,2,8']) {
    const list = grid.get(k) || []
    const owns = []
    for (const t of list.slice(0, 12)) owns.push(`${meshNames[triOwner[t]]}:${triBBox[t * 6].toFixed(2)},${triBBox[t * 6 + 1].toFixed(2)},${triBBox[t * 6 + 2].toFixed(2)}-${triBBox[t * 6 + 3].toFixed(2)},${triBBox[t * 6 + 4].toFixed(2)},${triBBox[t * 6 + 5].toFixed(2)}`)
    console.log('cell', k, 'size', list.length, 'sample', JSON.stringify(owns))
  }
  let near = 0
  const nearKeys = []
  for (const [key, list] of grid) {
    const [ix, iy, iz] = key.split(',').map(Number)
    if (ix >= 1 && ix <= 3 && iy >= 2 && iy <= 4 && iz >= 7 && iz <= 9) {
      near += list.length
      nearKeys.push([key, list.length])
    }
  }
  console.log('near-cell total', near, 'keys', JSON.stringify(nearKeys.slice(0, 40)))
  for (const t of [0, 1, 2]) console.log('tri0', t, 'bbox', triBBox.slice(t * 6, t * 6 + 6).map((v) => v.toFixed(2)), 'owner', meshNames[triOwner[t]])
  for (const pt of [[10, 10, 10], [4.5, 1.5, 5.5], [0, 0, 0]]) {
    let best = Infinity
    for (let t = 0; t < triOwner.length; t++) {
      const d = triDist(t, pt[0], pt[1], pt[2])
      if (d < best) best = d
    }
    console.log('brute', pt.join(','), '->', best.toFixed(3))
  }
}

console.log('\nBRUTE-FORCE nearest at selected points (true min over all solids + owner):')
for (const pt of [[1.15, 1.5, 4.86], [1.15, 1.5, 4.4], [1.15, 1.5, 3.93], [1.15, 1.5, 3.4], [1.5, 1.5, 4.86], [1.4, 1.5, 4.4], [0.57, 1.5, 4.4], [0.43, 1.3, -1.75], [0.5, 1.3, 2.5], [-1.0, 1.3, 2.5]]) {
  let best = Infinity
  let bestO = -1
  for (let t = 0; t < triOwner.length; t++) {
    const d = triDist(t, pt[0], pt[1], pt[2])
    if (d < best) { best = d; bestO = triOwner[t] }
  }
  console.log('  ', pt.join(','), '-> min', best.toFixed(3), 'owner', meshNames[bestO], 'gridDist', (() => { const g = distQ(pt[0], pt[1], pt[2], 0.5); return g === Infinity ? 'Inf' : g.toFixed(3) })())
}

console.log('\nNEAREST MESH at key points (overall min dist, search radius 0.5):')
for (const pt of [[1.15, 1.5, 6.9], [1.15, 1.5, 5.5], [1.15, 1.5, 4.4], [1.15, 1.5, 3.93], [1.15, 1.5, 3.4], [1.18, 1.3, 2.5], [0.43, 1.3, -1.0], [0.43, 1.3, -1.75], [0.5, 1.3, 2.5], [-1.0, 1.3, 2.5]]) {
  const d = distQ(pt[0], pt[1], pt[2], 0.5)
  console.log('  ', pt.join(','), '-> overallMinDist =', d === Infinity ? '>0.5' : d.toFixed(3))
}

const colScan = (filter) => {
  const cols = new Set()
  for (const [name, arr] of meshTris) {
    if (filter && !filter(name)) continue
    for (let i = 0; i < arr.length; i += 9) {
      const ax = arr[i], ay = arr[i + 1], az = arr[i + 2]
      const bx = arr[i + 3], by = arr[i + 4], bz = arr[i + 5]
      const cx = arr[i + 6], cy = arr[i + 7], cz = arr[i + 8]
      const e1x = bx - ax, e1y = by - ay, e1z = bz - az
      const e2x = cx - ax, e2y = cy - ay, e2z = cz - az
      const nx = e1y * e2z - e1z * e2y
      const ny = e1z * e2x - e1x * e2z
      const nz = e1x * e2y - e1y * e2x
      const len = Math.hypot(nx, ny, nz) || 1e-9
      if (Math.abs(nz / len) > 0.5) {
        const zmin = Math.min(az, bz, cz)
        const zmax = Math.max(az, bz, cz)
        const ymin = Math.min(ay, by, cy)
        const ymax = Math.max(ay, by, cy)
        if (zmin < 4.9 && zmax > 3.8 && ymin < 2.2 && ymax > 0.7) {
          const xc = (ax + bx + cx) / 3
          if (Math.abs(xc) < hx - 0.05) cols.add(Math.round(xc * 50) / 50)
        }
      }
    }
  }
  const xs = [...cols].sort((a, b) => a - b)
  const segs = []
  let segStart = null
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]
    const prev = xs[i - 1]
    if (prev === undefined || x - prev > 0.06) {
      if (segStart !== null) segs.push([segStart, xs[i - 1]])
      segStart = x
    }
  }
  if (segStart !== null) segs.push([segStart, xs[xs.length - 1]])
  return { xs, segs }
}
console.log('\nFACADE COLUMN SCAN:')
const structCols = colScan((n) => n === 'mesh-0')
console.log('  STRUCTURE mesh-0 segments:', JSON.stringify(structCols.segs))
const maskCols = colScan((n) => n === 'mesh-46')
console.log('  MASK mesh-46 segments:', JSON.stringify(maskCols.segs))
const propCols = colScan((n) => n !== 'mesh-0' && n !== 'mesh-46')
console.log('  OTHER segments:', JSON.stringify(propCols.segs))

console.log('\nE validation z=7..3.0 step 0.02 y=1.5 radius 0.30 (BRUTE):')
const EVALS = [0.9, 0.95, 1.0, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.4, 1.5, 0.571, 1.75]
const bruteClear = (E) => {
  let minClear = Infinity
  let fail = null
  for (let z = 7; z >= 3.0 - 1e-9; z -= 0.02) {
    let best = Infinity
    for (let t = 0; t < triOwner.length; t++) {
      const d = triDist(t, E, 1.5, z)
      if (d < best) best = d
    }
    if (best < minClear) minClear = best
    if (best < 0.30 && fail === null) fail = z
  }
  return { minClear, fail }
}
for (const E of EVALS) {
  const r = bruteClear(E)
  console.log(`  E=${E} minClear=${r.minClear.toFixed(3)} failAt=${r.fail === null ? 'none' : r.fail.toFixed(2)}`)
}
let best = { E: 0, mc: -1 }
for (let E = 0.9; E <= 1.75 + 1e-9; E += 0.05) {
  const r = bruteClear(E)
  if (r.minClear > best.mc) best = { E: +E.toFixed(2), mc: +r.minClear.toFixed(3), failAt: r.fail }
}
console.log('largest-min-clearance E search (0.9..1.75):', JSON.stringify(best))

console.log('\nAnchor clear probes (line from station to anchor at y=1.3, radius 0.25):')
const anchors = {
  service: [-0.57, 2.34],
  display: [-2.05, 1.63],
  seating: [-0.45, -1.54],
  components: [-0.57, 0.05],
  billing: [-1.2, -3.1],
}
const lineClear = (x1, z1, x2, z2, radius = 0.25) => {
  const steps = 40
  let margin = Infinity
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = x1 + (x2 - x1) * t
    const z = z1 + (z2 - z1) * t
    const d = distQ(x, 1.3, z, 1.0)
    margin = Math.min(margin, d)
    if (d < radius) return { ok: false, at: [+x.toFixed(2), +z.toFixed(2)] }
  }
  return { ok: true, margin }
}
const propose = {
  'STOP1 service (1.18,2.50)': [[1.18, 2.5], [-0.57, 2.34]],
  'STOP2 display (0.18,2.50)': [[0.18, 2.5], [-2.05, 1.63]],
  'STOP3 components (0.43,-1.00)': [[0.43, -1.0], [-0.57, 0.05]],
  'STOP3 components (-1.57,2.5)': [[-1.57, 2.5], [-0.57, 0.05]],
  'STOP3 components (-1.0,2.5)': [[-1.0, 2.5], [-0.57, 0.05]],
  'STOP3 components (-0.5,2.5)': [[-0.5, 2.5], [-0.57, 0.05]],
  'STOP3 components (0,2.5)': [[0, 2.5], [-0.57, 0.05]],
  'STOP3 components (0.5,2.5)': [[0.5, 2.5], [-0.57, 0.05]],
  'STOP3 components (1.0,2.5)': [[1.0, 2.5], [-0.57, 0.05]],
  'STOP3 components (1.18,2.5)': [[1.18, 2.5], [-0.57, 0.05]],
  'STOP4 billing (0.43,-1.75)': [[0.43, -1.75], [-1.2, -3.1]],
}
for (const [k, [s, a]] of Object.entries(propose)) {
  const lc = lineClear(s[0], s[1], a[0], a[1])
  const d = Math.hypot(s[0] - a[0], s[1] - a[1])
  const solid = distQ(s[0], 1.3, s[1], 0.5) < 0.3
  console.log(`  ${k}: dist=${d.toFixed(2)} clear=${lc.ok}${lc.ok ? '' : ' blocked@' + lc.at.join(',')} stationSolid=${solid}`)
}

const CELL2 = 0.05
const GX = Math.round(8.6 / CELL2)
const GZ = Math.round(9.8 / CELL2)
const gx0 = -4.3
const gz0 = -4.9
const gSolid = new Uint8Array(GX * GZ)
for (let ix = 0; ix < GX; ix++) {
  for (let iz = 0; iz < GZ; iz++) {
    const x = gx0 + (ix + 0.5) * CELL2
    const z = gz0 + (iz + 0.5) * CELL2
    if (distQ(x, 1.3, z, 0.1) < 0.1) gSolid[ix * GZ + iz] = 1
  }
}
const gDist = new Int32Array(GX * GZ).fill(9999)
const queue = []
for (let i = 0; i < GX * GZ; i++) {
  if (gSolid[i]) { gDist[i] = 0; queue.push(i) }
}
for (let qi = 0; qi < queue.length; qi++) {
  const i = queue[qi]
  const ix = (i / GZ) | 0
  const iz = i % GZ
  const d = gDist[i] + 1
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const nx = ix + dx
      const nz = iz + dz
      if (nx < 0 || nx >= GX || nz < 0 || nz >= GZ) continue
      const ni = nx * GZ + nz
      if (d < gDist[ni]) { gDist[ni] = d; queue.push(ni) }
    }
  }
}
const clearAt = (x, z, y = 1.3, r = 0.3) => {
  const ix = Math.round((x - gx0 - CELL2 / 2) / CELL2)
  const iz = Math.round((z - gz0 - CELL2 / 2) / CELL2)
  if (ix < 0 || ix >= GX || iz < 0 || iz >= GZ) return false
  return gDist[ix * GZ + iz] * CELL2 >= r
}
const lineClear2 = (x1, z1, x2, z2, r = 0.25, endInset = 0.2) => {
  const steps = 80
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    if (t > 1 - endInset) break
    const x = x1 + (x2 - x1) * t
    const z = z1 + (z2 - z1) * t
    if (!clearAt(x, z, 1.3, r)) return { ok: false, at: [x, z] }
  }
  return { ok: true }
}
console.log('\nOCCUPANCY at y=1.3 (distance field):')
for (let iz = 0; iz < GZ; iz += 5) {
  const z = gz0 + (iz + 0.5) * CELL2
  let row = ''
  for (let ix = 0; ix < GX; ix += 5) {
    const x = gx0 + (ix + 0.5) * CELL2
    const d = gDist[ix * GZ + iz] * CELL2
    row += d < 0.35 ? '#' : d < 0.65 ? '+' : '.'
  }
  console.log('  z=' + z.toFixed(2) + ' ' + row)
}

console.log('\nSTATION SEARCH:')
const searchStation = (anchor, regions, wantDist, yawMaxDeg = 85, prefer = null) => {
  let best = null
  for (const [x0, x1, z0, z1] of regions) {
    for (let x = x0; x <= x1 + 1e-9; x += 0.05) {
      for (let z = z0; z <= z1 + 1e-9; z += 0.05) {
        const d = Math.hypot(x - anchor[0], z - anchor[1])
        if (d < 1.3 || d > 3.5) continue
        if (!clearAt(x, z, 1.3, 0.3)) continue
        const lc = lineClear2(x, z, anchor[0], anchor[1], 0.25)
        if (!lc.ok) continue
        const yaw = Math.acos(clamp01((0 - (anchor[1] - z)) / Math.max(1e-6, d))) / Math.PI * 180
        if (!yawMaxDeg || yaw <= yawMaxDeg) {
          let score = Math.abs(d - wantDist) * 10 + (prefer ? Math.hypot(x - prefer[0], z - prefer[1]) * 0.2 : 0)
          if (!best || score < best.score) best = { x: +x.toFixed(2), z: +z.toFixed(2), d: +d.toFixed(2), yaw: +yaw.toFixed(1), wantDist, score: +score.toFixed(2) }
        }
      }
    }
  }
  return best
}
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const exactSegmentMinClear = (x1, z1, x2, z2, endInset = 0.25) => {
  const steps = 60
  let min = Infinity
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    if (t > 1 - endInset) break
    const x = x1 + (x2 - x1) * t
    const z = z1 + (z2 - z1) * t
    const d = distQ(x, 1.3, z, 1.0)
    if (d < min) min = d
  }
  return min
}
const searchStationExact = (anchor, regions, wantDist, yawMaxDeg = 85, prefer = null) => {
  let best = null
  for (const [x0, x1, z0, z1] of regions) {
    for (let x = x0; x <= x1 + 1e-9; x += 0.1) {
      for (let z = z0; z <= z1 + 1e-9; z += 0.1) {
        const d = Math.hypot(x - anchor[0], z - anchor[1])
        if (d < 1.3 || d > 3.5) continue
        if (distQ(x, 1.3, z, 1.0) < 0.35) continue
        const segMin = exactSegmentMinClear(x, z, anchor[0], anchor[1])
        if (segMin < 0.3) continue
        const yaw = Math.acos(clamp01((0 - (anchor[1] - z)) / Math.max(1e-6, d))) / Math.PI * 180
        if (yaw > yawMaxDeg) continue
        const score = Math.abs(d - wantDist) * 10 + (prefer ? Math.hypot(x - prefer[0], z - prefer[1]) * 0.15 : 0) - segMin * 0.3
        if (!best || score < best.score) best = { x: +x.toFixed(2), z: +z.toFixed(2), d: +d.toFixed(2), yaw: +yaw.toFixed(1), segMin: +segMin.toFixed(3), score: +score.toFixed(2) }
      }
    }
  }
  return best
}
console.log('  PROXY clear points for anchors:')
const clearProxy = (ax, az, y = 1.2, minClear = 0.45, maxR = 1.2) => {
  let best = null
  for (let r = 0; r <= maxR + 1e-9; r += 0.1) {
    for (let a = 0; a < 360; a += 15) {
      const rad = a * Math.PI / 180
      const x = ax + r * Math.cos(rad)
      const z = az + r * Math.sin(rad)
      if (distQ(x, y, z, 1.0) >= minClear) return { x: +x.toFixed(2), z: +z.toFixed(2), r: +r.toFixed(2), clear: +distQ(x, y, z, 1.0).toFixed(3) }
    }
  }
  return null
}
for (const [name, a] of Object.entries(anchors)) {
  console.log('   ', name, a.join(','), '->', JSON.stringify(clearProxy(a[0], a[1])))
}
const proxyAnchors = {}
for (const [name, a] of Object.entries(anchors)) {
  proxyAnchors[name] = clearProxy(a[0], a[1])
}
console.log('  EXACT STOP1 service proxy(-0.57,2.34) want 1.76 prefer(1.18,2.5):', JSON.stringify(searchStationExact([proxyAnchors.service.x, proxyAnchors.service.z], [[-1.57, 1.18, 2.0, 3.4]], 1.76, 85, [1.18, 2.5])))
console.log('  EXACT STOP2 display proxy(-2.05,1.63) want 2.39 prefer(0.18,2.5):', JSON.stringify(searchStationExact([proxyAnchors.display.x, proxyAnchors.display.z], [[-1.57, 1.18, 2.0, 3.4]], 2.39, 85, [0.18, 2.5])))
console.log('  EXACT STOP3 components proxy(-0.57,0.05) lane z=2.5 prefer(0.78,2.4):', JSON.stringify(searchStationExact([proxyAnchors.components.x, proxyAnchors.components.z], [[-1.57, 1.18, 2.4, 2.6]], 2.5, 85, [0.78, 2.4])))
console.log('  EXACT STOP4 billing proxy(-1.20,-3.10) want 2.12 prefer(0.43,-1.75):', JSON.stringify(searchStationExact([proxyAnchors.billing.x, proxyAnchors.billing.z], [[0.0, 1.2, -2.6, -0.8]], 2.12, 85, [0.43, -1.75])))
