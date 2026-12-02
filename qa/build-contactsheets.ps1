Add-Type -AssemblyName System.Drawing
$out = "C:\Users\DK\Desktop\Desai Associates\qa\portrait-out"
$groups = @(
  @{ name='b1b2'; frames=@('0','0.12','0.2') },
  @{ name='b3b4'; frames=@('0.32','0.46') },
  @{ name='b5b6'; frames=@('0.58','0.74','0.86','1') }
)
foreach ($sz in @('390','360','430')) {
  foreach ($g in $groups) {
    $thumbs = @()
    foreach ($p in $g.frames) {
      $path = Join-Path $out ("frame-$sz-" + $p.Replace('.','') + '.png')
      $img = [System.Drawing.Image]::FromFile($path)
      $tw = 220
      $th = [int]($img.Height * ($tw / $img.Width))
      $bmp = New-Object System.Drawing.Bitmap($tw, $th)
      $g2 = [System.Drawing.Graphics]::FromImage($bmp)
      $g2.InterpolationMode = 'HighQualityBicubic'
      $g2.DrawImage($img, 0, 0, $tw, $th)
      $thumbs += ,@($bmp, $th)
      $g2.Dispose()
      $img.Dispose()
    }
    $colW = 230
    $rowH = 360
    $canvas = New-Object System.Drawing.Bitmap(($colW * $thumbs.Count), $rowH)
    $cg = [System.Drawing.Graphics]::FromImage($canvas)
    $cg.Clear([System.Drawing.Color]::FromArgb(18,20,26))
    $font = New-Object System.Drawing.Font('Consolas', 14)
    $brush = [System.Drawing.Brushes]::White
    for ($i=0; $i -lt $thumbs.Count; $i++) {
      $t = $thumbs[$i][0]
      $th = $thumbs[$i][1]
      $x = $i * $colW + 5
      $y = ($rowH - $th) / 2
      $cg.DrawImage($t, $x, $y)
      $cg.DrawString($g.frames[$i], $font, $brush, $x, 12)
      $t.Dispose()
    }
    $cg.Dispose()
    $canvas.Save((Join-Path $out ("contact-$sz-" + $g.name + '.png')), [System.Drawing.Imaging.ImageFormat]::Png)
    $canvas.Dispose()
  }
}
Write-Output "contact sheets done"
