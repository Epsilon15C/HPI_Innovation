"""Private offline pool. Prepare -> shared TypeScript renderer -> publish.

Python handles decoding/encoding only. Filters run in render-inspection-pool.ts.
Selection is manual; page text is context, never a photo-level damage label.
"""
import argparse, copy, csv, hashlib, io, json, math, os, re, time
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

ROOT=Path(__file__).resolve().parents[1]
sha=lambda data:hashlib.sha256(data).hexdigest()
encode=lambda obj:(json.dumps(obj,ensure_ascii=False,indent=2,sort_keys=True)+'\n').encode('utf-8')

def contained(root, relative):
    path=(root/relative).resolve()
    if not path.is_relative_to(root.resolve()):raise ValueError('Ruta fuera de datos privados')
    return path

def resolve_cases(sources, selections, data):
    result=[];seen=set();ids=set();verified=set()
    for raw in selections:
        item=copy.deepcopy(raw)
        if not re.fullmatch(r'CASO-\d{3}',item['id']) or item['id'] in ids:raise ValueError('ID de caso inválido o repetido')
        ids.add(item['id'])
        source=next((s for s in sources if s['id']==item['sourceId']),None)
        evidence=next((e for e in source['evidence'] if e['id']==item['evidenceId']),None) if source else None
        if not evidence:raise ValueError('Procedencia desconocida')
        if source['sha256']!=item['sourceSha256'] or evidence['sha256']!=item['imageSha256']:raise ValueError('SHA-256 de selección diferente')
        if evidence['sha256'] in seen:raise ValueError('Fotografía repetida')
        seen.add(evidence['sha256'])
        image=contained(data,evidence['path'])
        if sha(image.read_bytes())!=evidence['sha256']:raise ValueError('SHA-256 de imagen diferente')
        if source['sha256'] not in verified:
            if sha(contained(data,'originals/'+source['sha256']+'.pdf').read_bytes())!=source['sha256']:raise ValueError('SHA-256 de fuente diferente')
            verified.add(source['sha256'])
        recipe=item['recipe'];roi=recipe.get('roi',{})
        if (not all(isinstance(roi.get(k),(int,float)) and math.isfinite(roi[k]) for k in ['x','y','width','height'])
            or min(roi['x'],roi['y'])<0 or min(roi['width'],roi['height'])<=0 or roi['x']+roi['width']>1.00000001 or roi['y']+roi['height']>1.00000001):raise ValueError('Zona inválida')
        if recipe.get('source',{}).get('id')!=evidence['id'] or recipe['source'].get('rotation',0) not in [0,90,180,270]:raise ValueError('Procedencia/orientación de receta diferente')
        if not all(item.get(k) for k in ['group','title','visibleNote','limitation']):raise ValueError('Falta revisión visual')
        page=next((p for p in source['pages'] if p['page']==evidence['page']),None)
        if not page:raise ValueError('Procedencia de página ausente')
        item.update(source={'id':source['id'],'filename':source['filename'],'sha256':source['sha256'],'ot':source['report']['ot'],'page':evidence['page']},
                    photo=copy.deepcopy(evidence),pageContext={'text':page['text'],'scope':'página completa; no atribuido automáticamente a esta fotografía'},
                    reviewStatus='pendiente_revision_tecnica',diagnosis=None)
        result.append(item)
    return result

def atomic(path, payload):
    path.parent.mkdir(parents=True,exist_ok=True);tmp=path.with_name(path.name+'.tmp');tmp.write_bytes(payload)
    for attempt in range(5):
        try:os.replace(tmp,path);return
        except PermissionError:
            if attempt==4:raise
            time.sleep(.15)

def image_bytes(image, fmt='PNG'):
    out=io.BytesIO();image.save(out,format=fmt,**({'quality':92,'subsampling':0} if fmt=='JPEG' else {}));return out.getvalue()

def orient(path,rotation):
    with Image.open(path) as original:
        result=ImageOps.exif_transpose(original).convert('RGBA')
    if rotation:result=result.transpose({90:Image.Transpose.ROTATE_270,180:Image.Transpose.ROTATE_180,270:Image.Transpose.ROTATE_90}[rotation])
    scale=min(1,1600/max(result.size))
    dims=tuple(max(1,math.floor(n*scale+.5)) for n in result.size)
    if dims!=result.size:result=result.resize(dims,Image.Resampling.LANCZOS)
    return result

def prepare(data,selection,work):
    sources=json.loads((data/'seed.json').read_text(encoding='utf-8'))['sources']
    cases=resolve_cases(sources,json.loads(selection.read_text(encoding='utf-8')),data)
    jobs=[]
    for item in cases:
        folder=work/item['id'];folder.mkdir(parents=True,exist_ok=True)
        oriented=orient(contained(data,item['photo']['path']),item['recipe']['source'].get('rotation',0))
        if item['photo']['width']*item['photo']['height']>16_000_000:raise ValueError('Fotografía mayor de 16 MP')
        atomic(folder/'input.rgba',oriented.tobytes());atomic(folder/'oriented.png',image_bytes(oriented))
        item['analysis']={'width':oriented.width,'height':oriented.height,'rotation':item['recipe']['source'].get('rotation',0)}
        jobs.append(dict(id=item['id'],width=oriented.width,height=oriented.height,recipe=item['recipe']))
    atomic(work/'resolved.json',encode(cases));atomic(work/'job.json',encode(jobs))
    print(json.dumps({'prepared':len(cases),'reports':len(set(x['sourceId'] for x in cases)),'job':str(work/'job.json')}))

def finish(data,selection,work,output):
    # Recheck source bytes and curation after the renderer, before publication.
    current=resolve_cases(json.loads((data/'seed.json').read_text(encoding='utf-8'))['sources'],json.loads(selection.read_text(encoding='utf-8')),data)
    cases=json.loads((work/'resolved.json').read_text(encoding='utf-8'))
    if [{k:v for k,v in c.items() if k!='analysis'} for c in cases]!=current:raise ValueError('La selección cambió durante el proceso')
    rendered=json.loads((work/'rendered.json').read_text(encoding='utf-8'))
    if sorted(r['id'] for r in rendered)!=sorted(c['id'] for c in cases):raise ValueError('Render incompleto')
    for item in cases:
        cid=item['id'];folder=output/cid;job=next(r for r in rendered if r['id']==cid);w,h=job['width'],job['height']
        original=contained(data,item['photo']['path']).read_bytes();ext='png' if item['photo']['mime']=='image/png' else 'jpg'
        files={'original.'+ext:original,'recipe.json':encode(item['recipe'])}
        panels={}
        for name in ['zone','detail']:
            raw=(work/cid/(name+'.rgba')).read_bytes()
            if len(raw)!=w*h*4 or sha(raw)!=job['pixelSha256'][name]:raise ValueError('Render alterado')
            panels[name]=Image.frombytes('RGBA',(w,h),raw).convert('RGB');files[name+'.png']=image_bytes(panels[name])
        overview=Image.open(work/cid/'oriented.png').convert('RGB');r=item['recipe']['roi'];draw=ImageDraw.Draw(overview)
        draw.rectangle((int(r['x']*overview.width),int(r['y']*overview.height),int((r['x']+r['width'])*overview.width)-1,int((r['y']+r['height'])*overview.height)-1),outline='#F2AB26',width=max(2,overview.width//200))
        files['overview.jpg']=image_bytes(overview,'JPEG')
        comparison=Image.new('RGB',(1200,390),'#F4F7F7');d=ImageDraw.Draw(comparison)
        for ix,(label,im) in enumerate([('Original / zona',overview),('Zona sin filtro',panels['zone']),('Detalle',panels['detail'])]):
            thumb=im.copy();thumb.thumbnail((380,325));comparison.paste(thumb,(ix*400+(400-thumb.width)//2,40+(325-thumb.height)//2));d.text((ix*400+12,12),label,fill='#145B68')
        d.text((12,373),f'{cid} | OT {item["source"]["ot"]} | p. {item["source"]["page"]} | revision tecnica pendiente',fill='#173C44')
        files['comparison.jpg']=image_bytes(comparison,'JPEG')
        item['features']=job['features']
        item['output']={'width':w,'height':h,'pixelSha256':job['pixelSha256'],'files':{name:{'path':cid+'/'+name,'sha256':sha(payload),'bytes':len(payload)} for name,payload in files.items()}}
        for name,payload in files.items():atomic(folder/name,payload)
    kernels={name:sha((ROOT/name).read_bytes()) for name in ['shared/photo-inspection.ts','shared/localized-photo.ts','shared/photo-suggestions.ts','harness/render-inspection-pool.ts','harness/build_inspection_pool.py','harness/inspection-pool-gallery.html']}
    manifest={'schemaVersion':1,'builder':'inspection-pool-v1','selectionSha256':sha(selection.read_bytes()),'kernelSha256':kernels,'counts':{'cases':len(cases),'distinctPhotos':len(set(x['photo']['sha256'] for x in cases)),'reports':len(set(x['sourceId'] for x in cases))},'limits':'Zonas manuales y rasgos visuales. Sin diagnostico automatico ni etiquetas tecnicas confirmadas.','cases':cases}
    atomic(output/'cases.jsonl',b''.join((json.dumps(c,ensure_ascii=False,sort_keys=True)+'\n').encode('utf-8') for c in cases))
    csvout=io.StringIO(newline='');writer=csv.writer(csvout);writer.writerow(['id','ot','page','source_sha256','image_sha256','group','title','tools','rotation','roi','review_status','diagnosis'])
    for c in cases:writer.writerow([c['id'],c['source']['ot'],c['source']['page'],c['sourceSha256'],c['imageSha256'],c['group'],c['title'],'+'.join(x['tool'] for x in c['recipe']['steps']),c['analysis']['rotation'],json.dumps(c['recipe']['roi'],sort_keys=True),c['reviewStatus'],''])
    atomic(output/'cases.csv',csvout.getvalue().encode('utf-8-sig'))
    template=(ROOT/'harness/inspection-pool-gallery.html').read_text(encoding='utf-8')
    logo=(ROOT/'brand/hpi-logo.png').read_bytes()
    import base64
    atomic(output/'gallery.html',template.replace('__HPI_LOGO__','data:image/png;base64,'+base64.b64encode(logo).decode()).encode('utf-8'))
    suggestions={'version':1,'selectionSha256':manifest['selectionSha256'],'cases':[{'id':c['id'],'ot':c['source']['ot'],'page':c['source']['page'],'group':c['group'],'utility':c['visualReview']['utility'],'whole':c['features']['whole'],'zone':c['features']['zone'],'recipe':{k:v for k,v in c['recipe'].items() if k not in ['source','roi']}} for c in cases]}
    atomic(output/'suggestions.json',encode(suggestions))
    atomic(output/'manifest.json',encode(manifest)) # Commit marker: publish manifest last.
    print(json.dumps({**manifest['counts'],'folder':str(output),'manifestSha256':sha(encode(manifest))}))

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('phase',choices=['prepare','finish']);p.add_argument('--data',type=Path,default=ROOT/'.local/data');p.add_argument('--selection',type=Path,required=True);p.add_argument('--work',type=Path,required=True);p.add_argument('--output',type=Path,default=ROOT/'.local/data/inspection-cases/v1');a=p.parse_args()
    for path in [a.work,a.output]:
        if not path.resolve().is_relative_to((ROOT/'.local').resolve()):raise ValueError('Escribir sólo dentro de .local')
    if a.phase=='prepare':prepare(a.data.resolve(),a.selection.resolve(),a.work.resolve())
    else:finish(a.data.resolve(),a.selection.resolve(),a.work.resolve(),a.output.resolve())
