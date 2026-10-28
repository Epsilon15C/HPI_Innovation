param([Parameter(Mandatory)][string]$Artifacts,[int]$Port=5186)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$qaRoot=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$qaArtifacts=(Resolve-Path -LiteralPath $Artifacts).Path
$qaExportRoot=(Resolve-Path -LiteralPath (Join-Path $qaRoot '.local/exportaciones')).Path
if(-not $qaArtifacts.StartsWith($qaExportRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Artefactos fuera de exportaciones del proyecto.'}
if(-not (Test-Path -LiteralPath (Join-Path $qaArtifacts 'dist-session-qa/session-qa.html'))){throw 'Falta el artefacto compilado'}
$qaName='hpi-assembly-session-qa'
$qaExisting=docker ps -aq --filter "name=^/$qaName`$"
if($qaExisting){throw 'Ya existe ese contenedor; no sustituirlo automáticamente.'}
$qaArgs=@('run','-d','--name',$qaName,'--network','bridge','--memory','160m','--cpus','1','--user','101:101','--read-only','--tmpfs','/var/cache/nginx:rw,noexec,nosuid,size=16m,uid=101,gid=101,mode=0700','--tmpfs','/var/run:rw,noexec,nosuid,size=2m,uid=101,gid=101,mode=0700','--cap-drop','ALL','--security-opt','no-new-privileges','-p',"127.0.0.1:${Port}:8080",'--label','hpi.qa=session-root','--entrypoint','nginx')
$qaVolumes=@{(Join-Path $qaArtifacts 'dist-session-qa')='/site'; (Join-Path $qaRoot '.local/validation/r178')='/fixtures'; (Join-Path $qaRoot '.local/data/original-preview')='/original-assets'; (Join-Path $PSScriptRoot 'nginx.conf')='/etc/nginx/conf.d/session.conf'; (Join-Path $PSScriptRoot 'nginx-main.conf')='/etc/nginx/nginx.conf'}
foreach($qaEntry in $qaVolumes.GetEnumerator()){ $qaArgs+=@('-v',($qaEntry.Key+':'+$qaEntry.Value+':ro')) }
$qaArgs+=@('hpi-motion-preview:r181','-g','daemon off;')
& docker @qaArgs
if($LASTEXITCODE -ne 0){throw 'No se pudo iniciar el servidor.'}
$qaResponse=Invoke-WebRequest -Uri "http://127.0.0.1:$Port/" -TimeoutSec 10
if($qaResponse.StatusCode -ne 200 -or -not $qaResponse.Content.Contains('session-qa')){throw 'La entrada del harness no responde correctamente.'}
$qaNow=[DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(-5))
@{url="http://127.0.0.1:$Port/";http=$qaResponse.StatusCode;container=$qaName;user='101:101';memoryMiB=160;cpu=1;utc=[DateTimeOffset]::UtcNow.ToString('o')} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $qaArtifacts ('serve-'+$qaNow.ToString('HHmmss')+'.json')) -Encoding utf8
Write-Output "QA_URL=http://127.0.0.1:$Port/"
Write-Output "QA_OUTPUT=$qaArtifacts"
