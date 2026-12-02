import { readFileSync } from 'node:fs'
const rows = JSON.parse(readFileSync('qa/portrait-out/series-run2.json', 'utf8'))
console.log('p | width% | L% | R% | centre% | fov | luma | flat40%')
for (const r of rows) console.log(String(r.p).padEnd(5), String(r.m.widthPct).padEnd(7), String(r.m.leftPct).padEnd(5), String(r.m.rightPct).padEnd(6), String(r.m.centrePct).padEnd(8), String(r.m.fov).padEnd(5), String(r.probe?.avgLuma ?? '-').padEnd(7), r.probe?.flat40 ?? '-')
