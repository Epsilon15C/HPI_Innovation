$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if (Test-Path .env) { Write-Host 'Configuración existente conservada. Para rotar claves usa el panel de usuarios.'; exit 0 }
New-Item -ItemType Directory -Force .local | Out-Null
function New-Secret { [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(24)).ToLowerInvariant() }
$appSecret = New-Secret
$testSecret = New-Secret
$initialSecret = New-Secret
$sql = @"
CREATE ROLE hpi_quotes LOGIN PASSWORD '$appSecret' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
CREATE ROLE hpi_quotes_test LOGIN PASSWORD '$testSecret' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
CREATE DATABASE hpi_quotes OWNER hpi_quotes;
CREATE DATABASE hpi_quotes_test OWNER hpi_quotes_test;
REVOKE CONNECT ON DATABASE hpi_quotes FROM PUBLIC;
REVOKE CONNECT ON DATABASE hpi_quotes_test FROM PUBLIC;
"@
$sql | docker exec -i hpi-informes-local-db-1 psql -U hpi_local -d postgres -v ON_ERROR_STOP=1
if ($LASTEXITCODE -ne 0) { throw 'Provisionado incompleto. Revisar roles/bases existentes antes de reintentar; no se guardaron claves ni se tocó la base de informes.' }
@"
DATABASE_URL=postgresql://hpi_quotes:$appSecret@hpi-informes-local-db-1:5432/hpi_quotes
TEST_DATABASE_URL=postgresql://hpi_quotes_test:$testSecret@hpi-informes-local-db-1:5432/hpi_quotes_test
BOOTSTRAP_PASSWORD=$initialSecret
"@ | Set-Content .env -Encoding utf8
@"
Acceso inicial local · http://localhost:5180
Usuario: bryan
Contraseña inicial: $initialSecret
Debes cambiarla al iniciar. Este archivo es privado y no se versiona.
"@ | Set-Content .local/acceso-inicial.txt -Encoding utf8
Write-Host 'Bases y usuarios exclusivos preparados. Acceso inicial en .local/acceso-inicial.txt; cambiar clave al entrar.'
