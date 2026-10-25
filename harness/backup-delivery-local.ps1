$ErrorActionPreference='Stop'
$projectRoot=Split-Path $PSScriptRoot -Parent
Push-Location $projectRoot
$ownedRestore=$false
try{
 $existingRestore=docker compose --profile restore ps -a -q restore-db
 if($LASTEXITCODE){throw 'No se pudo consultar el contenedor de restauración'}
 if($existingRestore){throw 'restore-db ya existe; no se reemplazará una comprobación ajena'}
 $tag=Get-Date -Format 'yyyyMMdd-HHmmss'
 $backupRoot=[IO.Path]::GetFullPath((Join-Path $projectRoot '.local/backups'))
 $destination=[IO.Path]::GetFullPath((Join-Path $backupRoot ('delivery-'+$tag)))
 if(!$destination.StartsWith($backupRoot+[IO.Path]::DirectorySeparatorChar)){throw 'Destino fuera de respaldos'}
 if(Test-Path -LiteralPath $destination){throw 'El respaldo ya existe'}
 New-Item -ItemType Directory -Path $destination -Force | Out-Null
 $dumpName='hpi-delivery-'+$tag+'.dump'
 Get-Content harness/database-fingerprints.sql -Raw | docker compose exec -T db psql -X -qAt -v ON_ERROR_STOP=1 -U hpi_local -d hpi_local > (Join-Path $destination 'before.json')
 if($LASTEXITCODE){throw 'No se pudieron obtener las huellas de origen'}
 docker compose exec -T db pg_dump -U hpi_local -d hpi_local -Fc -f ('/tmp/'+$dumpName)
 if($LASTEXITCODE){throw 'Falló pg_dump'}
 docker compose cp ('db:/tmp/'+$dumpName) (Join-Path $destination 'database.dump')
 if($LASTEXITCODE){throw 'No se pudo conservar el dump'}
 if(Test-Path .local/auth/worker.json){Copy-Item -LiteralPath .local/auth/worker.json -Destination (Join-Path $destination 'worker-auth.json')}
 $photoProofFile=Join-Path $projectRoot '.local/data/source-photo-proofs.json'
 $photoProofSha=$null
 if(Test-Path -LiteralPath $photoProofFile){
  $photoProofSha=(Get-FileHash -LiteralPath $photoProofFile -Algorithm SHA256).Hash.ToLower()
  Copy-Item -LiteralPath $photoProofFile -Destination (Join-Path $destination 'source-photo-proofs.json')
  if((Get-FileHash -LiteralPath (Join-Path $destination 'source-photo-proofs.json') -Algorithm SHA256).Hash.ToLower() -ne $photoProofSha){throw 'El índice fotográfico no coincide con su copia'}
 }
 $ownedRestore=$true
 docker compose --profile restore up -d --wait restore-db
 if($LASTEXITCODE){throw 'No se pudo iniciar restore-db aislado'}
 docker compose cp (Join-Path $destination 'database.dump') restore-db:/tmp/database.dump
 if($LASTEXITCODE){throw 'No se pudo preparar la restauración'}
 docker compose exec -T restore-db pg_restore -U hpi_local -d hpi_restore_check --no-owner --no-acl --exit-on-error /tmp/database.dump
 if($LASTEXITCODE){throw 'Falló pg_restore'}
 Get-Content harness/database-fingerprints.sql -Raw | docker compose exec -T restore-db psql -X -qAt -v ON_ERROR_STOP=1 -U hpi_local -d hpi_restore_check > (Join-Path $destination 'restored.json')
 if($LASTEXITCODE){throw 'No se pudieron comprobar las huellas restauradas'}
 $before=(Get-Content (Join-Path $destination 'before.json') -Raw).Trim()
 $after=(Get-Content (Join-Path $destination 'restored.json') -Raw).Trim()
 if($before -ne $after){throw 'Las tablas o secuencias no coinciden; se conserva el respaldo para revisar'}
 $fingerprints=$before | ConvertFrom-Json -AsHashtable
 if($photoProofSha){if(!(Test-Path -LiteralPath $photoProofFile) -or (Get-FileHash -LiteralPath $photoProofFile -Algorithm SHA256).Hash.ToLower() -ne $photoProofSha){throw 'El índice fotográfico cambió durante el respaldo'}}elseif(Test-Path -LiteralPath $photoProofFile){throw 'Apareció un índice fotográfico durante el respaldo; repetir'}
 [ordered]@{validatedAt=(Get-Date -Format o);timezone='America/Lima';tables=$fingerprints.tables.Count;sequences=$fingerprints.sequences.Count;identical=$true;dumpSha256=(Get-FileHash (Join-Path $destination 'database.dump') -Algorithm SHA256).Hash.ToLower();photoProofIndexSha256=$photoProofSha;restoreTarget='restore-db/hpi_restore_check; tmpfs; sin puerto ni volumen de trabajo'} | ConvertTo-Json | Set-Content (Join-Path $destination 'verification.json')
 Write-Output ('Respaldo y restauración comprobados: '+$destination)
}finally{
 if($ownedRestore){docker compose --profile restore rm -s -f restore-db;if($LASTEXITCODE){Write-Error 'No se pudo retirar restore-db'}}
 Pop-Location
}
