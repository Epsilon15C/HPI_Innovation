"""Mismas entradas sintéticas, perfil explícito; los esperados no se envían al modelo."""
import sys,json,time
sys.path.insert(0,'/app/processor')
from process import infer,PROFILE
from pathlib import Path
cases=json.loads(Path('/evidence/model-comparison-inputs.json').read_text())['cases'];results=[]
for number,case in enumerate(cases):
    started=time.monotonic()
    try:
        chunk=infer(case['batch'],case['context'],number)
        result={'name':case['name'],'elapsedMs':round((time.monotonic()-started)*1000),'chunk':chunk}
    except Exception as error:result={'name':case['name'],'elapsedMs':round((time.monotonic()-started)*1000),'error':str(error)}
    results.append(result);print(json.dumps({'event':'case_result',**result},ensure_ascii=False),flush=True)
print(json.dumps({'event':'comparison_result','profile':PROFILE,'synthetic':True,'results':results},ensure_ascii=False),flush=True)
