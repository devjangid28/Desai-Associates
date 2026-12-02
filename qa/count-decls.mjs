import { readFileSync } from 'node:fs'
const c = readFileSync('src/lib/walkthrough/portrait-pose.js', 'utf8')
for (const pat of ['buildRoundedPoly','makeSpline','ROUTE_SPLINES','LAP_LENGTH','EXIT_LENGTH','INNER_ROUTE','INNER_LENGTH','ROUTE_WAYPOINTS','EXIT_START','EXIT_END']) {
  let i = 0, n = 0, first = -1
  while ((i = c.indexOf(pat, i)) !== -1) { if (first < 0) first = i; n++; i += pat.length }
  console.log(pat, 'count', n, 'first@', first)
}
