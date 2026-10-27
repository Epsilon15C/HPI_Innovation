"""Offline only. Build private, reproducible seed from existing EDA and PDF bytes."""
import argparse, hashlib, json, re, shutil, uuid
from pathlib import Path
from pypdf import PdfReader
from PIL import Image
from io import BytesIO

def uid(value): return str(uuid.uuid5(uuid.NAMESPACE_URL, 'hpi-local:'+value))
def sha(data): return hashlib.sha256(data).hexdigest()
def prepare(original, output):
    eda = json.loads((original/'.local/eda/eda.json').read_text(encoding='utf-8'))
    output.mkdir(parents=True,exist_ok=True)
    files = {sha(p.read_bytes()):p for p in (original/'.local/fuentes').rglob('*.pdf')}
    sources, corpus, issues = [], [], []
    for meta in eda['pdfs']:
        digest=meta['sha256']; pdf=files[digest]; source_id=uid(digest)
        pages=json.loads((original/'.local/eda'/meta['pages_file']).read_text(encoding='utf-8'))['pages']
        assert sha(pdf.read_bytes())==digest
        dest=output/'originals'/f'{digest}.pdf'; dest.parent.mkdir(exist_ok=True); shutil.copyfile(pdf,dest)
        evidence=[]
        for pn, page in enumerate(PdfReader(pdf).pages,1):
            try:
                for ix, image in enumerate(page.images):
                    raw=image.data
                    with Image.open(BytesIO(raw)) as im:
                        width,height=im.size
                        # Preserve PNG/JPEG pixels, convert unsupported PDF image encodings to PNG.
                        if im.format not in ('PNG','JPEG'):
                            buf=BytesIO(); im.save(buf,format='PNG'); raw=buf.getvalue(); ext='png'
                        else: ext='png' if im.format=='PNG' else 'jpg'
                    ih=sha(raw); relative=f'images/{digest}/{pn}-{ix}-{ih[:12]}.{ext}'
                    target=output/relative; target.parent.mkdir(parents=True,exist_ok=True); target.write_bytes(raw)
                    evidence.append(dict(id=uid(relative),source_id=source_id,page=pn,sha256=ih,path=relative,mime='image/png' if ext=='png' else 'image/jpeg',width=width,height=height,classification='pendiente_revision'))
            except Exception as exc:
                issues.append(dict(source=digest,page=pn,error=str(exc)))
        # Capture bounded, literal regions, including negations and source page. No semantic rewriting.
        for p in pages:
            text=p['text']
            pattern=r'(?im)^\s*(?:\d+[.)]?\s*)?(CONCLUSIONES|COMENTARIOS(?:\s+Y\s+RECOMENDACIONES)?|RECOMENDACIONES|MAQUINADOS(?:\s+Y\s+RECUPERACIONES)?|RECUPERACIONES|TRABAJOS\s+A\s+REALIZAR)\s*:?[ \t]*$'
            matches=list(re.finditer(pattern,text))
            for ix,m in enumerate(matches):
                category='conclusiones' if m.group(1).upper().startswith('CONCLUS') else 'maquinado_recuperaciones' if re.match(r'MAQUIN|RECUPER|TRABAJOS',m.group(1),re.I) else 'comentarios_recomendaciones'
                end=matches[ix+1].start() if ix+1<len(matches) else len(text)
                corpus.append(dict(id=uid(f'{digest}:{p["page"]}:{m.start()}'),source_id=source_id,page=p['page'],category=category,payload=dict(schemaVersion=1,sourceSha256=digest,page=p['page'],heading=m.group(1),text=text[m.start():end],startOffset=m.start(),endOffset=end,reviewStatus='pendiente_revision',extractor='literal-headings-v1',limits='Puede incluir texto de otra sección en la misma página; revisar contra PDF. No clasifica daños.')))
        fields=meta['header_fields_detected']
        ot=meta.get('ot_header') or meta.get('ot_filename') or 'POR-REVISAR-'+digest[:8]
        header={'ot':ot,'cliente':meta.get('client'),'fecha_original':meta.get('evaluation_date_raw'),'formato_origen':meta.get('form'),**fields}
        # Preselection by dimensions only: retain all assets in evidence, including PDF fragments.
        photo_refs=[dict(evidenceId=e['id'],page=e['page'],caption=f'Fuente p. {e["page"]} · sin clasificar') for e in evidence if e['width']>=200 and e['height']>=120]
        content=dict(title=f'Informe de evaluación · OT {ot}',reportType='evaluacion',chart='ninguno',header=header,components=[dict(id=uid(digest+':component'),name=fields.get('component_description') or 'Componente por revisar',observation='',recommendation='',plannedWork='',completedWork='',measurements=[],photos=photo_refs)],conclusions='',notes='Importación automática pendiente de revisión. El texto íntegro permanece en el anexo de fuente; asignar observaciones, fotos y lecturas a cada componente.')
        sources.append(dict(id=source_id,sha256=digest,filename=meta['file'],metadata=meta,pages=pages,evidence=evidence,report=dict(id=uid(digest+':report'),ot=ot,content=content)))
    result=dict(schemaVersion=1,sources=sources,corpus=corpus)
    (output/'seed.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    (output/'corpus-green-v1.json').write_text(json.dumps(dict(schemaVersion=1,status='pendiente_revision',chunks=corpus),ensure_ascii=False,indent=2),encoding='utf-8')
    manifest=dict(sources=len(sources),pages=sum(len(s['pages']) for s in sources),images=sum(len(s['evidence']) for s in sources),preselectedImages=sum(len(c['photos']) for s in sources for c in s['report']['content']['components']),chunks=len(corpus),imageErrors=issues,seedSha256=sha((output/'seed.json').read_bytes()))
    (output/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8'); print(json.dumps(manifest))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--original',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();prepare(a.original.resolve(),a.output.resolve())
