$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try {
 New-Item -ItemType Directory -Force .local/validation | Out-Null
 docker compose --profile tools build web-audit
 if($LASTEXITCODE){throw 'No se pudo compilar el auditor web'}
 docker compose --profile tools run --rm --no-deps web-audit > .local/validation/web-loading.json
 if($LASTEXITCODE){throw 'Hay herramientas en la carga inicial; revisa web-loading.json'}
 Write-Output 'Grafo compilado validado; evidencia privada en .local/validation/web-loading.json'
} finally { Pop-Location }
