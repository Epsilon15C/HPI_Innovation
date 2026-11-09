$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try{
 if(!(Test-Path -LiteralPath .env)){throw 'Ejecuta primero start-local.ps1 para preparar .env'}
 $line=Get-Content .env | Where-Object {$_ -match '^HPI_RAG_ADMIN_KEY='} | Select-Object -First 1
 if($line){$ragSecret=$line.Substring('HPI_RAG_ADMIN_KEY='.Length)}else{$bytes=New-Object byte[] 24;[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes);$ragSecret=([System.BitConverter]::ToString($bytes) -replace '-').ToLower();Add-Content .env ('HPI_RAG_ADMIN_KEY='+$ragSecret) -Encoding ascii}
 if($ragSecret.Length -lt 32){throw 'La clave admin local debe tener al menos 32 caracteres'}
 New-Item -ItemType Directory -Force .local/rag/models | Out-Null
 [IO.File]::WriteAllText((Join-Path (Get-Location) '.local/rag/admin-access.txt'),"Administración RAG local: http://127.0.0.1:5183/`nClave privada:`n$ragSecret`n")
 Write-Output 'Clave de administración preparada en .local/rag/admin-access.txt. No compartir ni publicar ese archivo.'
}finally{Pop-Location}
