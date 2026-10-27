param([string]$Selection='.local/data/inspection-cases/selection-v1.json',[string]$Output='.local/data/inspection-cases/v1')
$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try{
 # Python and the shared TypeScript kernel both run inside Docker. No host packages.
 docker compose --profile tools build pool-python
 if($LASTEXITCODE){throw 'No se pudo preparar el proceso de casos'}
 docker compose --profile tools run --rm --no-deps pool-python prepare --selection $Selection --work .local/data/inspection-cases/build
 if($LASTEXITCODE){throw 'Falló comprobar las fuentes'}
 docker compose --profile tools run --rm --no-deps pool-render
 if($LASTEXITCODE){throw 'Falló generar los detalles y descriptores'}
 docker compose --profile tools run --rm --no-deps pool-python finish --selection $Selection --work .local/data/inspection-cases/build --output $Output
 if($LASTEXITCODE){throw 'No se pudo publicar el conjunto'}
}finally{Pop-Location}
