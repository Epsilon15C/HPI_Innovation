param()
$ErrorActionPreference='Stop'
$hpiModule=Split-Path $PSScriptRoot -Parent
$hpiModels=Join-Path $hpiModule '.local/models'
New-Item -ItemType Directory -Force -Path $hpiModels | Out-Null
$hpiTarget=Join-Path $hpiModels 'qwen3-4b-instruct-q4_k_m.gguf'
$hpiExpected='3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597'
if(!(Test-Path -LiteralPath $hpiTarget)){
  $hpiPartial="$hpiTarget.partial"
  & curl.exe --fail --location --retry 3 --output $hpiPartial 'https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/a06e946bb6b655725eafa393f4a9745d460374c9/Qwen3-4B-Instruct-2507-Q4_K_M.gguf'
  if($LASTEXITCODE -ne 0){throw 'Descarga Qwen incompleta; parcial conservado'}
  if((Get-FileHash -LiteralPath $hpiPartial -Algorithm SHA256).Hash.ToLowerInvariant() -ne $hpiExpected){throw 'Hash Qwen incorrecto; el parcial no se activa'}
  Move-Item -LiteralPath $hpiPartial -Destination $hpiTarget
}
if((Get-FileHash -LiteralPath $hpiTarget -Algorithm SHA256).Hash.ToLowerInvariant() -ne $hpiExpected){throw 'El GGUF existente no coincide; se conserva para revisar'}
& (Join-Path $PSScriptRoot 'preparar-asr-turbo.ps1')
Write-Host 'Modelos preparados y pesos verificados. Para arrancar: docker compose --profile intake up -d --build app llm processor'
