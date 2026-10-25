param([ValidateSet('hpi_quotes','hpi_quotes_test')][string]$Base='hpi_quotes')
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
New-Item -ItemType Directory -Force .local/backups | Out-Null
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$containerPath="/tmp/$Base-$stamp.dump"
$target=Join-Path (Resolve-Path .local/backups).Path "$Base-$stamp.dump"
docker exec hpi-informes-local-db-1 pg_dump -U hpi_local -d $Base -Fc -f $containerPath
if($LASTEXITCODE -ne 0){throw 'No se pudo crear el respaldo'}
docker cp "hpi-informes-local-db-1:$containerPath" $target
if($LASTEXITCODE -ne 0){throw 'No se pudo copiar el respaldo'}
Get-FileHash -LiteralPath $target -Algorithm SHA256 | Format-List
Write-Host 'Respaldo privado creado. Restaurar primero en otra base, nunca sobre trabajo sin una ventana y respaldo previo.'
