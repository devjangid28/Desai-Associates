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
const tris = []
const triBBox = []
const CELL = 0.4
const grid = new Map()
const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3()
for (const m of meshes) { const mat = m.material; if (!mat || mat.transparent || mat.alphaTest > 0) continue; const g = m.geometry; const pos = g.attributes.position; const idx = g.index; const mm = m.matrixWorld; const push = (a,b,c) => { const e1=b.clone().sub(a), e2=c.clone().sub(a); if (e1.cross(e2).length()<1e-9) return; const start=tris.length; tris.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z); let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity; for (const p of [a,b,c]) { if(p.x<minX)minX=p.x; if(p.y<minY)minY=p.y; if(p.z<minZ)minZ=p.z; if(p.x>maxX)maxX=p.x; if(p.y>maxY)maxY=p.y; if(p.z>maxZ)maxZ=p.z } triBBox.push(minX,minY,minZ,maxX,maxY,maxZ); const ix0=Math.floor(minX/CELL),ix1=Math.floor(maxX/CELL),iy0=Math.floor(minY/CELL),iy1=Math.floor(maxY/CELL),iz0=Math.floor(minZ/CELL),iz1=Math.floor(maxZ/CELL); for(let ix=ix0;ix<=ix1;ix++)for(let iy=iy0;iy<=iy1;iy++)for(let iz=iz0;iz<=iz1;iz++){ const k=ix+','+iy+','+iz; let list=grid.get(k); if(!list){list=[];grid.set(k,list)} list.push(start/9) } }; if (!idx) { for (let i=0;i<pos.count;i+=3){ va.fromBufferAttribute(pos,i).applyMatrix4(mm); vb.fromBufferAttribute(pos,i+1).applyMatrix4(mm); vc.fromBufferAttribute(pos,i+2).applyMatrix4(mm); push(va,vb,vc) } } else { for (let i=0;i<idx.count;i+=3){ va.fromBufferAttribute(pos,idx.getX(i)).applyMatrix4(mm); vb.fromBufferAttribute(pos,idx.getX(i+1)).applyMatrix4(mm); vc.fromBufferAttribute(pos,idx.getX(i+2)).applyMatrix4(mm); push(va,vb,vc) } } }
const triDist2D = (t, px, pz) => { const ax=tris[t*9],az=tris[t*9+2],bx=tris[t*9+3],bz=tris[t*9+5],cx=tris[t*9+6],cz=tris[t*9+8]; const abx=bx-ax,abz=bz-az,acx=cx-ax,acz=cz-az,apx=px-ax,apz=pz-az; const d00=abx*abx+abz*abz,d01=abx*acx+abz*acz,d11=acx*acx+acz*acz,d20=apx*abx+apz*abz,d21=apx*acx+apz*acz; const denom=d00*d11-d01*d01; let v=denom>1e-12?(d11*d20-d01*d21)/denom:0, w=denom>1e-12?(d00*d21-d01*d20)/denom:0; if(v<0)v=0; if(w<0)w=0; if(v+w>1){const s=v+w;v/=s;w/=s} const sx=ax+v*abx+w*acx,sz=az+v*abz+w*acz; return Math.hypot(px-sx,pz-sz) }
const minClear = (px, py, pz, r) => { const ix0=Math.floor((px-r)/CELL),ix1=Math.floor((px+r)/CELL),iy0=Math.floor((py-r)/CELL),iy1=Math.floor((py+r)/CELL),iz0=Math.floor((pz-r)/CELL),iz1=Math.floor((pz+r)/CELL); let best=Infinity; for(let ix=ix0;ix<=ix1;ix++)for(let iy=iy0;iy<=iy1;iy++)for(let iz=iz0;iz<=iz1;iz++){ const list=grid.get(ix+','+iy+','+iz); if(!list) continue; for(const t of list){ const bb=t*6; if(px+r<triBBox[bb]||px-r>triBBox[bb+3]||py+r<triBBox[bb+1]||py-r>triBBox[bb+4]||pz+r<triBBox[bb+2]||pz-r>triBBox[bb+5]) continue; const d=triDist2D(t,px,pz); if(d<best)best=d } } return best }
const y=1.5
const clearAt = (x,z,r) => minClear(x,y,z,r) >= r
const scanLeg = (x1,z1,x2,z2,r) => { const steps=Math.max(24,Math.ceil(Math.hypot(x2-x1,z2-z1)/0.08)); let min=Infinity; for(let i=0;i<=steps;i++){ const t=i/steps, x=x1+(x2-x1)*t, z=z1+(z2-z1)*t; const d=minClear(x,y,z,r); if(d<min)min=d; if(d<r) return {ok:false,min} } return {ok:true,min} }
const E=1.15
let best=null
for (const zs of [2.5,2.6,2.7]) for (const xw of [-2.2,-2.1,-2.0,-1.9]) for (const zn of [-1.6,-1.5,-1.4,-1.3]) for (const xe of [1.9,2.0,2.1,2.2,2.3,2.4,2.5]) for (const ze of [-1.2,-1.0,-0.8,-0.6]) {
  const a=scanLeg(E,3.5,E,zs,0.35); if(!a.ok) continue
  const b=scanLeg(E,zs,xw,zs,0.35); if(!b.ok) continue
  const c=scanLeg(xw,zs,xw,zn,0.35); if(!c.ok) continue
  const d=scanLeg(xw,zn,xe,zn,0.35); if(!d.ok) continue
  const e=scanLeg(xe,zn,xe,ze,0.35); if(!e.ok) continue
  const length=(3.5-zs)+(E-xw)+(zs-zn)+(xe-xw)+(zn-ze)
  const min=Math.min(a.min,b.min,c.min,d.min,e.min)
  if(!best||length>best.length) best={length,min,zs,xw,zn,xe,ze, legs:{a:Number(a.min.toFixed(3)),b:Number(b.min.toFixed(3)),c:Number(c.min.toFixed(3)),d:Number(d.min.toFixed(3)),e:Number(e.min.toFixed(3))}}
}
console.log('LONGEST ARC:', JSON.stringify(best))
