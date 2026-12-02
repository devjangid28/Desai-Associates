$f='src/lib/walkthrough/portrait-pose.js'
$c=Get-Content -LiteralPath $f -Raw
$c=$c.Replace("look.y = EYE_INSIDE_Y + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.5 * -1","look.y = EYE_INSIDE_Y + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.5")
$c=$c.Replace("look.y = pos[1] + Math.tan(PITCH_INSIDE_DEG * DEG) * horiz * -1","look.y = pos[1] + Math.tan(PITCH_INSIDE_DEG * DEG) * horiz")
$c=$c.Replace("look.y = pos[1] + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.5 * -1","look.y = pos[1] + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.5")
$c=$c.Replace("const look = new THREE.Vector3(pos[0], EYE_INSIDE_Y, pos[2] + 3.0)`n    quat","const look = new THREE.Vector3(pos[0], EYE_INSIDE_Y + Math.tan(PITCH_INSIDE_DEG * DEG) * 3.0, pos[2] + 3.0)`n    quat")
Set-Content -LiteralPath $f -Value $c -Encoding UTF8
