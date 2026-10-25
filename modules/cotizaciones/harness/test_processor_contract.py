"""Regresiones del contrato del modelo. No puntúan capacidad de OCR/ASR."""
import sys, unittest,copy,json,base64,random,io
from PIL import Image
sys.path.insert(0,'/app/processor')
from process import validate_output,cached_result,PROFILE,group_audio_segments,segment,png_preview

class EvidenceContract(unittest.TestCase):
    def row(self):
        return dict(reference='SEL-1',description='Sello de pistón',quantity_raw='2',unit_raw='und',unit_price_raw='0',currency='PEN',tax='incluido',lead_days=0,valid_until='2026-12-01',category='repuesto',segment=0,quote='SEL-1 Sello de pistón. Cantidad 2 und. Precio unitario 0 PEN.',confidence=.9)
    def bundle(self,row):return dict(document_kind='quote',rows=[row],warnings=[])
    def test_accepts_literal_zero(self):
        row=self.row();validate_output(self.bundle(row),[dict(segment=0,text=row['quote'])])
    def test_rejects_entire_line_as_reference(self):
        row=self.row();row['reference']=row['quote']
        with self.assertRaisesRegex(ValueError,'referencia'):validate_output(self.bundle(row),[dict(segment=0,text=row['quote'])])
    def test_rejects_header_only_citation(self):
        row=self.row();row['quote']='COTIZACION'
        with self.assertRaises(ValueError):validate_output(self.bundle(row),[dict(segment=0,text='COTIZACION'),dict(segment=0,text=self.row()['quote'])])
    def test_rejects_citation_from_context(self):
        row=self.row()
        with self.assertRaises(ValueError):validate_output(self.bundle(row),[dict(segment=1,text=row['quote'])])
    def test_checkpoint_reuses_only_matching_valid_call(self):
        row=self.row();payload=dict(messages=[dict(role='system',content='extract'),dict(role='user',content=row['quote'])],model='test')
        entry=dict(runId='previous-run',ordinal=3,attempt=2,payload=dict(request=payload,profile=PROFILE,response=dict(choices=[dict(finish_reason='stop',message=dict(content=json.dumps(self.bundle(row))))])))
        batch=[dict(segment=0,text=row['quote'])]
        result=cached_result([entry],payload,batch,0)
        self.assertIsNotNone(result)
        self.assertEqual(result['profile']['checkpoint']['runId'],'previous-run')
        changed=copy.deepcopy(entry);changed['payload']['profile']={**PROFILE,'prompt':'other'}
        self.assertIsNone(cached_result([changed],payload,batch,0))
        self.assertIsNone(cached_result([entry],{**payload,'model':'different'},batch,0))
        self.assertIsNone(cached_result([entry],payload,[dict(segment=0,text='otro documento')],0))
    def test_audio_groups_context_without_losing_original_utterances(self):
        a=segment('Sello de pistón.','asr',start=100,end=1200,confidence=.7,metadata={'model':'test'})
        b=segment('Precio unitario cero soles.','asr',start=1600,end=4000,confidence=.8,metadata={'model':'test'})
        groups=group_audio_segments([a,b])
        self.assertEqual(len(groups),1)
        self.assertEqual(groups[0]['text'],'Sello de pistón. Precio unitario cero soles.')
        self.assertEqual(groups[0]['startMs'],100);self.assertEqual(groups[0]['endMs'],4000)
        self.assertEqual([u['text'] for u in groups[0]['metadata']['utterances']],[a['text'],b['text']])
        self.assertEqual(groups[0]['metadata']['utterances'][1]['startMs'],1600)
        later=segment('Otra oferta.','asr',start=35000,end=37000,confidence=.8)
        self.assertEqual(len(group_audio_segments([a,b,later])),2)
    def test_photographic_preview_fits_contract_without_changing_original(self):
        original=Image.frombytes('RGB',(1600,1600),random.Random(42).randbytes(1600*1600*3))
        before=original.getpixel((0,0));encoded=png_preview(original)
        self.assertLessEqual(len(encoded),2_000_000)
        with Image.open(io.BytesIO(base64.b64decode(encoded))) as preview:
            self.assertEqual(preview.format,'PNG');self.assertGreater(preview.width,0)
        self.assertEqual(original.size,(1600,1600));self.assertEqual(original.getpixel((0,0)),before)

if __name__=='__main__':unittest.main()
