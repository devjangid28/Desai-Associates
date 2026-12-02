Add-Type -AssemblyName System.Drawing
$out = "C:\Users\DK\Desktop\Desai Associates\qa\portrait-out"
$frames = @('0.360','0.420','0.460','0.500','0.540','0.580','0.620','0.680','0.740','0.800','0.860','0.910','0.950','0.990')
$cols = 5
$rows = 3
$thW = 220
$thH = 480
$W = $cols * ($thW + 10) + 20
$H = $rows * ($thH + 26) + 30
$canvas = New-Object System.Drawing.Bitmap($W, $H)
$g = [System.Drawing.Graphics]::FromImage($canvas)
$g.Clear([System.Drawing.Color]::FromArgb(18,20,26))
$font = New-Object System.Drawing.Font('Consolas', 15, [System.Drawing.FontStyle]::Bold)
$brush = [System.Drawing.Brushes]::White
for ($i=0; $i -lt $frames.Count; $i++) {
  $p = $frames[$i]
  $name = "p2-" + $p.Replace('.','') + ".png"
  $path = Join-Path $out $name
  if (-not (Test-Path $path)) { Write-Output "missing $path"; continue }
  $img = [System.Drawing.Image]::FromFile($path)
  $tw = $thW
  $th = [int]($img.Height * ($tw / $img.Width))
  $bmp = New-Object System.Drawing.Bitmap($tw, $th)
  $g2 = [System.Drawing.Graphics]::FromImage($bmp)
  $g2.InterpolationMode = 'HighQualityBicubic'
  $g2.DrawImage($img, 0, 0, $tw, $th)
  $g2.Dispose()
  $img.Dispose()
  $col = $i % $cols
  $row = [int]($i / $cols)
  $x = 12 + $col * ($thW + 10)
  $y = 26 + $row * ($thH + 26)
  $g.DrawImage($bmp, $x, $y)
  $g.DrawString($p, $font, $brush, $x + 6, $y - 18)
  $bmp.Dispose()
}
$g.Dispose()
$canvas.Save((Join-Path $out "contact-run2-5col.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$canvas.Dispose()
Write-Output "contact sheet done"


