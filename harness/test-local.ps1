$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try{
 New-Item -ItemType Directory -Force .local/validation | Out-Null
 # Sólo test-db es desechable: tmpfs, sin volumen ni puerto de trabajo.
 docker compose --profile test rm -s -f test-db
 if($LASTEXITCODE){throw 'No se pudo retirar test-db anterior'}
 docker compose --profile test up -d --wait test-db
 if($LASTEXITCODE){throw 'No se pudo iniciar test-db'}
 docker compose --profile test run --rm --no-deps api node tests/run-isolated.mjs 2>&1 | Tee-Object .local/validation/integration.txt
 if($LASTEXITCODE){throw 'Fallaron las pruebas'}
}finally{
 docker compose --profile test logs --no-color test-db 2>&1 | Set-Content .local/validation/test-db.log
 $logExit=$LASTEXITCODE
 docker compose --profile test rm -s -f test-db
 $cleanupExit=$LASTEXITCODE
 Pop-Location
 if($logExit -or $cleanupExit){throw 'Falló conservar los logs o retirar test-db'}
}
