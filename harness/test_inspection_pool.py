import hashlib, tempfile, unittest
from pathlib import Path
from build_inspection_pool import resolve_cases

sha=lambda b:hashlib.sha256(b).hexdigest()
class PoolTests(unittest.TestCase):
    def setUp(self):
        validation=Path(__file__).resolve().parents[1]/'.local/validation';validation.mkdir(parents=True,exist_ok=True)
        self.tmp=tempfile.TemporaryDirectory(dir=validation);self.root=Path(self.tmp.name)
        (self.root/'originals').mkdir();(self.root/'images').mkdir()
        pdf=b'fixture source';image=b'fixture image';digest=sha(pdf)
        (self.root/'originals'/f'{digest}.pdf').write_bytes(pdf);(self.root/'images/a.jpg').write_bytes(image)
        self.source={'id':'s1','sha256':digest,'filename':'OT 1.pdf','pages':[{'page':2,'text':'Texto literal, no es etiqueta de esta foto.'}],'report':{'ot':'1'},'evidence':[{'id':'e1','page':2,'path':'images/a.jpg','sha256':sha(image),'width':300,'height':200}]}
        self.case={'id':'CASO-001','sourceId':'s1','evidenceId':'e1','sourceSha256':digest,'imageSha256':sha(image),'group':'Marcas','title':'Marca visible','visibleNote':'Zona oscura','limitation':'Sin diagnóstico','recipe':{'version':1,'source':{'id':'e1','rotation':0},'roi':{'x':.1,'y':.2,'width':.5,'height':.5},'steps':[]}}
    def tearDown(self):self.tmp.cleanup()
    def resolve(self,cases=None):return resolve_cases([self.source],cases or [self.case],self.root)
    def test_literal_context_separate_and_review_pending(self):
        result=self.resolve()[0]
        self.assertEqual(result['pageContext']['text'],self.source['pages'][0]['text'])
        self.assertEqual(result['reviewStatus'],'pendiente_revision_tecnica')
        self.assertEqual(result['photo']['sha256'],self.case['imageSha256'])
    def test_duplicate_photo_not_counted_twice(self):
        other={**self.case,'id':'CASO-002'}
        with self.assertRaisesRegex(ValueError,'repetida'):self.resolve([self.case,other])
    def test_changed_source_or_image_stops_before_publish(self):
        for path in [self.root/'images/a.jpg',self.root/'originals'/f'{self.source["sha256"]}.pdf']:
            original=path.read_bytes();path.write_bytes(b'changed')
            with self.assertRaisesRegex(ValueError,'SHA-256'):self.resolve()
            path.write_bytes(original)
    def test_unknown_provenance_rejected(self):
        self.case['evidenceId']='alien'
        with self.assertRaisesRegex(ValueError,'Procedencia'):self.resolve()
    def test_bad_roi_or_traversal_rejected(self):
        self.case['recipe']['roi']['width']=2
        with self.assertRaisesRegex(ValueError,'Zona'):self.resolve()
        self.case['recipe']['roi']['width']=.5;self.source['evidence'][0]['path']='../outside'
        with self.assertRaisesRegex(ValueError,'Ruta'):self.resolve()
if __name__=='__main__':unittest.main()
