"""Prepare private source artwork; TypeScript handles all live report composition.

Requires the original PDF, verified private Evaluation JSON and Poppler/Pillow.
Never writes into the source PDF or packages private material in a Docker layer.
"""
import argparse, hashlib, json, subprocess
from pathlib import Path
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parent.parent
def prepare(content_path: Path):
    geometry=json.loads((ROOT/'shared/hpi-report-template.json').read_text(encoding='utf-8'))
    output=ROOT/'.local/data/original-preview'
    output.mkdir(parents=True,exist_ok=True)
    source=ROOT/'.local/data/originals'/f"{geometry['sourceSha256']}.pdf"
    assert hashlib.sha256(source.read_bytes()).hexdigest()==geometry['sourceSha256']
    subprocess.run(['pdftoppm','-scale-to','2000','-png',str(source),str(output/'source')],check=True)
    pages=[Image.open(output/f'source-{i}.png').convert('RGB') for i in range(1,7)]
    w,h=geometry['width'],geometry['height']
    def pixels(rect):
        x,y,rw,rh=rect
        return tuple(round(v) for v in [x*pages[0].width/w,y*pages[0].height/h,(x+rw)*pages[0].width/w,(y+rh)*pages[0].height/h])
    def crop(page,rect,name):pages[page-1].crop(pixels(rect)).save(output/f'{name}.png')
    crop(1,[0,0,w,86],'header')
    crop(1,[0,766,w,h-766],'footer')
    crop(1,[108,158,177,60],'signature-left')
    crop(1,[390,158,185,60],'signature-right')
    for name,rect in [('camisa',[53,125,288,77]),('vastago',[50,311,292,70]),('tapa',[45,493,211,115]),('piston',[320,493,220,118])]:crop(5,rect,'diagram-'+name)
    cover=pages[0].copy();draw=ImageDraw.Draw(cover)
    for field in geometry['coverFields']:draw.rectangle(pixels(field['rect']),fill='white')
    for rect in [[108,158,177,60],[390,158,185,60],[67.3,438.75,474.35,255.75],[220,722,190,18]]:draw.rectangle(pixels(rect),fill='white')
    cover.save(output/'cover.png')
    dimensions=pages[4].copy();draw=ImageDraw.Draw(dimensions)
    for field in geometry['dimensionFields']:draw.rectangle(pixels(field['rect']),fill='white')
    dimensions.save(output/'dimensions.png')
    content=json.loads(content_path.read_text(encoding='utf-8-sig'))
    content['sourceDocument']={'id':content['sourceId'],'sha256':geometry['sourceSha256'],'filename':content['sourceFilename']}
    content['recepcionComentario']='Componente llega a HPI.'
    url='/api/local/report-template/ot2321/assets/'
    def photo(page,rect,name):
        crop(page,rect,name)
        return {'id':name,'nombre':f'Fuente OT 2321 · página {page}','dataUrl':url+name+'.png'}
    content['recepcionFoto']=photo(1,[67.3,438.75,474.35,255.75],'arrival')
    boxes=[(2,[[18.9,126,272.7,189],[303.3,125.9,271.5,189.2],[20,322.7,270.5,181.6],[302.5,321.2,273.4,184.9]]),(3,[[19.9,113,264.7,126.8],[297.6,112,275.7,129.5],[21.2,248.3,262.8,130.9],[296.1,247.8,278.4,132]]),(3,[[20.6,512.6,272.3,149.2],[303.7,512.4,270.6,149.9]]),(4,[[38.9,114,234.1,214],[322.6,110.1,227.8,221.5]])]
    for index,(page,rects) in enumerate(boxes):
        content['componentesEvaluados'][index]['fotos']=[photo(page,rect,f'component-{index}-photo-{i}') for i,rect in enumerate(rects)]
    manifest={'schemaVersion':1,'template':geometry['id'],'sourceSha256':geometry['sourceSha256'],'originalPageCount':6,'content':content,'assetsBase':url,'sourceImmutable':True}
    (output/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    hashes={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in output.glob('*.png')}
    (output/'asset-hashes.json').write_text(json.dumps(hashes,indent=2),encoding='utf-8')
    print(json.dumps({'pages':6,'photos':1+sum(len(c['fotos']) for c in content['componentesEvaluados']),'assets':len(hashes),'sourceUnchanged':hashlib.sha256(source.read_bytes()).hexdigest()==geometry['sourceSha256']}))
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--content',type=Path,required=True);prepare(parser.parse_args().content)
