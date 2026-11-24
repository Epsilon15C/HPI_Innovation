$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try{
 New-Item -ItemType Directory -Force .local/backups | Out-Null
 New-Item -ItemType Directory -Force .local/validation | Out-Null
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
 $sql='SELECT json_build_object(''saved_evaluations'',(SELECT count(*) FROM local_hpi.saved_evaluations),''saved_versions'',(SELECT count(*) FROM local_hpi.saved_evaluation_versions),''report_files'',(SELECT count(*) FROM local_hpi.report_files),''media_assets'',(SELECT count(*) FROM local_hpi.media_assets),''customers'',(SELECT count(*) FROM local_hpi.customers),''client_deliveries'',(SELECT count(*) FROM local_hpi.client_deliveries))'
 $before=(docker compose exec -T db psql -U hpi_local -d hpi_local -At -c $sql) -join ''
 $after=(docker compose exec -T db psql -U hpi_local -d hpi_restore_check -At -c $sql) -join ''
 if($before -ne $after){throw 'Conteos restaurados distintos'}
 # Comprueba cada fila/byte de evaluaciones, versiones, archivos Word/PDF, activos binarios media_assets y entregas.
 $detailSql=@'
SELECT jsonb_object_agg(name,fingerprint ORDER BY name) FROM (
 SELECT 'customers' name,md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) fingerprint FROM local_hpi.customers t
 UNION ALL SELECT 'component_catalog',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.component_catalog t
 UNION ALL SELECT 'machine_catalog',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.machine_catalog t
 UNION ALL SELECT 'field_dictionary',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.field_dictionary t
 UNION ALL SELECT 'saved_evaluations',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.saved_evaluations t
 UNION ALL SELECT 'saved_versions',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id,revision),'')) FROM local_hpi.saved_evaluation_versions t
 UNION ALL SELECT 'report_files',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.report_files t
 UNION ALL SELECT 'media_assets',md5(coalesce(string_agg(id::text || ':' || sha256 || ':' || size::text || ':' || encode(bytes,'hex'),'|' ORDER BY id),'')) FROM local_hpi.media_assets t
 UNION ALL SELECT 'client_deliveries',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.client_deliveries t
 UNION ALL SELECT 'client_portals',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.client_portals t
 UNION ALL SELECT 'client_portal_deliveries',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY delivery_id),'')) FROM local_hpi.client_portal_deliveries t
 UNION ALL SELECT 'client_portal_links',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.client_portal_links t
) checks
'@
 $originalDetails=(docker compose exec -T db psql -U hpi_local -d hpi_local -At -c $detailSql) -join ''
 if($LASTEXITCODE){throw 'Falló verificación de filas y activos binarios'}
 $restoredDetails=(docker compose exec -T db psql -U hpi_local -d hpi_restore_check -At -c $detailSql) -join ''
 if($LASTEXITCODE -or $originalDetails -ne $restoredDetails){throw 'Filas o bytes restaurados distintos'}
 @{passed=$true;backup=$file;sha256=(Get-FileHash $file).Hash.ToLower();original=($before|ConvertFrom-Json);restored=($after|ConvertFrom-Json);originalFingerprints=($originalDetails|ConvertFrom-Json);restoredFingerprints=($restoredDetails|ConvertFrom-Json);scope='Restauración PostgreSQL atómica: evaluaciones, versiones, report_files, media_assets (.glb y fotos), catálogos y entregas verificados byte a byte.'} | ConvertTo-Json -Depth 8 | Set-Content .local/validation/backup.json
 Write-Output 'Respaldo PostgreSQL restaurado en hpi_restore_check; conteos y bytes iguales.'
}finally{Pop-Location}
