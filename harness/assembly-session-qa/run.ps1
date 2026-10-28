param([int]$Port=5186)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$qaRoot=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
Set-Location -LiteralPath $qaRoot
$qaTools='hpi-motion-audit:r178'
$qaWeb='hpi-motion-preview:r181'
foreach($qaImage in @($qaTools,$qaWeb)){ docker image inspect $qaImage --format '{{.Id}}'; if($LASTEXITCODE -ne 0){throw 'Falta imagen local; este harness no descarga herramientas.'} }
$qaHashes=@(docker run --rm --network none --memory 128m --cpus 1 --entrypoint sh $qaTools -c 'sha256sum package.json package-lock.json')
if($LASTEXITCODE -ne 0){throw 'No se pudo cotejar la herramienta local'}
foreach($qaFile in @('package.json','package-lock.json')){ $qaExpected=(Get-FileHash -LiteralPath (Join-Path $qaRoot "frontend/$qaFile") -Algorithm SHA256).Hash.ToLower(); if(-not ($qaHashes | Where-Object { $_ -eq "$qaExpected  $qaFile" })){throw 'Dependencias distintas; no instalar ni continuar.'} }
$qaNow=[DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(-5))
$qaOutput=Join-Path $qaRoot ('.local/exportaciones/'+$qaNow.ToString('yyyy-MM-dd')+'/visor-sesion/'+$qaNow.ToString('HHmmss'))
New-Item -ItemType Directory -Path $qaOutput -Force | Out-Null
$qaArgs=@('run','--rm','--name','hpi-session-qa-build','--network','none','--memory','2g','--cpus','1','--cap-drop','ALL','--security-opt','no-new-privileges','-e','NODE_OPTIONS=--max-old-space-size=1536')
$qaMounts=@{
 'frontend/src'='/app/src'; 'frontend/qa'='/app/qa'; 'frontend/session-qa.html'='/app/session-qa.html';
 'frontend/vite.session-qa.config.ts'='/app/vite.session-qa.config.ts'; 'frontend/tsconfig.session-qa.json'='/app/tsconfig.session-qa.json'; 'shared'='/shared'
}
foreach($qaEntry in $qaMounts.GetEnumerator()){ $qaArgs+=@('-v',((Join-Path $qaRoot $qaEntry.Key)+':'+$qaEntry.Value+':ro')) }
$qaArgs+=@('-v',($qaOutput+':/qa-out'),$qaTools,'sh','-c','node node_modules/typescript/bin/tsc -p tsconfig.session-qa.json && node node_modules/vite/bin/vite.js build --config vite.session-qa.config.ts && cp -R dist-session-qa /qa-out/')
& docker @qaArgs 2>&1 | Tee-Object -FilePath (Join-Path $qaOutput 'build.log')
if($LASTEXITCODE -ne 0){throw 'Falló la compilación; no se inicia el servidor.'}
& (Join-Path $PSScriptRoot 'serve.ps1') -Artifacts $qaOutput -Port $Port
$qaProof=@{schemaVersion=1;url="http://127.0.0.1:$Port/";output=$qaOutput;toolImage=$qaTools;webImage=$qaWeb;utc=[DateTimeOffset]::UtcNow.ToString('o');head=(git rev-parse HEAD);fixtures=@()}
foreach($qaFile in @('057d2192-6ed1-4676-a744-444fc84a546f.json','6add4033-40ac-410f-8e38-a0340b04f6a7.json')){ $qaHash=Get-FileHash -LiteralPath (Join-Path $qaRoot ".local/validation/r178/$qaFile") -Algorithm SHA256; $qaProof.fixtures+=@{file=$qaFile;sha256=$qaHash.Hash.ToLower()} }
$qaProof | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $qaOutput 'run.json') -Encoding utf8
Write-Output "QA_URL=http://127.0.0.1:$Port/"
Write-Output "QA_OUTPUT=$qaOutput"
