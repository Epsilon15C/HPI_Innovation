"""Comparación acotada de segmentación/diccionarios, mismo original sintético."""
import json,subprocess,time
profiles=[['3',True],['6',True],['3',False],['6',False]]
results=[]
for psm,dictionaries in profiles:
    args=['tesseract','/evidence/fixtures/quote.png','stdout','-l','spa+eng','--psm',psm]
    if not dictionaries:args+=['-c','load_system_dawg=0','-c','load_freq_dawg=0']
    started=time.monotonic();result=subprocess.run(args,text=True,capture_output=True,check=True)
    results.append(dict(psm=psm,dictionaries=dictionaries,elapsedMs=round((time.monotonic()-started)*1000),text=result.stdout))
print(json.dumps(dict(synthetic=True,results=results),ensure_ascii=False))
