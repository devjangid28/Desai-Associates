import { readFileSync } from 'node:fs'
const f = 'qa/ref/states-1920x1080.json'
const j = JSON.parse(readFileSync(f, 'utf8'))
console.log(Array.isArray(j) ? j.length : Object.keys(j).slice(0,20))
console.log(JSON.stringify(Array.isArray(j) ? j[0] : j, null, 1).slice(0, 600))
