$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try{
 New-Item -ItemType Directory -Force .local/backups | Out-Null
 $stamp=[DateTimeOffset]::UtcNow.ToString('yyyyMMdd-HHmmss')
 $file=".local/backups/hpi-$stamp.dump"
 docker compose exec -T db pg_dump -U hpi_local -Fc -d hpi_local -f /tmp/hpi-backup.dump
 if($LASTEXITCODE){throw 'Falló pg_dump'}
 docker compose cp db:/tmp/hpi-backup.dump $file
 if($LASTEXITCODE){throw 'Falló copia del respaldo'}
 docker compose exec -T db dropdb -U hpi_local --if-exists hpi_restore_check
 docker compose exec -T db createdb -U hpi_local hpi_restore_check
 if($LASTEXITCODE){throw 'Falló creación de base de restauración'}
 docker compose exec -T db pg_restore -U hpi_local -d hpi_restore_check /tmp/hpi-backup.dump
 if($LASTEXITCODE){throw 'Falló restauración independiente'}
 $sql='SELECT json_build_object(''sources'',(SELECT count(*) FROM local_hpi.sources),''pages'',(SELECT count(*) FROM local_hpi.source_pages),''evidence'',(SELECT count(*) FROM local_hpi.evidence),''reports'',(SELECT count(*) FROM local_hpi.reports),''exports'',(SELECT count(*) FROM local_hpi.exports),''chunks'',(SELECT count(*) FROM local_hpi.corpus_chunks),''imports'',(SELECT count(*) FROM local_hpi.imports))'
 $before=(docker compose exec -T db psql -U hpi_local -d hpi_local -At -c $sql) -join ''
 $after=(docker compose exec -T db psql -U hpi_local -d hpi_restore_check -At -c $sql) -join ''
 if($before -ne $after){throw 'Conteos restaurados distintos'}
 @{passed=$true;backup=$file;sha256=(Get-FileHash $file).Hash.ToLower();original=($before|ConvertFrom-Json);restored=($after|ConvertFrom-Json);scope='Restauración PostgreSQL; conservar también .local/data con originales e imágenes'} | ConvertTo-Json -Depth 8 | Set-Content .local/validation/backup.json
 Write-Output 'Respaldo PostgreSQL restaurado en hpi_restore_check; conteos iguales.'
}finally{Pop-Location}
