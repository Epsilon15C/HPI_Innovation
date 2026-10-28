param([int]$Port=5187)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$qaRoot=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
Set-Location -LiteralPath $qaRoot
$qaFreeBytes=(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory*1KB
if($qaFreeBytes -lt 3GB){throw 'RAM libre menor que3GiB; no iniciar build.'}
$qaNow=[DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(-5))
$qaOutput=Join-Path $qaRoot ('.local/exportaciones/'+$qaNow.ToString('yyyy-MM-dd')+'/foco-inspeccion/dom-'+$qaNow.ToString('HHmmss'))
New-Item -ItemType Directory -Path $qaOutput -Force | Out-Null
foreach($qaImage in @('hpi-motion-audit:r178','hpi-motion-preview:r181')){docker image inspect $qaImage --format '{{.Id}}';if($LASTEXITCODE -ne 0){throw 'Falta herramienta local; no descargar.'}}
$qaDeps=@(docker run --rm --network none --memory 128m --cpus 1 --entrypoint sh hpi-motion-audit:r178 -c 'sha256sum package.json package-lock.json')
if($LASTEXITCODE -ne 0){throw 'Falló cotejo de dependencias'}
foreach($qaFile in @('package.json','package-lock.json')){ $qaExpected=(Get-FileHash -LiteralPath (Join-Path $qaRoot "frontend/$qaFile") -Algorithm SHA256).Hash.ToLower();if(-not ($qaDeps | Where-Object { $_ -eq "$qaExpected  $qaFile" })){throw 'Dependencias distintas; no instalar.'}}
@{freePhysicalBytes=$qaFreeBytes;requiredFreeBytes=3GB;reserveBytes=1GB;buildCpu=1;buildMemoryMiB=512;heapMiB=384;network='none';timePeru=$qaNow.ToString('o')} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $qaOutput 'preflight.json') -Encoding utf8
$qaArgs=@('run','--rm','--name','hpi-focus-qa-build','--network','none','--memory','512m','--memory-swap','512m','--cpus','1','--cap-drop','ALL','--security-opt','no-new-privileges','-e','NODE_OPTIONS=--max-old-space-size=384')
$qaMounts=@{'frontend/src'='/app/src';'frontend/qa'='/app/qa';'frontend/focus-qa.html'='/app/focus-qa.html';'frontend/vite.focus-qa.config.ts'='/app/vite.focus-qa.config.ts';'shared'='/shared'}
foreach($qaEntry in $qaMounts.GetEnumerator()){$qaArgs+=@('-v',((Join-Path $qaRoot $qaEntry.Key)+':'+$qaEntry.Value+':ro'))}
$qaArgs+=@('-v',($qaOutput+':/qa-out'),'hpi-motion-audit:r178','sh','-c','node node_modules/vite/bin/vite.js build --config vite.focus-qa.config.ts && cp -R dist-focus-qa /qa-out/')
& docker @qaArgs 2>&1 | Tee-Object -FilePath (Join-Path $qaOutput 'build.log')
if($LASTEXITCODE -ne 0){throw 'Falló build512MiB; no ampliar automáticamente ni servir.'}
& (Join-Path $PSScriptRoot 'serve.ps1') -Artifacts $qaOutput -Port $Port
Write-Output "QA_OUTPUT=$qaOutput"
