$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try{
 New-Item -ItemType Directory -Force .local/validation | Out-Null
 # Sólo la base hpi_test es desechable. Nunca cambiar por hpi_local.
 docker compose exec -T db dropdb -U hpi_local --if-exists hpi_test
 if($LASTEXITCODE){throw 'No se pudo preparar la base de prueba'}
 docker compose exec -T db createdb -U hpi_local hpi_test
 if($LASTEXITCODE){throw 'Falló creación de hpi_test'}
 docker compose exec -T api sh -c 'DATABASE_URL="${DATABASE_URL%/*}/hpi_test" DATA_DIR=/tmp/hpi-test-data node --import tsx --test tests/*.test.ts' 2>&1 | Tee-Object .local/validation/integration.txt
 if($LASTEXITCODE){throw 'Fallaron las pruebas'}
}finally{Pop-Location}
