$f='qa/contactsheet-run2.ps1'
$c=Get-Content -LiteralPath $f -Raw
$c=$c.Replace('$thH = 360','$thH = 480')
Set-Content -LiteralPath $f -Value $c -Encoding UTF8
