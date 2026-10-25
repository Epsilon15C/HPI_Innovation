"""Mismas entradas sintéticas, perfil explícito; los esperados no se envían al modelo."""
import sys,json,time,argparse
sys.path.insert(0,'/app/processor')
from process import infer,PROFILE,batches
from pathlib import Path
cases=json.loads(Path('/evidence/model-comparison-inputs.json').read_text())['cases'];results=[]
parser=argparse.ArgumentParser();parser.add_argument('case',nargs='?');parser.add_argument('--rebatch',action='store_true');args=parser.parse_args()
if args.case:
    cases=[case for case in cases if args.case in case['name']]
    if not cases:raise ValueError('No hay casos con el filtro solicitado')
cases.sort(key=lambda case:0 if 'negación' in case['name'] else 1)
for number,case in enumerate(cases):
    started=time.monotonic()
    try:
        batch=next(batches(case['segments'])) if args.rebatch else case['batch']
        chunk=infer(batch,case['context'],number)
        result={'name':case['name'],'elapsedMs':round((time.monotonic()-started)*1000),'chunk':chunk}
    except Exception as error:result={'name':case['name'],'elapsedMs':round((time.monotonic()-started)*1000),'error':str(error)}
    results.append(result);print(json.dumps({'event':'case_result',**result},ensure_ascii=False),flush=True)
print(json.dumps({'event':'comparison_result','profile':PROFILE,'synthetic':True,'results':results},ensure_ascii=False),flush=True)
