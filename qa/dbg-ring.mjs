import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
globalThis.self = globalThis
if (!globalThis.URL.createObjectURL) { globalThis.URL.createObjectURL = () => 'blob:shim'; globalThis.URL.revokeObjectURL = () => {} }
if (!globalThis.document) { class FakeImage { set src(v) { setTimeout(() => { if (this.onload) this.onload() }, 0) } } globalThis.document = { createElementNS: () => new FakeImage(), createElement: () => new FakeImage() } }
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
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
let count = 0
for (const m of meshes) { const mat = m.material; if (!mat || mat.transparent || mat.alphaTest > 0) continue; const g = m.geometry; const pos = g.attributes.position; const idx = g.index; const mm = m.matrixWorld; const va = new THREE.Vector3(); if (!idx) count += pos.count / 3; else count += idx.count / 3 }
console.log('solid tri count', count)
// direct brute min distance to any solid tri at centerpoint
const tris = []
for (const m of meshes) { const mat = m.material; if (!mat || mat.transparent || mat.alphaTest > 0) continue; const g = m.geometry; const pos = g.attributes.position; const idx = g.index; const mm = m.matrixWorld; const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(); const push = (a,b,c) => { tris.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z) }; if (!idx) { for (let i=0;i<pos.count;i+=3){ va.fromBufferAttribute(pos,i).applyMatrix4(mm); vb.fromBufferAttribute(pos,i+1).applyMatrix4(mm); vc.fromBufferAttribute(pos,i+2).applyMatrix4(mm); push(va,vb,vc) } } else { for (let i=0;i<idx.count;i+=3){ va.fromBufferAttribute(pos,idx.getX(i)).applyMatrix4(mm); vb.fromBufferAttribute(pos,idx.getX(i+1)).applyMatrix4(mm); vc.fromBufferAttribute(pos,idx.getX(i+2)).applyMatrix4(mm); push(va,vb,vc) } } }
const dist2 = (t, px, pz) => { const ax=tris[t*9],az=tris[t*9+2],bx=tris[t*9+3],bz=tris[t*9+5],cx=tris[t*9+6],cz=tris[t*9+8]; const abx=bx-ax,abz=bz-az,acx=cx-ax,acz=cz-az,apx=px-ax,apz=pz-az; const d00=abx*abx+abz*abz,d01=abx*acx+abz*acz,d11=acx*acx+acz*acz,d20=apx*abx+apz*abz,d21=apx*acx+apz*acz; const denom=d00*d11-d01*d01; let v=denom>1e-12?(d11*d20-d01*d21)/denom:0, w=denom>1e-12?(d00*d21-d01*d20)/denom:0; if(v<0)v=0; if(w<0)w=0; if(v+w>1){const s=v+w;v/=s;w/=s} const sx=ax+v*abx+w*acx,sz=az+v*abz+w*acz; return Math.hypot(px-sx,pz-sz) }
for (const pt of [[0,1.5,0],[-4,1.5,0],[4,1.5,0],[0,1.5,4.8],[1.15,1.5,4.4],[0.5,1.5,2.5],[-2.1,1.5,2.5],[-2.1,1.5,-1.45],[0.43,1.5,-1.45],[0.43,1.5,2.5]]) { let best=Infinity; for(let t=0;t<tris.length/9;t++){ const d=dist2(t,pt[0],pt[2]); if(d<best)best=d } console.log(pt.join(','),'->',best.toFixed(3)) }
