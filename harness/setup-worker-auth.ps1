$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try{New-Item -ItemType Directory -Force .local/auth | Out-Null;docker compose --profile tools run --rm --no-deps auth-setup;if($LASTEXITCODE){throw 'No se pudo preparar el acceso de trabajador'}}finally{Pop-Location}
