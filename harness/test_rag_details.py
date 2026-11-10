"""Behavior tests for the offline corpus contract, with synthetic data only."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

MODULE_PATH = Path(__file__).with_name('build_rag_details.py')
spec = importlib.util.spec_from_file_location('build_rag_details', MODULE_PATH)
rag = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rag)


def fixture():
    text = 'Cabecera 😀\nCOMENTARIOS:\nNo presenta fisuras. No reparar.\nRECOMENDACIONES:\nNo sustituir sin evaluación.\n'
    start = text.index('COMENTARIOS')
    end = text.index('RECOMENDACIONES')
    digest = 'a' * 64
    chunk = {
        'id': 'chunk-1', 'source_id': 'source-1', 'page': 1,
        'category': 'comentarios_recomendaciones',
        'payload': {'sourceSha256': digest, 'page': 1, 'heading': 'COMENTARIOS',
                    'text': text[start:end], 'startOffset': start, 'endOffset': end,
                    'reviewStatus': 'pendiente_revision', 'extractor': 'literal-headings-v1',
                    'limits': 'Revisar límites.'},
    }
    source = {
        'id': 'source-1', 'sha256': digest, 'filename': 'OT 123.pdf',
        'metadata': {'ot_header': '123', 'ot_filename': '123'},
        'pages': [{'page': 1, 'text': text}], 'evidence': [],
    }
    return {'sources': [source], 'corpus': [chunk]}, {'chunks': [chunk]}


class RagDetailsTests(unittest.TestCase):
    def test_literal_offsets_negations_and_unicode_are_preserved(self):
        seed, corpus = fixture()
        result = rag.build_details(seed, corpus)
        detail = next(x for x in result['sourceData']['details'] if x['corpusChunkId'] == 'chunk-1')
        text = result['sourceData']['pages'][0]['text']
        self.assertEqual(text[detail['startOffset']:detail['endOffset']], detail['literalText'])
        self.assertIn('No presenta fisuras. No reparar.', detail['literalText'])
        self.assertEqual(detail['reviewStatus'], 'pendiente_revision')
        self.assertEqual(detail['category'], 'comentarios')
        self.assertEqual(result['offsetUnit'], 'unicode_code_points')
        self.assertEqual(result['proposals'], [])
        self.assertFalse(result['capabilities']['modelsEnabled'])
        self.assertFalse(result['capabilities']['externalServicesEnabled'])

    def test_rejects_tampered_offset_text_hash_and_corpus(self):
        for field, value in [('endOffset', 99999), ('text', 'Presenta fisuras.'), ('sourceSha256', 'b' * 64)]:
            with self.subTest(field=field):
                seed, corpus = fixture()
                seed['corpus'][0]['payload'][field] = value
                with self.assertRaises(ValueError):
                    rag.build_details(seed, corpus)
        seed, corpus = fixture()
        corpus['chunks'] = []
        with self.assertRaises(ValueError):
            rag.build_details(seed, corpus)

    def test_rejects_duplicate_ids_missing_page_and_source(self):
        for mutate in [
            lambda s: s['sources'].append(copy.deepcopy(s['sources'][0])),
            lambda s: s['sources'][0]['pages'].clear(),
            lambda s: s['corpus'].append(copy.deepcopy(s['corpus'][0])),
            lambda s: s['corpus'][0].update(source_id='missing'),
        ]:
            seed, corpus = fixture()
            mutate(seed)
            corpus['chunks'] = copy.deepcopy(seed['corpus'])
            with self.assertRaises(ValueError):
                rag.build_details(seed, corpus)

    def test_detects_singular_maquinado_without_semantic_invention(self):
        seed, corpus = fixture()
        text = '\n8. MAQUINADO Y RECUPERACIONES\n• No cromar.\n• Bruñido mínimo.\n'
        seed['sources'][0]['pages'].append({'page': 2, 'text': text})
        result = rag.build_details(seed, corpus)
        work = [x for x in result['sourceData']['details'] if x['category'] == 'maquinados_recuperaciones']
        self.assertEqual(len(work), 1)
        self.assertIn('No cromar.', work[0]['literalText'])
        self.assertEqual(work[0]['extractor'], 'literal-headings-v1.1-supplement')
        self.assertIsNone(work[0]['corpusChunkId'])

    def test_supplement_does_not_duplicate_an_existing_heading_with_different_blank_space(self):
        seed, corpus = fixture()
        result = rag.build_details(seed, corpus)
        comments = [d for d in result['sourceData']['details'] if d['category'] == 'comentarios']
        self.assertEqual(len(comments), 1)
        self.assertEqual(comments[0]['corpusChunkId'], 'chunk-1')

    def test_ot_grouping_is_transitive_and_never_leaks_between_splits(self):
        seed, corpus = fixture()
        for identifier, header, filename in [('source-2', '00123', '999'), ('source-3', '999', '1000')]:
            source = copy.deepcopy(seed['sources'][0])
            source.update(id=identifier, sha256=hashlib.sha256(identifier.encode()).hexdigest())
            source['metadata'] = {'ot_header': header, 'ot_filename': filename}
            seed['sources'].append(source)
        result = rag.build_details(seed, corpus)
        docs = result['sourceData']['documents']
        self.assertEqual(len(set(x['evaluationGroupId'] for x in docs)), 1)
        self.assertEqual(len(set(x['proposedSplit'] for x in docs)), 1)
        self.assertTrue(next(x for x in docs if x['sourceId'] == 'source-2')['otDiscrepancy'])
        self.assertEqual(len(result['evaluationPlan']['groups']), 1)
        self.assertEqual(result['evaluationPlan']['groups'][0]['ots'], ['1000', '123', '999'])

    def test_same_source_with_missing_ot_uses_document_hash_group(self):
        seed, corpus = fixture()
        seed['sources'][0]['metadata'] = {}
        result = rag.build_details(seed, corpus)
        self.assertEqual(result['evaluationPlan']['groups'][0]['ots'], [])
        self.assertIn('sha256:', result['evaluationPlan']['groups'][0]['groupKey'])

    def test_output_is_idempotent_and_independent_of_input_order(self):
        seed, corpus = fixture()
        second = copy.deepcopy(seed['sources'][0])
        second.update(id='source-2', sha256='b' * 64)
        second['metadata'] = {'ot_header': '888', 'ot_filename': '888'}
        seed['sources'].append(second)
        seed['sources'][0]['pages'].append({'page': 2, 'text': 'MAQUINADO Y RECUPERACIONES:\nNo modificar.\n'})
        result = rag.build_details(seed, corpus)
        self.assertEqual(rag.encode_json(result), rag.encode_json(rag.build_details(seed, corpus)))
        seed['sources'].reverse()
        for source in seed['sources']:
            source['pages'].reverse()
        seed['corpus'].reverse()
        corpus['chunks'].reverse()
        self.assertEqual(rag.encode_json(result), rag.encode_json(rag.build_details(seed, corpus)))

    def test_cli_verifies_pdf_hash_before_writing(self):
        seed, corpus = fixture()
        scratch = MODULE_PATH.parent.parent / '.local' / 'validation' / 'rag-tests'
        scratch.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=scratch) as directory:
            root = Path(directory)
            self.assertTrue(root.resolve().is_relative_to(scratch.resolve()))
            (root / 'seed.json').write_text(json.dumps(seed), encoding='utf-8')
            (root / 'corpus-green-v1.json').write_text(json.dumps(corpus), encoding='utf-8')
            (root / 'originals').mkdir()
            (root / 'originals' / ('a' * 64 + '.pdf')).write_bytes(b'changed-pdf')
            with self.assertRaises(ValueError):
                rag.build_files(root, root / 'rag')
            self.assertFalse((root / 'rag' / 'details-v1.json').exists())


if __name__ == '__main__':
    unittest.main()
