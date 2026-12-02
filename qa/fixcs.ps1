$f='qa/contactsheet-run2.ps1'
$c=Get-Content -LiteralPath $f -Raw
$c=$c.Replace("$frames = @('0.000','0.030','0.060','0.120','0.210','0.300','0.360','0.420','0.500','0.570','0.640','0.720','0.800','0.900','0.970')","$frames = @('0.360','0.420','0.460','0.500','0.540','0.580','0.620','0.680','0.740','0.800','0.860','0.910','0.950','0.990')")
$c=$c.Replace('$rows = 3','$rows = 3')
$c=$c.Replace('contact-run2-5x3.png','contact-run2-5col.png')
Set-Content -LiteralPath $f -Value $c -Encoding UTF8
