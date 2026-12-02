import { readFileSync } from 'node:fs'
const b = readFileSync('public/assets/shop-small.glb')
const len = b.readUInt32LE(12)
const gltf = JSON.parse(b.toString('utf8', 20, 20 + len))
const { accessors, meshes, nodes, materials, scene, scenes } = gltf
console.log('acc163', JSON.stringify(accessors[163]))
function mm(m){ const q=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]; if(m.matrix)return [...m.matrix]; const t=m.translation||[0,0,0],r=m.rotation||[0,0,0,1],s=m.scale||[1,1,1]; const[x,y,z,w]=r; q[0]=1-2*(y*y+z*z);q[1]=2*(x*y+z*w);q[2]=2*(x*z-y*w);q[4]=2*(x*y-z*w);q[5]=1-2*(x*x+z*z);q[6]=2*(y*z+x*w);q[8]=2*(x*z+y*w);q[9]=2*(y*z-x*w);q[10]=1-2*(x*x+y*y);q[12]=t[0];q[13]=t[1];q[14]=t[2];q[0]*=s[0];q[1]*=s[0];q[2]*=s[0];q[4]*=s[1];q[5]*=s[1];q[6]*=s[1];q[8]*=s[2];q[9]*=s[2];q[10]*=s[2]; return q }
function box(node){ const m=mm(node); const p=meshes[node.mesh].primitives[0]; const a=accessors[p.attributes.POSITION]; const mn=a.min,mx=a.max; let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]; for(const px of[mn[0],mx[0]])for(const py of[mn[1],mx[1]])for(const pz of[mn[2],mx[2]]){ const x=m[0]*px+m[4]*py+m[8]*pz+m[12], y=m[1]*px+m[5]*py+m[9]*pz+m[13], z=m[2]*px+m[6]*py+m[10]*pz+m[14]; if(x<lo[0])lo[0]=x;if(y<lo[1])lo[1]=y;if(z<lo[2])lo[2]=z;if(x>hi[0])hi[0]=x;if(y>hi[1])hi[1]=y;if(z>hi[2])hi[2]=z } return {lo,hi} }
const matNames = (gltf.materials||[]).map(m=>m&&m.name)
const root=(scenes[scene]||scenes[0])
const out=[]
for(const ni of root.nodes){ const n=nodes[ni]; const b=box(n); const m=matNames[meshes[n.mesh].primitives[0].material]; const w=b.hi[0]-b.lo[0],d=b.hi[2]-b.lo[2],h=b.hi[1]-b.lo[1]; out.push({ni,lo:b.lo.map(v=>+v.toFixed(2)),hi:b.hi.map(v=>+v.toFixed(2)),size:[+w.toFixed(2),+d.toFixed(2),+h.toFixed(2)],mat:m}) }
console.log(JSON.stringify(out,null,1))
