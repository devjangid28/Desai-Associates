import { readFileSync } from 'node:fs'
const b = readFileSync('public/assets/shop-small.glb')
const len = b.readUInt32LE(12)
const gltf = JSON.parse(b.toString('utf8', 20, 20 + len))
const { bufferViews, accessors, meshes, nodes, scene, scenes } = gltf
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
function worldAABB(node, parent) {
  const m = nodeWorldMatrix(node)
  const wm = parent ? null : m
  if (node.mesh === undefined) return { empty: true }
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
  return { lo, hi }
}
const root = (scenes[scene] || scenes[0])
for (const ni of root.nodes) {
  const node = nodes[ni]
  const { lo, hi, empty } = worldAABB(node, null)
  if (empty) continue
  const w = hi[0]-lo[0], d = hi[2]-lo[2], h = hi[1]-lo[1]
  console.log('n'+ni, (node.name||'mesh-'+ni).padEnd(10), 'cx,cy,cz', ((lo[0]+hi[0])/2).toFixed(2), ((lo[1]+hi[1])/2).toFixed(2), ((lo[2]+hi[2])/2).toFixed(2), 'size', w.toFixed(2), d.toFixed(2), h.toFixed(2))
}
