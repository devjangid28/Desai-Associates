import { readFileSync, writeFileSync } from 'node:fs'
const f = 'src/lib/walkthrough/portrait-pose.js'
const lines = readFileSync(f, 'utf8').split('\n')
const out = [...lines.slice(0, 178), ...lines.slice(260)]
writeFileSync(f, out.join('\n'))
console.log('new length', out.length)
