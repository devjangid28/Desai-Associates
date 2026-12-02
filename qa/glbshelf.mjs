import { readFileSync } from 'node:fs'
const b = readFileSync('public/assets/shop-small.glb')
const len = b.readUInt32LE(12)
const gltf = JSON.parse(b.toString('utf8', 20, 20 + len))
const binStart = 20 + len + 8
const bin = b.subarray(binStart)
const { buffers, bufferViews, accessors, meshes, nodes, materials, scene, scenes } = gltf
function accData(a) {
  const bv = bufferViews[a.bufferView]
  const base = bv.byteOffset ?? 0
  const stride = a.byteStride ?? bv.byteStride ?? 0
  const cnt = a.count
  const compSize = { 5120:1, 5121:1, 5122:2, 5123:2, 5125:4, 5126:4 }[a.componentType]
  const cols = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4 }[a.type]
  const intC = { 5120: (v)=>v<<24>>24, 5121:(v)=>v, 5122:(v)=>v<<16>>16, 5123:(v)=>v, 5125:(v)=>v>>>0 }
  const isInt = a.componentType !== 5126
  const out = []
  for (let i = 0; i < cnt; i++) {
    const row = []
    for (let c = 0; c < cols; c++) {
      const off = base + i * (stride || compSize * cols) + c * compSize
      const v = isInt ? intC[a.componentType](bin.readInt8(off)) : bin.readFloatLE(off)
      row.push(v)
    }
    out.push(row)
  }
  return out
}
function nodeWorldMatrix(n) {
  const m = n.matrix ? [...n.matrix] : [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]
  if (!n.matrix) {
    const t = n.translation || [0,0,0], r = n.rotation || [0,0,0,1], s = n.scale || [1,1,1]
    const [x,y,z,w] = r
    m[0]=1-2*(y*y+z*z); m[1]=2*(x*y+z*w); m[2]=2*(x*z-y*w)
    m[4]=2*(x*y-z*w); m[5]=1-2*(x*x+z*z); m[6]=2*(y*z+x*w)
    m[8]=2*(x*z+y*w); m[9]=2*(y*z-x*w); m[10]=1-2*(x*x+y*y)
    m[12]=t[0]; m[13]=t[1]; m[14]=t[2]
    m[0]*=s[0]; m[1]*=s[0]; m[2]*=s[0]
    m[4]*=s[1]; m[5]*=s[1]; m[6]*=s[1]
    m[8]*=s[2]; m[9]*=s[2]; m[10]*=s[2]
  }
  return m
}
function mulMat(a, b) {
  const o = new Array(16)
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    let v = 0
    for (let k = 0; k < 4; k++) v += a[r*4+k] * b[k*4+c]
    o[r*4+c] = v
  }
  return o
}
function worldAABB(node, parent) {
  const m = nodeWorldMatrix(node)
  const wm = parent ? mulMat(parent, m) : m
  if (node.mesh === undefined) return { wm, empty: true }
  const prim = meshes[node.mesh].primitives[0]
  const posAcc = accessors[prim.attributes.POSITION]
  const min = posAcc.min, max = posAcc.max
  let lo = [Infinity,Infinity,Infinity], hi = [-Infinity,-Infinity,-Infinity]
  for (const p of [min, max]) for (const q of [min, max]) for (const r of [min, max]) {
    const v = [p[0], q[1], r[2]]
    const x = wm[0]*v[0]+wm[4]*v[1]+wm[8]*v[2]+wm[12]
    const y = wm[1]*v[0]+wm[5]*v[1]+wm[9]*v[2]+wm[13]
    const z = wm[2]*v[0]+wm[6]*v[1]+wm[10]*v[2]+wm[14]
    if (x<lo[0])lo[0]=x; if (y<lo[1])lo[1]=y; if (z<lo[2])lo[2]=z
    if (x>hi[0])hi[0]=x; if (y>hi[1])hi[1]=y; if (z>hi[2])hi[2]=z
  }
  return { wm, lo, hi }
}
const root = (scenes[scene] || scenes[0])
for (const ni of root.nodes) {
  const node = nodes[ni]
  const { lo, hi, empty } = worldAABB(node, null)
  if (empty) continue
  const w = hi[0]-lo[0], d = hi[2]-lo[2], h = hi[1]-lo[1]
  if (h > 0.05 && h < 1.6 && w < 1.6 && d < 0.7 && lo[1] > 0.6 && lo[1] < 2.2) {
    console.log('candidate', ni, node.name || 'mesh-'+ni, 'lo', lo.map(v=>+v.toFixed(2)), 'hi', hi.map(v=>+v.toFixed(2)), 'size', [w,d,h].map(v=>+v.toFixed(2)))
  }
}
