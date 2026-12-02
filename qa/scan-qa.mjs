import { readFileSync } from 'node:fs'
const c = readFileSync('qa/pure-portrait.mjs', 'utf8')
console.log(/LAP_LENGTH|ROUTE_SPLINES/.test(c) ? 'still old refs' : 'clean')
