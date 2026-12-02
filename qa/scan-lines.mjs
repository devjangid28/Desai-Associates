import { readFileSync } from 'node:fs'
const c = readFileSync('src/lib/walkthrough/portrait-pose.js', 'utf8')
const lines = c.split('\n')
lines.forEach((l, i) => {
  if (/ROUTE_WAYPOINTS|buildRouteSplines|ROUTE_SPLINES|LAP_LENGTH|EXIT_LENGTH|EXIT_START|EXIT_END|INNER_WAYPOINTS/.test(l)) console.log((i+1) + ': ' + l.trim())
})
