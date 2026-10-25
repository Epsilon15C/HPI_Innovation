"""Regresiones del contrato del modelo. No puntúan capacidad de OCR/ASR."""
import sys, unittest,copy,json,base64,random,io
from PIL import Image
sys.path.insert(0,'/app/processor')
from process import validate_output,cached_result,PROFILE,group_audio_segments,segment,png_preview,batches,request_schema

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
        with self.assertRaises(ValueError) as rejected:validate_output(self.bundle(row),[dict(segment=0,text='COTIZACION'),dict(segment=0,text=self.row()['quote'])])
        self.assertIn('SEL-1',str(rejected.exception));self.assertIn('COTIZACION',str(rejected.exception))
    def test_decoder_rejects_paraphrased_quote_before_generation(self):
        from jsonschema import Draft202012Validator,ValidationError
        row=self.row();batch=[dict(segment=0,text=row['quote'])]
        decoder=Draft202012Validator(request_schema(batch));decoder.validate(self.bundle(row))
        changed={**row,'quote':row['quote'].replace('pistón','piston')}
        with self.assertRaises(ValidationError):decoder.validate(self.bundle(changed))
    def test_empty_request_quote_is_not_a_valid_extraction(self):
        for kind in ['request','quote']:
            with self.assertRaises(ValueError):validate_output(dict(document_kind=kind,rows=[],warnings=[]),[])
        validate_output(dict(document_kind='other',rows=[],warnings=[]),[])
    def test_decoder_rejects_row_position_as_missing_segment(self):
        from jsonschema import Draft202012Validator,ValidationError
        row=self.row();batch=[dict(segment=7,text=row['quote'])]
        decoder=Draft202012Validator(request_schema(batch));row['segment']=7
        decoder.validate(self.bundle(row))
        row['segment']=1
        with self.assertRaises(ValidationError):decoder.validate(self.bundle(row))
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
    def test_pdf_batches_keep_pages_and_multiline_literal_citations(self):
        first='COTIZACION\nSEL-1 Sello de pistón. Cantidad 2 und.\n\nPrecio unitario 0 PEN.\nImpuestos incluidos.\nVigente hasta 2026-12-01.'
        second='PAGINA DOS\nBUJ-2 Buje de bronce. Cantidad 3 und.\nPrecio unitario 12.50 USD. Impuestos no incluidos.\nEntrega 5 dias.'
        parts=list(batches([dict(ordinal=0,text=first),dict(ordinal=1,text=second)]))
        self.assertEqual(len(parts),2)
        self.assertEqual([{entry['segment'] for entry in part} for part in parts],[{0},{1}])
        row=self.row();row['quote']='SEL-1 Sello de pistón. Cantidad 2 und.\n\nPrecio unitario 0 PEN.'
        validate_output(self.bundle(row),parts[0])
        self.assertTrue(any(row['quote'] in entry['text'] for entry in parts[0]))
    def test_batches_of_500_lines_preserve_all_lines_with_84_bounded_blocks(self):
        lines=[f'ITEM-{n:04d} Sello. Cantidad 2 und. Precio unitario 0 PEN.' for n in range(1,501)]
        parts=list(batches([dict(ordinal=0,text='\n'.join(lines))]))
        self.assertEqual(len(parts),84)
        recovered=[line for part in parts for entry in part for line in entry['text'].splitlines() if line.strip()]
        self.assertEqual(recovered,lines)
        self.assertTrue(all(sum(len(entry['text']) for entry in part)<=3000 for part in parts))
    def test_runtime_policy_change_never_reuses_old_checkpoint(self):
        import os,runpy
        from unittest.mock import patch
        with patch.dict(os.environ,{'LLM_RUNTIME_PROFILE':'policy-before'}):before=runpy.run_path('/app/processor/process.py')
        with patch.dict(os.environ,{'LLM_RUNTIME_PROFILE':'policy-after'}):after=runpy.run_path('/app/processor/process.py')
        row=self.row();payload=dict(messages=[dict(role='system',content='extract'),dict(role='user',content=row['quote'])],model='test')
        entry=dict(runId='previous-run',ordinal=0,attempt=1,payload=dict(request=payload,profile=before['PROFILE'],response=dict(choices=[dict(finish_reason='stop',message=dict(content=json.dumps(self.bundle(row))))])))
        self.assertIsNone(after['cached_result']([entry],payload,[dict(segment=0,text=row['quote'])],0))
        with patch.dict(os.environ):
            os.environ.pop('LLM_RUNTIME_PROFILE',None);legacy=runpy.run_path('/app/processor/process.py')
        self.assertNotIn('runtimePolicy',legacy['PROFILE'])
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
    def test_spreadsheet_rows_keep_physical_positions_across_blanks_and_sheets(self):
        import tempfile
        from pathlib import Path
        from openpyxl import Workbook
        from process import table_segments,process as process_document
        from unittest.mock import patch
        workbook=Workbook();first=workbook.active;first.title='Repuestos'
        headings=['referencia','descripcion','cantidad','unidad']
        first.append(headings);first.append(['SEL-1','Sello',2,'und'])
        first.append([None,None,None,None]);first.append(['BUJ-2','Buje',3,'und'])
        second=workbook.create_sheet('Servicios');second.append(headings)
        second.append(['SRV-3','Inspección',1,'h'])
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'dos-hojas.xlsx';workbook.save(path);workbook.close()
            segments,direct=table_segments(path,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','request')
            with patch('process.emit') as output:
                process_document(dict(filename=path.name,mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',bytesBase64=base64.b64encode(path.read_bytes()).decode(),context={'purpose':'request'}))
            bundle=[call.args[0]['bundle'] for call in output.call_args_list if call.args[0].get('event')=='result'][0]
        self.assertEqual([(s['metadata']['sheet'],s['metadata']['sourceRow']) for s in segments],[('Repuestos',2),('Repuestos',4),('Servicios',2)])
        self.assertTrue(all(s['metadata']['positionVersion']=='sheet-row/1.0' for s in segments))
        self.assertEqual([row['reference'] for _,row in direct],['SEL-1','BUJ-2','SRV-3'])
        self.assertEqual([s['ordinal'] for s in segments],[0,1,2])
        self.assertEqual(bundle['metrics']['engine'],'standard-table')
        self.assertEqual(len(bundle['chunks'][0]['output']['rows']),3)
        self.assertEqual(bundle['chunks'][0]['profile']['engine'],'standard-table/1.1')
    def test_csv_rows_keep_physical_positions_across_empty_lines(self):
        import tempfile
        from pathlib import Path
        from process import table_segments
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'filas.csv'
            path.write_text('referencia,descripcion,cantidad,unidad\nSEL-1,Sello,2,und\n\nBUJ-2,Buje,3,und\n',encoding='utf8')
            segments,direct=table_segments(path,'text/csv','request')
        self.assertEqual([s['metadata']['sourceRow'] for s in segments],[2,4])
        self.assertTrue(all(s['metadata']['positionVersion']=='sheet-row/1.0' for s in segments))
    def test_photographic_preview_fits_contract_without_changing_original(self):
        original=Image.frombytes('RGB',(1600,1600),random.Random(42).randbytes(1600*1600*3))
        before=original.getpixel((0,0));encoded=png_preview(original)
        self.assertLessEqual(len(encoded),2_000_000)
        with Image.open(io.BytesIO(base64.b64decode(encoded))) as preview:
            self.assertEqual(preview.format,'PNG');self.assertGreater(preview.width,0)
        self.assertEqual(original.size,(1600,1600));self.assertEqual(original.getpixel((0,0)),before)

if __name__=='__main__':unittest.main()
