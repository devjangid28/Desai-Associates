import { readFileSync } from 'node:fs'
const f = 'node_modules/three/src/cameras/PerspectiveCamera.js'
const src = readFileSync(f, 'utf8')
const i = src.indexOf('updateProjectionMatrix() {')
let j = src.indexOf('makePerspective', i)
console.log(src.slice(i, j + 1400))
