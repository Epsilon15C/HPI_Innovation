"""Synthetic CI input only. Never load this fixture into a deployed application."""
import hashlib
import json
import uuid
from pathlib import Path

def uid(value):
    return str(uuid.uuid5(uuid.NAMESPACE_URL,'hpi-ci-synthetic:'+value))

def build_seed():
    sources,corpus=[],[]
    for index in range(43):
        code=str(2321+index)
        digest=hashlib.sha256(('synthetic-ci-'+str(index)).encode()).hexdigest()
        source_id=uid('source-'+str(index))
        body='DATOS SINTÉTICOS PARA CI; NO ES UN INFORME REAL.\nRECOMENDACIONES\n'
        body+='\n'.join('- '+text for text in [
            'Limpieza general del componente de prueba.',
            'Verificar identificación del componente de prueba.',
            'Revisar registro de medida de prueba.',
            'Documentar observación de prueba.',
            'Conservar referencia de prueba.',
            'Comprobar superficie de prueba.',
            'Registrar fotografía de prueba.',
            'Actualizar nota de prueba.',
            'Confirmar lectura de prueba.',
            'Revisar número de serie de prueba.',
            'Verificar nombre de prueba.',
            'Solicitar revisión técnica de prueba.'])
        pages=[{'page':p,'text':body if p==1 else 'Página sintética CI '+str(p)}
               for p in range(1,8 if index<28 else 7)]
        header={'ot':code,'cliente':'Cliente sintético CI '+str(index),
                'component_description':'Cilindro sintético CI '+str(index),
                'component_brand':'Caterpillar' if index==0 else 'Marca sintética CI '+str(index),
                'component_model':'Modelo sintético CI '+str(index)}
        content={'title':'Fixture CI '+code,'reportType':'evaluacion','chart':'ninguno','header':header,
                 'components':[{'id':uid('component-'+code),'name':'Camisa sintética','observation':'',
                    'recommendation':'','plannedWork':'','completedWork':'','measurements':[],'photos':[]}],
                 'conclusions':'','notes':'SINTÉTICO · sólo CI; no usar como informe real.'}
        sources.append({'id':source_id,'sha256':digest,'filename':'ci-synthetic-'+code+'.pdf',
            'metadata':{'evaluation_date':'2026-10-19','synthetic':True},'pages':pages,'evidence':[],
            'report':{'id':uid('report-'+code),'ot':code,'content':content}})
        corpus.append({'id':uid('chunk-'+code),'source_id':source_id,'page':1,'category':'comentarios_recomendaciones',
            'payload':{'schemaVersion':1,'sourceSha256':digest,'heading':'RECOMENDACIONES','text':body,
                'startOffset':0,'endOffset':len(body),'reviewStatus':'pendiente_revision','extractor':'ci-synthetic-v1'}})
    return {'schemaVersion':1,'sources':sources,'corpus':corpus}

def prepare(root=None):
    root=(root or Path(__file__).resolve().parents[2]/'.local/ci-fixture').resolve()
    if root.name!='ci-fixture':
        raise ValueError('Use a dedicated ci-fixture directory')
    for name in ('data','auth','imports'):
        (root/name).mkdir(parents=True,exist_ok=True)
    seed=root/'data/seed.json'
    data=json.dumps(build_seed(),ensure_ascii=False,sort_keys=True).encode()
    if seed.exists() and seed.read_bytes()!=data:
        raise ValueError('Do not overwrite an unrecognized fixture')
    seed.write_bytes(data)
    override={'services':{'api':{'volumes':[
        {'type':'bind','source':str(root/'data'),'target':'/data'},
        {'type':'bind','source':str(root/'auth'),'target':'/run/hpi-auth','read_only':True},
        {'type':'bind','source':str(root/'imports'),'target':'/rag-imports','read_only':True}]}}}
    target=root/'compose.fixture.json'
    target.write_text(json.dumps(override))
    return target

if __name__=='__main__':
    print(prepare())
