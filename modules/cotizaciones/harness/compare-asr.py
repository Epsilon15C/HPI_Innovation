import json, os, resource, sys, time
from pathlib import Path
sys.path.insert(0,'/app/processor')
from process import audio_segments
results=[]
for name in sys.argv[1:] or ['small','medium']:
    os.environ['ASR_MODEL_PATH']='/models/faster-whisper-'+name
    os.environ['ASR_MODEL_NAME']='dropbox-dash/faster-whisper-large-v3-turbo' if name=='turbo' else 'Systran/faster-whisper-'+name
    started=time.monotonic();segments=audio_segments(Path('/evidence/fixtures/voice.wav'),'es')
    results.append({'model':name,'elapsedMs':round((time.monotonic()-started)*1000),'peakRssKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'segments':segments})
print(json.dumps({'event':'asr_comparison','syntheticSpeech':True,'reference':Path('/evidence/fixtures/voice-reference.txt').read_text(),'results':results},ensure_ascii=False))
