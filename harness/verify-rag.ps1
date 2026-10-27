$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try {
 $ragLine=Get-Content .env | Where-Object {$_ -match '^HPI_RAG_ADMIN_KEY='} | Select-Object -First 1
 if(!$ragLine){throw 'Ejecuta setup-rag.ps1 antes de verificar'}
 $ragHeaders=@{Authorization='Bearer '+$ragLine.Substring('HPI_RAG_ADMIN_KEY='.Length)}
 $base='http://127.0.0.1:5183/api/local/rag/'
 $summary=Invoke-RestMethod ($base+'admin/summary') -Headers $ragHeaders
 if(!$summary.model.ready -or $summary.model.profile.dimensions -ne 384){throw 'Modelo local no disponible o perfil inesperado'}
 $cases=@(
  @{query='El vástago presenta rayaduras y desgaste en el cromado. Recuperación o reemplazo.';kind='recomendacion';expected='crom|vástago'},
  @{query='No presenta corrosión ni rayaduras.';kind='comentario';expected='corrosi|rayadura'},
  @{query='Cambio del kit de sellos del cilindro hidráulico.';kind='recomendacion';expected='sello'},
  @{query='Realizar armado y prueba hidráulica del cilindro.';kind='trabajo';expected='prueba|armado'}
 )
 $results=@()
 foreach($case in $cases){
  $body=@{query=$case.query;kind=$case.kind;limit=5} | ConvertTo-Json
  $response=Invoke-RestMethod ($base+'search') -Method Post -ContentType 'application/json; charset=utf-8' -Body $body
  $matches=@($response.results | Where-Object {$_.text -match $case.expected})
  foreach($result in $response.results){
   if(!$result.citation -or !$result.sourceVersion -or !$result.reference){throw 'Resultado sin procedencia'}
   $resolve=@{id=$result.id;sourceVersion=$result.sourceVersion;modelKey=$result.modelKey}|ConvertTo-Json
   $resolved=Invoke-RestMethod ($base+'resolve') -Method Post -ContentType application/json -Body $resolve
   if($resolved.text -cne $result.text){throw 'La cita no resuelve al mismo texto'}
  }
  $results+=@{query=$case.query;kind=$case.kind;keywordHitInTop5=($matches.Count -gt 0);results=$response.results}
 }
 $report=@{checkedAt=[DateTimeOffset]::UtcNow.ToString('o');scope='Smoke del modelo real: disponibilidad y coincidencia de palabras en 4 consultas; no certifica precisión ni diagnóstico.';summary=$summary;checks=$results}
 New-Item -ItemType Directory -Force .local/validation | Out-Null
 $report | ConvertTo-Json -Depth 16 | Set-Content .local/validation/rag-smoke.json
 Write-Output ('Modelo real: '+$summary.model.profile.model+'; fragmentos actuales: '+$summary.counts.chunks)
 Write-Output ('Consultas con coincidencia esperada en top 5: '+@($results | Where-Object keywordHitInTop5).Count+'/'+$cases.Count)
} finally {Pop-Location}
