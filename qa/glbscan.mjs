import { readFileSync } from 'node:fs'
const b = readFileSync('public/assets/shop-small.glb')
const magic = b.toString('utf8', 0, 4)
let json = null
if (magic === 'glTF') {
  const len = b.readUInt32LE(12)
  json = JSON.parse(b.toString('utf8', 20, 20 + len))
} else {
  console.log('not glb magic', magic)
}
if (json) {
  const nodes = json.nodes || []
  const names = nodes.map((n, i) => [i, n.name || ''])
  const hits = names.filter(([i, n]) => /shelf|shelve|laptop|monitor|display|screen|desk/i.test(n))
  console.log('node count', nodes.length)
  console.log('shelf/laptop-like nodes:')
  for (const [i, n] of hits) console.log(i, JSON.stringify(n))
  console.log('all names:')
  for (const [i, n] of names) console.log(i, JSON.stringify(n))
}
