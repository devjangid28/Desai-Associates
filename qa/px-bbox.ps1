Add-Type -AssemblyName System.Drawing
foreach ($p in @('0000','0120','0210','0420','0570','0640','0900','0970')) {
  $img = [System.Drawing.Bitmap]::FromFile("C:\Users\DK\Desktop\Desai Associates\qa\portrait-out\p2-$p.png")
  $w = $img.Width; $h = $img.Height
  $x0 = $w; $x1 = -1; $y0 = $h; $y1 = -1
  $n = 0
  for ($y=0; $y -lt $h; $y+=2) {
    for ($x=0; $x -lt $w; $x+=2) {
      $c = $img.GetPixel($x, $y)
      $lum = 0.2126*$c.R + 0.7152*$c.G + 0.0722*$c.B
      if ($lum -gt 40) {
        $n++
        if ($x -lt $x0) { $x0 = $x }
        if ($x -gt $x1) { $x1 = $x }
        if ($y -lt $y0) { $y0 = $y }
        if ($y -gt $y1) { $y1 = $y }
      }
    }
  }
  $img.Dispose()
  $l = [math]::Round($x0 / $w * 100, 1)
  $r = [math]::Round((1 - $x1 / $w) * 100, 1)
  $wd = [math]::Round(($x1 - $x0) / $w * 100, 1)
  $yc = [math]::Round(($y0 + $y1) / 2 / $h * 100, 1)
  Write-Output "p=$p brightPx=$n leftMargin%=$l rightMargin%=$r width%=$wd centreY%=$yc"
}
