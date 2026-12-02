import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { getPortraitPose, buildPortraitContext, projectWithLens } from '../src/lib/walkthrough/portrait-pose.js'
globalThis.self = globalThis
if (!globalThis.URL.createObjectURL) { globalThis.URL.createObjectURL = () => 'blob:shim'; globalThis.URL.revokeObjectURL = () => {} }
if (!globalThis.document) { class FakeImage { set src(v) { setTimeout(() => { if (this.onload) this.onload() }, 0) } } globalThis.document = { createElementNS: () => new FakeImage(), createElement: () => new FakeImage() } }
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const bytes = readFileSync(join(root, 'public', 'assets', 'shop-small.glb'))
const gltf = await new Promise((resolve, reject) => { const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); l.parse(bytes.buffer, '', resolve, reject) })
const scene = gltf.scene
const meshes = []
scene.traverse((o) => { if (o.isMesh) meshes.push(o) })
let maxTris = 0, structure = null
for (const m of meshes) { const g = m.geometry; const t = (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3; if (t > maxTris) { maxTris = t; structure = m } }
const box = new THREE.Box3().setFromObject(scene)
const center = new THREE.Vector3(); box.getCenter(center)
const floorY = box.min.y + 0.13
scene.position.set(-center.x, -floorY, -center.z); scene.updateMatrixWorld(true)
const wbox = new THREE.Box3().setFromObject(scene)
const wsize = new THREE.Vector3(); wbox.getSize(wsize)
const ctx = buildPortraitContext({ H: wsize.y, hx: wsize.x/2, hz: wsize.z/2, E: 1.15, aspect: 390/844 })
for (let p = 0.26; p <= 0.44 + 1e-9; p += 0.01) {
  const pose = getPortraitPose(p, ctx)
  const mFull = projectWithLens(pose.pos, pose.quat, pose.fov, pose.lensShift, ctx.aspect, ctx.cornersFull)
  const mPlan = projectWithLens(pose.pos, pose.quat, pose.fov, pose.lensShift, ctx.aspect, ctx.cornersPlan)
  console.log(p.toFixed(2), 'full', mFull.widthPct.toFixed(1), mFull.leftPct.toFixed(1), mFull.rightPct.toFixed(1), 'plan', mPlan.widthPct.toFixed(1), 'fov', pose.fov, 'lens', pose.lensShift.toFixed(3), 'pos', pose.pos.map(v=>v.toFixed(2)).join(','))
}
