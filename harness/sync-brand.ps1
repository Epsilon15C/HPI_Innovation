param([string]$Source = (Join-Path $PSScriptRoot '../../../../compartido/marca'))
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$logo=Join-Path $root 'brand/hpi-logo.png'
$shared=Join-Path $Source 'hpi-logo.png'
if(Test-Path -LiteralPath $shared){
  Copy-Item -LiteralPath $shared -Destination $logo
  if((Get-FileHash -LiteralPath $shared).Hash -ne (Get-FileHash -LiteralPath $logo).Hash){throw 'Logo distinto de la fuente'}
}
if(!(Test-Path -LiteralPath $logo)){throw 'Falta el logo original HPI'}
Write-Output ('Logo HPI comprobado: '+(Get-FileHash -LiteralPath $logo).Hash)
