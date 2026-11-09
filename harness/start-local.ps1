$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
Push-Location $root
try {
 if(!(Test-Path .env)){$bytes=New-Object byte[] 24;[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes);Set-Content .env ('HPI_DB_PASSWORD='+([System.BitConverter]::ToString($bytes) -replace '-').ToLower()) -Encoding ascii}
 if(!(Test-Path .local/data/seed.json)){throw 'Preparar seed privado según README.md antes de iniciar. No se inventarán datos.'}
 ./harness/setup-rag.ps1
 docker compose build api
 if($LASTEXITCODE){throw 'Falló construir la API'}
 ./harness/setup-worker-auth.ps1
 docker compose up -d --build --wait
 if($LASTEXITCODE){throw 'Falló Docker Compose'}
 $health=Invoke-RestMethod 'http://127.0.0.1:5183/api/local/health'
 if($health.database -ne 'connected'){throw 'PostgreSQL sin conexión'}
 Write-Output 'HPI local: http://127.0.0.1:5183'
 Write-Output 'Acceso privado del trabajador: .local/auth/acceso-local.txt'
} finally {Pop-Location}
