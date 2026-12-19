# Levanta el CS:GO local de pruebas con identificacion real de Steam (sv_lan 0).
# Como se usa: csgo_port/servidor/README.md, "Servidor local de pruebas". Con -SoloRevisar no enciende nada.
param([switch]$SoloRevisar)
$ip = '192.168.1.113'
# Lejos de 27005-27030: cada juego Source abierto (CS:GO, ClientMod) toma 27005, 27015 y 27020, y si estan
# ocupados, el siguiente. Si coinciden con los del servidor, el juego se queda en "Retrying".
$puerto = 27316; $puertoCliente = 27306; $puertoTv = 27325
$envFile = 'E:\Css V34 Web\v34frag\.env'
$raiz = 'E:\csgo_ds'

function Stop-Arranque($texto) { Write-Host ''; Write-Host "NO SE ENCENDIO: $texto" -ForegroundColor Red; exit 1 }

if (Get-Process srcds -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq "$raiz\srcds.exe" }) {
  Stop-Arranque 'ya hay un servidor de CS:GO abierto. Escribe quit en su consola y espera a que se cierre.'
}
if (-not (Get-Process csgo -ErrorAction SilentlyContinue)) {
  Stop-Arranque 'abre primero CS:GO desde Steam y espera al menu. Al reves, Steam dice que el juego ya esta abierto.'
}
# Un juego que ya estaba abierto con el servidor anterior puede no volver a conectar.
$juego = Get-Process csgo -ErrorAction SilentlyContinue | Sort-Object StartTime | Select-Object -First 1
$registro = Get-Item "$raiz\csgo\console.log" -ErrorAction SilentlyContinue
if ($registro -and $juego.StartTime -lt $registro.LastWriteTime) {
  Stop-Arranque 'CS:GO esta abierto desde antes de cerrar el servidor anterior. Cierralo, abrelo de nuevo y repite.'
}
if (-not (Get-NetIPAddress -AddressFamily IPv4 -IPAddress $ip -ErrorAction SilentlyContinue)) {
  Stop-Arranque "esta PC ya no tiene la IP $ip. Mira la nueva con ipconfig y cambiala al principio de este archivo."
}
foreach ($p in $puerto, $puertoCliente, $puertoTv) {
  $uso = Get-NetUDPEndpoint -LocalPort $p -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($uso) {
    $quien = (Get-Process -Id $uso.OwningProcess -ErrorAction SilentlyContinue).ProcessName
    Stop-Arranque "el puerto $p lo esta usando $quien. Cierralo o cambia el puerto al principio de este archivo."
  }
}
$line = Get-Content -LiteralPath $envFile | Where-Object { $_ -match '^\s*CSGO_GLST_REPUESTO\s*=' } | Select-Object -First 1
$token = ($line -replace '^[^=]*=', '').Trim().Trim('"').Trim("'")
if ($token -notmatch '^[0-9A-Fa-f]{32}$') { Stop-Arranque 'no hay un token valido en CSGO_GLST_REPUESTO del .env.' }

Write-Host ''
Write-Host 'Cuando la consola diga "VAC secure mode is activated", escribe en la consola del juego:' -ForegroundColor Green
Write-Host "  connect ${ip}:$puerto" -ForegroundColor Green
Write-Host ''
if ($SoloRevisar) { Write-Host 'Todo listo para encenderlo (solo revise).'; exit 0 }

Set-Location -LiteralPath $raiz
& .\srcds.exe -game csgo -console -usercon -condebug -tickrate 128 -ip $ip -port $puerto +clientport $puertoCliente -maxplayers_override 12 +sv_setsteamaccount $token +sv_lan 0 +game_type 0 +game_mode 1 +mapgroup mg_active +sv_hibernate_when_empty 0 +tv_port $puertoTv +map de_dust2
