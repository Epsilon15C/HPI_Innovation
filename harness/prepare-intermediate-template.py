"""Extract the verified original intermediate-body diagram to the private data volume."""
from pathlib import Path
from zipfile import ZipFile
import argparse, hashlib, json

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path, help='PLANTILLA.docx supplied by Darwin')
args = parser.parse_args()
expected = '74733383c847eea650a7103b1258f36525d53c5f066bc28dd92ae97cdba515ea'
digest = hashlib.sha256(args.source.read_bytes()).hexdigest()
if digest != expected:
    raise SystemExit('La plantilla cambió; revisar dibujo y referencias antes de importarla.')
output = Path(__file__).resolve().parents[1] / '.local/data/original-preview'
output.mkdir(parents=True, exist_ok=True)
with ZipFile(args.source) as archive:
    data = archive.read('word/media/image6.jpeg')
target = output / 'diagram-intermedio.jpeg'
if target.exists() and target.read_bytes() != data:
    raise SystemExit('Existe otro esquema; conservarlo y revisar antes de sustituirlo.')
target.write_bytes(data)
(output / 'intermediate-template.json').write_text(json.dumps({
    'sourceSha256': digest, 'part': 'word/media/image6.jpeg',
    'asset': target.name, 'sha256': hashlib.sha256(data).hexdigest(),
    'width': 573, 'height': 207, 'references': ['A', 'B', 'C', 'D', 'E'],
}, ensure_ascii=False, indent=2), encoding='utf-8')
print('Esquema original preparado; fuente y huella conservadas en el volumen privado.')
