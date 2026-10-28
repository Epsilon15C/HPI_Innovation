param([Parameter(Mandatory)][string]$Artifacts,[int]$Port=5187)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$qaRoot=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$qaArtifacts=(Resolve-Path -LiteralPath $Artifacts).Path
$qaExportRoot=(Resolve-Path -LiteralPath (Join-Path $qaRoot '.local/exportaciones')).Path
if(-not $qaArtifacts.StartsWith($qaExportRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Artefactos fuera de exportaciones del proyecto.'}
if(-not (Test-Path -LiteralPath (Join-Path $qaArtifacts 'dist-focus-qa/focus-qa.html'))){throw 'Falta el bundle DOM.'}
$qaName='hpi-inspection-focus-qa'
if(docker ps -aq --filter "name=^/$qaName`$"){throw 'El contenedor ya existe; no sustituir automáticamente.'}
$qaArgs=@('run','-d','--name',$qaName,'--network','bridge','--memory','96m','--memory-swap','96m','--cpus','1','--user','101:101','--read-only','--tmpfs','/var/cache/nginx:rw,noexec,nosuid,size=16m,uid=101,gid=101,mode=0700','--tmpfs','/var/run:rw,noexec,nosuid,size=2m,uid=101,gid=101,mode=0700','--cap-drop','ALL','--security-opt','no-new-privileges','-p',"127.0.0.1:${Port}:8080",'--label','hpi.qa=inspection-focus','--entrypoint','nginx')
$qaMounts=@{
 (Join-Path $qaArtifacts 'dist-focus-qa')='/site';
 (Join-Path $qaRoot '.local/data/original-preview/diagram-camisa.png')='/diagram-camisa.png';
 (Join-Path $PSScriptRoot 'nginx.conf')='/etc/nginx/conf.d/session.conf';
 (Join-Path $PSScriptRoot '../assembly-session-qa/nginx-main.conf')='/etc/nginx/nginx.conf'
}
foreach($qaEntry in $qaMounts.GetEnumerator()){$qaArgs+=@('-v',($qaEntry.Key+':'+$qaEntry.Value+':ro'))}
$qaArgs+=@('hpi-motion-preview:r181','-g','daemon off;');& docker @qaArgs
if($LASTEXITCODE -ne 0){throw 'Falló el servidor DOM.'}
$qaResponse=Invoke-WebRequest -Uri "http://127.0.0.1:$Port/" -TimeoutSec 10
if($qaResponse.StatusCode -ne 200 -or -not $qaResponse.Content.Contains('focus-qa')){throw 'Entrada DOM no disponible.'}
@{url="http://127.0.0.1:$Port/";container=$qaName;http=$qaResponse.StatusCode;user='101:101';memoryMiB=96;cpu=1;backend=$false;webgl=$false} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $qaArtifacts 'serve.json') -Encoding utf8
Write-Output "QA_URL=http://127.0.0.1:$Port/"
