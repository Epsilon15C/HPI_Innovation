import hashlib
import importlib.util
import json
import tempfile
import unittest
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('proof_builder', ROOT / 'harness/build-source-photo-proofs.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class PhotoProofs(unittest.TestCase):
    def setUp(self):
        base = ROOT / '.local/validation'
        base.mkdir(parents=True, exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(dir=base, prefix='source-proof-test-')
        self.root = Path(self.temp.name).resolve()
        assert self.root.is_relative_to(base.resolve())
        self.addCleanup(self.temp.cleanup)
        (self.root / 'originals').mkdir()
        self.assets = self.root / 'assets'
        self.assets.mkdir()
        raw = b'%PDF-1.4 isolated hash fixture'
        self.source_sha = hashlib.sha256(raw).hexdigest()
        (self.root / 'originals' / (self.source_sha + '.pdf')).write_bytes(raw)
        photo = b'isolated image bytes'
        (self.assets / 'photo.png').write_bytes(photo)
        (self.assets / 'asset-hashes.json').write_text(json.dumps({'photo.png': hashlib.sha256(photo).hexdigest()}))
        self.manifest = {'schemaVersion': 1, 'sourceSha256': self.source_sha, 'assetsBase': '/api/local/private-assets/', 'content': {'sourceId': str(uuid.uuid4()), 'recepcionFoto': {'dataUrl': '/api/local/private-assets/photo.png', 'nombre': 'Imagen · página 2'}, 'componentesEvaluados': []}}
        self.file = self.assets / 'manifest.json'
        self.output = self.root / 'source-photo-proofs.json'
        self.save_manifest()

    def save_manifest(self):
        self.file.write_text(json.dumps(self.manifest, ensure_ascii=False), encoding='utf-8')

    def build(self):
        return module.build([self.file], self.root, self.output)

    def test_exact_hashes_and_idempotence(self):
        self.assertEqual(self.build()['added'], 1)
        first, modified = self.output.read_bytes(), self.output.stat().st_mtime_ns
        self.assertTrue(self.build()['reused'])
        self.assertEqual(self.output.read_bytes(), first)
        self.assertEqual(self.output.stat().st_mtime_ns, modified)
        entry = json.loads(first)['entries'][0]
        self.assertEqual(entry['page'], 2)
        self.assertEqual(entry['sourceSha256'], self.source_sha)
        self.assertNotIn('dataUrl', entry)

    def test_asset_mismatch_preserves_previous(self):
        self.build()
        previous = self.output.read_bytes()
        (self.assets / 'photo.png').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            self.build()
        self.assertEqual(self.output.read_bytes(), previous)

    def test_path_and_original_mismatch_rejected(self):
        self.manifest['content']['recepcionFoto']['dataUrl'] = '/api/local/private-assets/../outside.png'
        self.save_manifest()
        with self.assertRaises(ValueError):
            self.build()
        self.assertFalse(self.output.exists())
        (self.root / 'originals' / (self.source_sha + '.pdf')).write_bytes(b'changed')
        with self.assertRaises(ValueError):
            self.build()

    def test_existing_invalid_index_not_overwritten(self):
        self.output.write_text('{}')
        with self.assertRaises(ValueError):
            self.build()
        self.assertEqual(self.output.read_text(), '{}')


if __name__ == '__main__':
    unittest.main()
