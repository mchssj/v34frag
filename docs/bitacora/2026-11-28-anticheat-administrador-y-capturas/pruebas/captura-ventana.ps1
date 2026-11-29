param([string]$Out)
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$a = New-Object Windows.Forms.Form
$a.Text = 'CMLTEST'; $a.BackColor = 'DarkRed'; $a.StartPosition = 'Manual'; $a.Location = '100,100'; $a.Size = '900,650'
$l = New-Object Windows.Forms.Label; $l.Text = 'JUEGO DE PRUEBA'; $l.ForeColor = 'White'; $l.Font = New-Object Drawing.Font('Arial', 40); $l.AutoSize = $true; $l.Location = '40,40'; $a.Controls.Add($l)
$b = New-Object Windows.Forms.Form
$b.Text = 'TAPA'; $b.BackColor = 'Navy'; $b.StartPosition = 'Manual'; $b.Location = '80,80'; $b.Size = '1000,750'; $b.TopMost = $true
$t = New-Object Windows.Forms.Timer; $t.Interval = 1000; $n = 0
$exe = 'E:\Css V34 Web\v34frag-acadmin\agent\build\CMLeagueAC_test.exe'
$t.Add_Tick({
  $script:n++
  if ($script:n -eq 3) { Start-Process $exe -Wait -ArgumentList '--grab','CMLTEST',"$Out\tapada.jpg","$Out\tapada.txt" }
  if ($script:n -eq 5) { $a.WindowState = 'Minimized' }
  if ($script:n -eq 7) { Start-Process $exe -Wait -ArgumentList '--grab','CMLTEST',"$Out\minimizada.jpg","$Out\minimizada.txt" }
  if ($script:n -eq 8) { $a.WindowState = 'Normal'; $b.Hide(); $a.Activate() }
  if ($script:n -eq 10) { Start-Process $exe -Wait -ArgumentList '--grab','CMLTEST',"$Out\frente.jpg","$Out\frente.txt" }
  if ($script:n -eq 12) { $t.Stop(); $b.Close(); $a.Close() }
})
$a.Add_Shown({ $b.Show(); $t.Start() })
[Windows.Forms.Application]::Run($a)
