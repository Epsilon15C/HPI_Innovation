param()
$ErrorActionPreference='Stop'
$hpiModule=Split-Path $PSScriptRoot -Parent
$hpiTarget=Join-Path $hpiModule '.local/models/faster-whisper-turbo'
New-Item -ItemType Directory -Force -Path $hpiTarget | Out-Null
$hpiRepo='dropbox-dash/faster-whisper-large-v3-turbo'
$hpiRevision='0a363e9161cbc7ed1431c9597a8ceaf0c4f78fcf'
$hpiWeightsHash='e76620f83d5f5b69efd3d87e3dc180c1bd21df9fbebacfd4335e5e1efcc018da'
foreach($hpiFile in @('config.json','preprocessor_config.json','tokenizer.json','vocabulary.json','model.bin')){
  $hpiDestination=Join-Path $hpiTarget $hpiFile
  if(Test-Path -LiteralPath $hpiDestination){
    if($hpiFile -ne 'model.bin' -or (Get-FileHash -LiteralPath $hpiDestination -Algorithm SHA256).Hash.ToLowerInvariant() -eq $hpiWeightsHash){continue}
    throw 'Los pesos existentes no coinciden; se conserva el archivo para revisar.'
  }
  $hpiPartial="$hpiDestination.partial"
  & curl.exe --fail --location --retry 3 --output $hpiPartial "https://huggingface.co/$hpiRepo/resolve/$hpiRevision/$hpiFile"
  if($LASTEXITCODE -ne 0){throw "No se pudo descargar $hpiFile; parcial conservado"}
  if($hpiFile -eq 'model.bin' -and (Get-FileHash -LiteralPath $hpiPartial -Algorithm SHA256).Hash.ToLowerInvariant() -ne $hpiWeightsHash){throw 'Hash de pesos incorrecto; no se activa el archivo parcial'}
  Move-Item -LiteralPath $hpiPartial -Destination $hpiDestination
}
@{repository=$hpiRepo;revision=$hpiRevision;weightsSha256=$hpiWeightsHash;license='MIT';source='https://huggingface.co/dropbox-dash/faster-whisper-large-v3-turbo'} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $hpiTarget 'hpi-manifest.json') -Encoding utf8
Write-Host 'Candidato ASR turbo preparado. Descargar no equivale a validar su calidad ni activarlo.'
