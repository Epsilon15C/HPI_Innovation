param([ValidatePattern('^[0-9]{1,12}$')][string]$OT='2321')
$ErrorActionPreference='Stop'
$repo=Split-Path $PSScriptRoot -Parent
$inbox=Join-Path $repo 'entrada-proveedores'
$order=Join-Path $inbox "OT-$OT"
foreach($name in @('Textos','Imagenes','Documentos')){
 New-Item -ItemType Directory -Force -Path (Join-Path $order $name) | Out-Null
}
$template=Join-Path $order 'Textos/PEGAR-RESPUESTA.txt'
if(-not(Test-Path -LiteralPath $template)){
 @"
PLANTILLA VACIA: NO ES UNA OFERTA RECIBIDA
OT: $OT
Proveedor:
Fecha de respuesta (si consta):
Informe o requerimiento / version / fila:
Numero de parte solicitado:
Numero de parte ofrecido (si consta):
Archivos de imagen o documento relacionados:

PEGAR AQUI EL TEXTO ORIGINAL COMPLETO:


NOTAS PROPIAS (separadas del texto original):

Conservar moneda, unidad, IGV, cantidad, plazo y condiciones tal como llegaron.
Si faltan datos, dejarlos vacios. Copiar aqui no importa ni envia una oferta.
"@ | Set-Content -LiteralPath $template -Encoding utf8
}
Write-Output $order
