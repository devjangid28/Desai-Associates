import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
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
const tris = []
const triBBox = []
const CELL = 0.4
const grid = new Map()
const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3()
for (const m of meshes) { const mat = m.material; if (!mat || mat.transparent || mat.alphaTest > 0) continue; const g = m.geometry; const pos = g.attributes.position; const idx = g.index; const mm = m.matrixWorld; const push = (a,b,c) => { const e1=b.clone().sub(a), e2=c.clone().sub(a); if (e1.cross(e2).length()<1e-9) return; const start=tris.length; tris.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z); let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity; for (const p of [a,b,c]) { if(p.x<minX)minX=p.x; if(p.y<minY)minY=p.y; if(p.z<minZ)minZ=p.z; if(p.x>maxX)maxX=p.x; if(p.y>maxY)maxY=p.y; if(p.z>maxZ)maxZ=p.z } triBBox.push(minX,minY,minZ,maxX,maxY,maxZ); for(let ix=Math.floor(minX/CELL);ix<=Math.floor(maxX/CELL);ix++)for(let iy=Math.floor(minY/CELL);iy<=Math.floor(maxY/CELL);iy++)for(let iz=Math.floor(minZ/CELL);iz<=Math.floor(maxZ/CELL);iz++){ const k=ix+','+iy+','+iz; let list=grid.get(k); if(!list){list=[];grid.set(k,list)} list.push(start/9) } }; if (!idx) { for (let i=0;i<pos.count;i+=3){ va.fromBufferAttribute(pos,i).applyMatrix4(mm); vb.fromBufferAttribute(pos,i+1).applyMatrix4(mm); vc.fromBufferAttribute(pos,i+2).applyMatrix4(mm); push(va,vb,vc) } } else { for (let i=0;i<idx.count;i+=3){ va.fromBufferAttribute(pos,idx.getX(i)).applyMatrix4(mm); vb.fromBufferAttribute(pos,idx.getX(i+1)).applyMatrix4(mm); vc.fromBufferAttribute(pos,idx.getX(i+2)).applyMatrix4(mm); push(va,vb,vc) } } }
const triDist2D = (t, px, pz) => { const o=t*9; const ax=tris[o],az=tris[o+2],bx=tris[o+3],bz=tris[o+5],cx=tris[o+6],cz=tris[o+8]; const abx=bx-ax,abz=bz-az,acx=cx-ax,acz=cz-az,apx=px-ax,apz=pz-az; const d00=abx*abx+abz*abz,d01=abx*acx+abz*acz,d11=acx*acx+acz*acz,d20=apx*abx+apz*abz,d21=apx*acx+apz*acz; const denom=d00*d11-d01*d01; let v=denom>1e-12?(d11*d20-d01*d21)/denom:0, w=denom>1e-12?(d00*d21-d01*d20)/denom:0; if(v<0)v=0; if(w<0)w=0; if(v+w>1){const s=v+w;v/=s;w/=s} const sx=ax+v*abx+w*acx,sz=az+v*abz+w*acz; return Math.hypot(px-sx,pz-sz) }
const minClear = (px, py, pz, r) => { const ix0=Math.floor((px-r)/CELL),ix1=Math.floor((px+r)/CELL),iy0=Math.floor((py-r)/CELL),iy1=Math.floor((py+r)/CELL),iz0=Math.floor((pz-r)/CELL),iz1=Math.floor((pz+r)/CELL); let best=Infinity; for(let ix=ix0;ix<=ix1;ix++)for(let iy=iy0;iy<=iy1;iy++)for(let iz=iz0;iz<=iz1;iz++){ const list=grid.get(ix+','+iy+','+iz); if(!list) continue; for(const t of list){ const bb=t*6; if(px+r<triBBox[bb]||px-r>triBBox[bb+3]||py+r<triBBox[bb+1]||py-r>triBBox[bb+4]||pz+r<triBBox[bb+2]||pz-r>triBBox[bb+5]) continue; const d=triDist2D(t,px,pz); if(d<best)best=d } } return best }
const y = 1.45
const raw = [[1.15,3.05],[1.15,2.5],[-1.57,2.5],[-2.2,2.5],[-2.2,-1.4],[0.8,-1.4],[0.8,2.6],[1.15,2.6]]
const R = 0.8
const poly = [raw[0]]
for (let i=1;i<raw.length-1;i++){
  const [ax,az]=raw[i-1], [bx,bz]=raw[i], [cx,cz]=raw[i+1]
  const d1 = Math.hypot(bx-ax,bz-az), d2 = Math.hypot(cx-bx,cz-bz)
  const u1x=(ax-bx)/d1,u1z=(az-bz)/d1, u2x=(cx-bx)/d2,u2z=(cz-bz)/d2
  const r1 = Math.min(R, d1/2), r2 = Math.min(R, d2/2)
  poly.push([bx+u1x*r1, bz+u1z*r1])
  poly.push([bx+u2x*r2, bz+u2z*r2])
}
poly.push(raw[raw.length-1])
// cumulative
let cum = [0]
for (let i=1;i<poly.length;i++) cum.push(cum[i-1]+Math.hypot(poly[i][0]-poly[i-1][0],poly[i][1]-poly[i-1][1]))
const total = cum[cum.length-1]
console.log('POLY', JSON.stringify(poly.map(p=>p.map(v=>+v.toFixed(2)))))
console.log('segments', poly.length, 'total lap length', total.toFixed(2))
// dense sample min clearance along smooth catmull-rom-style (use poly as control? just sample raw polyline dense + also mid-corner inset)
let minC = Infinity
const steps = 600
for (let i=0;i<=steps;i++){
  const t = i/steps * total
  let lo=0, hi=poly.length-1
  while (hi-lo>1){ const mid=(lo+hi)>>1; if (cum[mid]<=t) lo=mid; else hi=mid }
  const f=(t-cum[lo])/Math.max(1e-9,cum[hi]-cum[lo])
  const x=poly[lo][0]+(poly[hi][0]-poly[lo][0])*f
  const z=poly[lo][1]+(poly[hi][1]-poly[lo][1])*f
  const d=minClear(x,y,z,0.5)
  if (d<minC) minC=d
}
console.log('min clearance lap (r=0.35 need):', minC === Infinity ? '>0.5' : minC.toFixed(3))
// exit length
const exitLen = Math.hypot(6.5-2.6, 0)
console.log('exit length', exitLen.toFixed(2), 'speed/100vh =', (exitLen/0.8).toFixed(2), 'm per 100vh (80vh)')
console.log('lap speed/100vh =', (total/2.2).toFixed(2), 'm per 100vh (220vh)')
