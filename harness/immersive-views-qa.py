"""Run one owned build/test tree with a 352MiB job limit and one CPU."""
import ctypes as c,ctypes.wintypes as w,subprocess,os,sys,time,json,pathlib
root=pathlib.Path(__file__).resolve().parents[1];out=root/'.local/exportaciones/2026-11-02/vistas-inmersivas'
mode,stage=sys.argv[1:3];receipt=out/(mode+'-'+stage+'-resources.json')
if receipt.exists():raise SystemExit('Preserve existing receipt')
class IO(c.Structure):_fields_=[(v,c.c_ulonglong) for v in ['r','w','o','rb','wb','ob']]
class Basic(c.Structure):_fields_=[('p',c.c_longlong),('j',c.c_longlong),('flags',w.DWORD),('min',c.c_size_t),('max',c.c_size_t),('active',w.DWORD),('affinity',c.c_size_t),('priority',w.DWORD),('scheduling',w.DWORD)]
class Extended(c.Structure):_fields_=[('basic',Basic),('io',IO),('process',c.c_size_t),('job',c.c_size_t),('peakprocess',c.c_size_t),('peakjob',c.c_size_t)]
k=c.WinDLL('kernel32',use_last_error=True);nt=c.WinDLL('ntdll')
k.CreateJobObjectW.argtypes=[c.c_void_p,w.LPCWSTR];k.CreateJobObjectW.restype=w.HANDLE
k.SetInformationJobObject.argtypes=[w.HANDLE,c.c_int,c.c_void_p,w.DWORD]
k.AssignProcessToJobObject.argtypes=[w.HANDLE,w.HANDLE]
k.QueryInformationJobObject.argtypes=[w.HANDLE,c.c_int,c.c_void_p,w.DWORD,c.c_void_p]
k.CloseHandle.argtypes=[w.HANDLE];k.SetProcessAffinityMask.argtypes=[w.HANDLE,c.c_size_t]
nt.NtResumeProcess.argtypes=[w.HANDLE]
job=k.CreateJobObjectW(None,None);limits=Extended();limits.basic.flags=0x2000|0x200;limits.job=352*1024*1024
if not k.SetInformationJobObject(job,9,c.byref(limits),c.sizeof(limits)):raise c.WinError(c.get_last_error())
flags=['--max-old-space-size=192','--max-semi-space-size=4'];env=dict(os.environ,NODE_OPTIONS=' '.join(flags),UV_THREADPOOL_SIZE='1',GOMAXPROCS='1',GOMEMLIMIT='96MiB')
command=[r'E:\nodejs\node.exe',*flags,'harness/immersive-views-pg-bundle.mjs' if mode=='pgbuild' else 'harness/immersive-views-types.mjs' if mode=='types' else 'harness/immersive-views-test.mjs' if mode=='test' else 'harness/immersive-views-bundle.mjs',stage]
record={'command':command,'cpu_limit':1,'job_limit_bytes':limits.job,'supervisor_pid':os.getpid(),'status':'starting','browser_validation':False};receipt.write_text(json.dumps(record),encoding='utf-8')
proc=None;started=time.monotonic()
try:
 with (out/(mode+'-'+stage+'.log')).open('w',encoding='utf-8') as log:
  proc=subprocess.Popen(command,cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,creationflags=0x4|subprocess.CREATE_NO_WINDOW)
  handle=w.HANDLE(int(proc._handle))
  if not k.AssignProcessToJobObject(job,handle):raise c.WinError(c.get_last_error())
  if not k.SetProcessAffinityMask(handle,1):raise c.WinError(c.get_last_error())
  if nt.NtResumeProcess(handle)!=0:raise RuntimeError('Could not resume owned child')
  code=proc.wait(timeout=180)
 record.update(status='completed',child_exit_code=code)
except BaseException as e:
 record.update(status='failed',error=str(e));code=2
finally:
 peaks=Extended();k.QueryInformationJobObject(job,9,c.byref(peaks),c.sizeof(peaks),None);record.update(peak_job_private_bytes=peaks.peakjob,elapsed_seconds=round(time.monotonic()-started,3))
 k.CloseHandle(job);record['job_closed']=True
 receipt.write_text(json.dumps(record,indent=2),encoding='utf-8')
print(json.dumps(record));print((out/(mode+'-'+stage+'.log')).read_text(encoding='utf-8')[-5000:]);sys.exit(code)
