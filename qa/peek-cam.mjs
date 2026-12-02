import { readFileSync } from 'node:fs'
const f = 'node_modules/three/src/cameras/PerspectiveCamera.js'
const src = readFileSync(f, 'utf8')
const i = src.indexOf('updateProjectionMatrix')
console.log(src.slice(i, i + 900))
