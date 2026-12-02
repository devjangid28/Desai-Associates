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

const box = new THREE.Box3().setFromObject(scene)
const center = new THREE.Vector3()
box.getCenter(center)
const floorY = box.min.y + 0.13
scene.position.set(-center.x, -floorY, -center.z)
scene.updateMatrixWorld(true)

const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3()
const tris = []
const triBBox = []
const CELL = 0.4
const grid = new Map()
for (const m of meshes) {
  const mat = m.material
  if (!mat) continue
  if (mat.transparent) continue
  if (mat.alphaTest > 0) continue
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
console.log('solidTris', tris.length / 9, 'cells', grid.size)

const triDist2D = (t, px, pz) => {
  const ax = tris[t * 9], az = tris[t * 9 + 2]
  const bx = tris[t * 9 + 3], bz = tris[t * 9 + 5]
  const cx = tris[t * 9 + 6], cz = tris[t * 9 + 8]
  const abx = bx - ax, abz = bz - az
  const acx = cx - ax, acz = cz - az
  const apx = px - ax, apz = pz - az
  const d00 = abx * abx + abz * abz
  const d01 = abx * acx + abz * acz
  const d11 = acx * acx + acz * acz
  const d20 = apx * abx + apz * abz
  const d21 = apx * acx + apz * acz
  let denom = d00 * d11 - d01 * d01
  let v = denom > 1e-12 ? (d11 * d20 - d01 * d21) / denom : 0
  let w = denom > 1e-12 ? (d00 * d21 - d01 * d20) / denom : 0
  if (v < 0) v = 0
  if (w < 0) w = 0
  if (v + w > 1) {
    const s = v + w
    v /= s; w /= s
  }
  const sx = ax + v * abx + w * acx
  const sz = az + v * abz + w * acz
  const dx = px - sx, dz = pz - sz
  return Math.sqrt(dx * dx + dz * dz)
}

const minClear = (px, py, pz, r) => {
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
          const d = triDist2D(t, px, pz)
          if (d < best) best = d
        }
      }
    }
  }
  return best
}

const edgeClear = (x1, z1, x2, z2, y, r) => {
  const steps = Math.max(20, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.08))
  let min = Infinity
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = x1 + (x2 - x1) * t
    const z = z1 + (z2 - z1) * t
    const d = minClear(x, y, z, r)
    if (d < min) min = d
  }
  return min
}

const yProbe = 1.5
const best = { area: -1 }
const southCandidates = [2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.0, 3.1, 3.2]
const northCandidates = [-0.9, -1.0, -1.1, -1.2, -1.3, -1.4, -1.5, -1.6, -1.7, -1.8]
const westCandidates = [-1.2, -1.4, -1.6, -1.8, -2.0, -2.2, -2.4, -2.6]
const eastCandidates = [0.15, 0.25, 0.35, 0.43, 0.5, 0.6, 0.7, 0.8]

for (const zs of southCandidates) {
  for (const zn of northCandidates) {
    for (const xw of westCandidates) {
      for (const xe of eastCandidates) {
        const legs = [
          ['W', xw, zs, xw, zn],
          ['N', xw, zn, xe, zn],
          ['E', xe, zn, xe, zs],
          ['S', xe, zs, xw, zs],
        ]
        let ok = true
        let minLeg = Infinity
        for (const [n, x1, z1, x2, z2] of legs) {
          const c = edgeClear(x1, z1, x2, z2, yProbe, 0.45)
          if (c < 0.45) { ok = false; break }
          minLeg = Math.min(minLeg, c)
        }
        if (!ok) continue
        const area = (xe - xw) * (zs - zn)
        if (area > best.area) {
          Object.assign(best, { area, xw, xe, zn, zs, minLeg, length: (xe - xw) * 2 + (zs - zn) * 2 })
        }
      }
    }
  }
}
if (best.area > 0) {
  console.log('FOUND RING (clearance >=0.45 @y=1.5):', JSON.stringify(best))
} else {
  console.log('no ring at 0.45, trying relaxed 0.35...')
  for (const zs of southCandidates) {
    for (const zn of northCandidates) {
      for (const xw of westCandidates) {
        for (const xe of eastCandidates) {
          const legs = [
            [xw, zs, xw, zn],
            [xw, zn, xe, zn],
            [xe, zn, xe, zs],
            [xe, zs, xw, zs],
          ]
          let ok = true
          let minLeg = Infinity
          for (const [x1, z1, x2, z2] of legs) {
            const c = edgeClear(x1, z1, x2, z2, yProbe, 0.35)
            if (c < 0.35) { ok = false; break }
            minLeg = Math.min(minLeg, c)
          }
          if (!ok) continue
          const area = (xe - xw) * (zs - zn)
          if (area > best.area) {
            Object.assign(best, { area, xw, xe, zn, zs, minLeg, length: (xe - xw) * 2 + (zs - zn) * 2, relaxed: true })
          }
        }
      }
    }
  }
  console.log('RELAXED RING:', JSON.stringify(best))
}

console.log('\nLeg clearances for candidate ring (relaxed 0.35):')
for (const [label, x1, z1, x2, z2] of [
  ['south W->E z=2.5', -2.1, 2.5, 0.43, 2.5],
  ['south W->E z=2.6', -2.1, 2.6, 0.43, 2.6],
  ['south W->E z=2.7', -2.1, 2.7, 0.43, 2.7],
  ['west S->N x=-2.1', -2.1, 2.7, -2.1, -1.45],
  ['west S->N x=-1.8', -1.8, 2.7, -1.8, -1.45],
  ['north W->E z=-1.45', -2.1, -1.45, 0.43, -1.45],
  ['east S->N x=0.43', 0.43, -1.45, 0.43, 2.5],
  ['east S->N x=0.35', 0.35, -1.45, 0.35, 2.5],
  ['approach E->south', 1.15, 3.5, 1.15, 2.7],
  ['return east->E', 0.43, 2.7, 1.15, 2.7],
]) {
  console.log(' ', label, 'clear=', edgeClear(x1, z1, x2, z2, yProbe, 0.45).toFixed(3), 'r0.35=', edgeClear(x1, z1, x2, z2, yProbe, 0.35).toFixed(3))
}
