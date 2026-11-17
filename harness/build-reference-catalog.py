"""Build a private, reproducible inventory from the existing corpus; never classify unseen geometry."""
from pathlib import Path
import json,hashlib,csv,html,datetime,collections,shutil
ROOT=Path(__file__).resolve().parents[1];DATA=ROOT/'.local/datasets/observaciones-v1'
OUT=ROOT/'.local/exportaciones/2026-11-02/catalogo-ejes';OUT=OUT if not (OUT/'catalogo.json').exists() else OUT.with_name('catalogo-ejes-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'));OUT.mkdir(parents=True,exist_ok=True)
annotations=DATA/'annotations.json';images=json.loads(annotations.read_text(encoding='utf-8-sig'))['images']
def norm(s):return ' '.join(str(s or '').strip().lower().split())
def pn(s):return norm(s).replace(' ','').replace('-','')
aliases={'cat':'caterpillar','sandvick':'sandvik'}
reviewPath=ROOT/'.local/references/cylinder-model-preview-review.json'
excluded=json.loads(reviewPath.read_text(encoding='utf-8')).get('excludedPreviews',{}) if reviewPath.exists() else {}
sources={}
for image in images:
 sha=image['sourceSha256'];c=image.get('mainComponentContext') or {}
 if sha not in sources:sources[sha]={'sha256':sha,'filename':image.get('sourceFilename'),'reportId':image.get('reportId'),'evaluationGroupId':image.get('evaluationGroupId'),'ot':image.get('otHeader') or image.get('otFilename'),'context':c,'images':[]}
 sources[sha]['images'].append(image)
groups={}
for source in sources.values():
 c=source['context'];brand=aliases.get(norm(c.get('component_brand')),norm(c.get('component_brand')));number=pn(c.get('part_number'))
 key=(brand+'|'+number) if number else 'unresolved|'+source['sha256']
 entry=groups.setdefault(key,{'id':hashlib.sha256(key.encode()).hexdigest()[:16],'brand':brand or None,'partNumbers':set(),'models':set(),'applications':set(),'sources':[],'shaftReferences':[],'geometryStatus':'pendiente_revision','modelId':None})
 for field,target in [('part_number','partNumbers'),('component_model','models'),('application','applications')]:
  if c.get(field):entry[target].add(c[field])
 entry['sources'].append(source)
 if brand=='caterpillar' and number=='1553653':entry.update(geometryStatus='referencia_fotografica_modelada',modelId='cat-ripper-1553653-v1')
# These notes record photos actually inspected by the agent in this task, not inferred defect labels.
curation={
 '2323':('ojo_transversal_y_espiga_roscada','Vista completa: ojo, cromado y espiga roscada visibles.',['3-1-f8545ebaf155.jpg']),
 '2325':('ojo_transversal_extremo_parcial','Ojo y tramo cromado visibles; extremo opuesto cortado por la fotografía.',['3-1-11844a27162d.jpg']),
 '2333':('ojo_transversal_extremo_parcial','Ojo con toma de engrase y cromado visibles; extremo opuesto parcial.',['3-1-a47ccc197ab6.jpg']),
 '2328':('detalle_ojo_sin_vista_completa','Se comprobó el alojamiento del ojo; falta una vista completa para fijar proporciones.',['3-1-3699ae651ae5.jpg','3-2-81b3e195b0e6.jpg']),
 '2349':('cromado_sin_extremos','Sólo superficie cromada en las fotos revisadas; tipo de extremo no determinado.',['2-3-d11df15e0594.jpg'])
}
for path in sorted((ROOT/'.local/validation').glob('*content.json')):
 report=json.loads(path.read_text(encoding='utf-8-sig'));ot=report.get('ot');sha=report.get('sourceSha256')
 if ot not in curation or sha not in sources:continue
 shape,note,names=curation[ot];component=next((c for c in report.get('componentesEvaluados',[]) if c.get('tipo')=='Vástago'),None)
 if not component:continue
 ref={'sourceSha256':sha,'componentId':component['id'],'topology':shape,'note':note,'review':'forma_visible_revisada_no_CAD','photos':[]}
 for photo in component['fotos']:
  if photo['nombre'] not in names:continue
  mapping=next((m for m in report.get('sourcePhotoMappings',[]) if m.get('photoId')==photo['id']),None)
  if mapping:ref['photos'].append({'photoId':photo['id'],'filename':photo['nombre'],'page':mapping['page'],'imageSha256':mapping['imageSha256'],'datasetPath':mapping['sourcePath']})
 if not ref['photos']:continue
 for entry in groups.values():
  if any(s['sha256']==sha for s in entry['sources']):entry['shaftReferences'].append(ref)
entries=[];photos=OUT/'photos';photos.mkdir(exist_ok=True)
for entry in groups.values():
 entry={**entry,**{k:sorted(entry[k]) for k in ['partNumbers','models','applications']}}
 candidates=[p for ref in entry['shaftReferences'] for p in ref['photos']]
 if not candidates:
  for source in entry['sources']:
   image=next((i for i in source['images'] if i.get('imageSha256') not in excluded and i.get('datasetPath') and i.get('width',0)>=300 and i.get('height',0)>=250),None)
   if image:candidates.append({'filename':Path(image['datasetPath']).name,'page':image['sourcePage'],'imageSha256':image['imageSha256'],'datasetPath':image['datasetPath'],'review':'candidata_documental_no_mapeada_a_vastago'});break
 entry['preview']=None
 if candidates:
  p=candidates[0];source=(DATA/p['datasetPath']).resolve()
  if source.is_relative_to(DATA.resolve()) and source.is_file():
   digest=hashlib.sha256(source.read_bytes()).hexdigest()
   if digest!=p['imageSha256']:raise ValueError('Image hash mismatch')
   name=digest+source.suffix;target=photos/name
   if not target.exists():shutil.copyfile(source,target)
   entry['preview']={'path':'photos/'+name,'sha256':digest,'review':'forma_visible_revisada' if entry['shaftReferences'] else 'candidata_documental'}
 entry['documentCount']=len(entry['sources']);entry['evaluationGroupCount']=len(set(s['evaluationGroupId'] for s in entry['sources']))
 entry['sources']=[{k:v for k,v in s.items() if k!='images'} for s in entry['sources']]
 entries.append(entry)
entries.sort(key=lambda e:(-e['evaluationGroupCount'],e['brand'] or '',','.join(e['partNumbers'])))
manifest={'schemaVersion':1,'builtAt':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-5))).isoformat(),'source':'existing_observaciones_v1_corpus','inputSha256':hashlib.sha256(annotations.read_bytes()).hexdigest(),'previewExclusions':excluded,'counts':{'documents':len(sources),'evaluationGroups':len(set(s['evaluationGroupId'] for s in sources.values())),'identityGroups':len(entries),'withPartNumber':sum(bool(e['partNumbers']) for e in entries),'renderableReferences':sum(bool(e['modelId']) for e in entries),'shaftReferencesReviewed':sum(len(e['shaftReferences']) for e in entries)},'limits':['Documentos agrupados por fabricante normalizado y conjunto; sin número quedan separados.','Frecuencia documental no acredita frecuencia del mercado.','Las miniaturas sin revisión son candidatas de documento, no fotos verificadas de un eje.','Modelo3D únicamente en la referencia explícita; otros conjuntos siguen genéricos.'],'entries':entries}
(OUT/'catalogo.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
with (OUT/'catalogo.csv').open('w',encoding='utf-8-sig',newline='') as f:
 writer=csv.writer(f);writer.writerow(['id','fabricante','conjunto','modelos','aplicaciones','documentos','grupos_evaluacion','geometria','modelo_3d','referencias_vastago_revisadas'])
 for e in entries:writer.writerow([e['id'],e['brand'],' | '.join(e['partNumbers']),' | '.join(e['models']),' | '.join(e['applications']),e['documentCount'],e['evaluationGroupCount'],e['geometryStatus'],e['modelId'],len(e['shaftReferences'])])
esc=lambda v:html.escape(str(v or 'Sin identificar'),quote=True)
cards=[]
for e in entries:
 title=esc(e['brand']);pnlabel=esc(' / '.join(e['partNumbers']));model=esc(' / '.join(e['models']));app=esc(' / '.join(e['applications']));img=e['preview'];reviewed=bool(e['shaftReferences'])
 image=('<img loading="lazy" src="'+esc(img['path'])+'" alt="Referencia del documento"><span class="photo-label">'+('Vástago revisado' if reviewed else 'Imagen candidata · revisar pieza')+'</span>') if img else '<div class="no-photo">Sin imagen vinculada</div>'
 notes=''.join('<p>'+esc(ref['note'])+'</p>' for ref in e['shaftReferences'])
 source=''.join('<li>OT '+esc(s['ot'])+' · '+esc(s['filename'])+'</li>' for s in e['sources'])
 status='Modelo referencial disponible' if e['modelId'] else 'Geometría pendiente'
 cards.append('<article data-search="'+esc(' '.join([e['brand'] or '',*e['partNumbers'],*e['models'],*e['applications'],*[str(s['ot']) for s in e['sources']]]).lower())+'"><div class="photo">'+image+'</div><div class="content"><span class="status">'+status+'</span><h2>'+title+' · '+pnlabel+'</h2><p>'+model+' · '+app+'</p>'+notes+'<details><summary>'+str(e['documentCount'])+' fuente(s) · ver procedencia</summary><ul>'+source+'</ul></details></div></article>')
page='''<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HPI · Referencias de ejes y conjuntos</title><style>*{box-sizing:border-box}body{font:14px system-ui;margin:0;background:#f3f7f8;color:#21434e}main{max-width:1400px;margin:auto;padding:28px}header{display:flex;gap:24px;align-items:center;justify-content:space-between;flex-wrap:wrap}h1{font-size:28px;margin:0 0 6px}header p{margin:0;color:#5e7881}a{color:#006d80}nav{display:flex;gap:16px}input{width:100%;padding:14px 18px;border:1px solid #bfd5dc;border-radius:12px;font:inherit;background:white;margin:22px 0}input:focus{outline:2px solid #008196;outline-offset:2px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}article{background:white;border:1px solid #dce6e9;border-radius:16px;overflow:hidden}.photo{height:210px;background:#edf2f3;position:relative}.photo img{width:100%;height:100%;object-fit:contain}.photo-label{position:absolute;bottom:0;left:0;background:#fffE;padding:5px 10px;font-size:11px}.content{padding:20px}.content h2{font-size:17px;line-height:1.4;margin:12px 0}.content p{font-size:12px;line-height:1.6}.status{font-size:10px;border:1px solid #bdd5dd;border-radius:20px;padding:4px 9px;color:#486670}.no-photo{padding:60px;text-align:center;color:#6d858d}details{font-size:11px;margin-top:16px;overflow-wrap:anywhere}summary{cursor:pointer}li{margin:8px 0}footer{margin-top:28px;font-size:12px;color:#647e87}article[hidden]{display:none}@media(max-width:500px){main{padding:18px}.grid{grid-template-columns:1fr}h1{font-size:23px}}</style><main><header><div><h1>Referencias de ejes y conjuntos</h1><p>Inventario privado del corpus HPI · fotos originales y revisión de forma</p></div><nav><a href="/scene-qa.html">Volver al informe</a><a href="catalogo.json" download>JSON</a><a href="catalogo.csv" download>CSV</a></nav></header><input type="search" aria-label="Buscar fabricante, conjunto, modelo u OT" placeholder="Buscar fabricante, conjunto, modelo u OT"><p id="count"></p><div class="grid">CARDS</div><footer>COUNTS. Referencias esquemáticas; no acredita CAD, medidas de fabricación, tolerancias ni daños. El catálogo de los demás clientes permanece fuera del informe compartido.</footer></main><script>const input=document.querySelector('input'),cards=[...document.querySelectorAll('article')],count=document.getElementById('count');function filter(){const q=input.value.trim().toLowerCase();let n=0;for(const card of cards){card.hidden=!card.dataset.search.includes(q);if(!card.hidden)n++;}count.textContent=n+(n===1?' conjunto':' conjuntos');}input.addEventListener('input',filter);filter();</script></html>'''
page=page.replace('CARDS',''.join(cards)).replace('COUNTS',f"{len(sources)} documentos · {len(entries)} grupos de identificación · {manifest['counts']['shaftReferencesReviewed']} referencias visuales de vástago revisadas")
(OUT/'index.html').write_text(page,encoding='utf-8')
print(json.dumps(manifest['counts'],ensure_ascii=False))
