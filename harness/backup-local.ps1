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
 # Comprueba cada fila/byte del maestro, versiones y archivos, además del corpus.
 $detailSql=@'
SELECT jsonb_object_agg(name,fingerprint ORDER BY name) FROM (
 SELECT 'customers' name,md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) fingerprint FROM local_hpi.customers t
 UNION ALL SELECT 'component_catalog',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.component_catalog t
 UNION ALL SELECT 'machine_catalog',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.machine_catalog t
 UNION ALL SELECT 'work_orders',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.work_orders t
 UNION ALL SELECT 'saved_evaluations',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.saved_evaluations t
 UNION ALL SELECT 'saved_versions',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id,revision),'')) FROM local_hpi.saved_evaluation_versions t
 UNION ALL SELECT 'report_files',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.report_files t
 UNION ALL SELECT 'learning_samples',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY report_id,revision),'')) FROM local_hpi.report_learning_samples t
 UNION ALL SELECT 'learning_events',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.report_learning_events t
 UNION ALL SELECT 'rag_sources',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.rag_sources t
 UNION ALL SELECT 'rag_source_versions',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY source_id,content_sha256),'')) FROM local_hpi.rag_source_versions t
 UNION ALL SELECT 'rag_chunks',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.rag_chunks t
 UNION ALL SELECT 'rag_models',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY key),'')) FROM local_hpi.rag_models t
 UNION ALL SELECT 'rag_embeddings',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY chunk_id,model_key),'')) FROM local_hpi.rag_embeddings t
 UNION ALL SELECT 'rag_jobs',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.rag_jobs t
 UNION ALL SELECT 'rag_admin_audit',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.rag_admin_audit t
 UNION ALL SELECT 'purchase_requests',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.purchase_requests t
 UNION ALL SELECT 'purchase_request_versions',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id,revision),'')) FROM local_hpi.purchase_request_versions t
 UNION ALL SELECT 'suppliers',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.suppliers t
 UNION ALL SELECT 'supplier_versions',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id,revision),'')) FROM local_hpi.supplier_versions t
 UNION ALL SELECT 'item_offers',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id),'')) FROM local_hpi.item_offers t
 UNION ALL SELECT 'item_offer_versions',md5(coalesce(string_agg(row_to_json(t)::text,'|' ORDER BY id,revision),'')) FROM local_hpi.item_offer_versions t
) checks
'@
 $originalDetails=(docker compose exec -T db psql -U hpi_local -d hpi_local -At -c $detailSql) -join ''
 if($LASTEXITCODE){throw 'Falló verificación de filas y archivos originales'}
 $restoredDetails=(docker compose exec -T db psql -U hpi_local -d hpi_restore_check -At -c $detailSql) -join ''
 if($LASTEXITCODE -or $originalDetails -ne $restoredDetails){throw 'Filas o bytes restaurados distintos'}
 @{passed=$true;backup=$file;sha256=(Get-FileHash $file).Hash.ToLower();original=($before|ConvertFrom-Json);restored=($after|ConvertFrom-Json);originalFingerprints=($originalDetails|ConvertFrom-Json);restoredFingerprints=($restoredDetails|ConvertFrom-Json);scope='Restauración PostgreSQL; filas de maestros, versiones y bytes de archivos coinciden. Conservar también .local/data con originales e imágenes.'} | ConvertTo-Json -Depth 8 | Set-Content .local/validation/backup.json
 Write-Output 'Respaldo PostgreSQL restaurado en hpi_restore_check; conteos iguales.'
}finally{Pop-Location}
