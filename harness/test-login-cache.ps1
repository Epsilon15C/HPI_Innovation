$ErrorActionPreference='Stop'
foreach($path in @('/','/ingreso/')){
 $response=Invoke-WebRequest -Uri ('http://127.0.0.1:5183'+$path) -TimeoutSec 15
 if($response.Content -notmatch 'Acceso de trabajadores'){throw "No se mostró el acceso anónimo en $path"}
 if(($response.Headers['Cache-Control'] -join ',') -notmatch 'no-store'){throw "El acceso anónimo puede reutilizarse desde caché: falta no-store en $path"}
 Write-Output "Acceso anónimo sin caché comprobado: $path"
}
