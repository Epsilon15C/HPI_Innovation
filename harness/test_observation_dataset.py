"""Synthetic behavioral tests for image catalogue and weak multi-label context."""
import copy
import csv
import hashlib
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest

MODULE_PATH = Path(__file__).with_name('build_observation_dataset.py')
spec = importlib.util.spec_from_file_location('build_observation_dataset', MODULE_PATH)
catalogue = importlib.util.module_from_spec(spec)
spec.loader.exec_module(catalogue)


def fixture():
    text = 'COMENTARIOS:\nSin corrosión ni fisuras; presenta rayaduras y golpes.\nPosible desgaste.\n'
    digest = 'a' * 64
    seed = {'sources': [{
        'id': 'source-1', 'sha256': digest, 'filename': 'OT 1.pdf',
        'metadata': {'ot_header': '1', 'ot_filename': '1'},
        'report': {'id': 'report-1'},
        'evidence': [{'id': 'image-1', 'source_id': 'source-1', 'page': 1,
                      'sha256': hashlib.sha256(b'original-image-bytes').hexdigest(),
                      'path': 'images/original.jpg', 'mime': 'image/jpeg', 'width': 300, 'height': 200}],
    }]}
    detail = {'id': 'detail-1', 'sourceId': 'source-1', 'page': 1, 'category': 'comentarios',
              'literalText': text, 'startOffset': 10, 'endOffset': 10 + len(text),
              'evaluationGroupId': 'group-1', 'proposedSplit': 'train'}
    rag = {'sourceData': {'details': [detail], 'documents': [
        {'sourceId': 'source-1', 'evaluationGroupId': 'group-1', 'proposedSplit': 'train'}]}}
    return seed, rag


class ObservationDatasetTests(unittest.TestCase):
    def test_negation_and_conditional_mentions_never_become_positive_classes(self):
        seed, rag = fixture()
        item = catalogue.build_annotations(seed, rag)['images'][0]
        self.assertEqual(item['candidateProblemClasses'], ['golpes', 'rayaduras'])
        polarity = {x['label']: x['polarity'] for x in item['textualLabelCandidates']}
        self.assertEqual(polarity['corrosion'], 'negated')
        self.assertEqual(polarity['fisuras'], 'negated')
        self.assertEqual(polarity['desgaste'], 'conditional')
        self.assertEqual(item['imageVerifiedLabels'], [])
        self.assertEqual(item['humanReviewStatus'], 'pendiente')
        self.assertEqual(item['evidenceScope'], 'section')

    def test_candidate_offsets_and_text_are_literal(self):
        seed, rag = fixture()
        item = catalogue.build_annotations(seed, rag)['images'][0]
        text = rag['sourceData']['details'][0]['literalText']
        for candidate in item['textualLabelCandidates']:
            start = candidate['startOffset'] - 10
            end = candidate['endOffset'] - 10
            self.assertEqual(text[start:end], candidate['literalText'])

    def test_unknown_multi_component_page_uses_document_scope(self):
        seed, rag = fixture()
        second = copy.deepcopy(rag['sourceData']['details'][0])
        second['id'] = 'detail-2'
        rag['sourceData']['details'].append(second)
        item = catalogue.build_annotations(seed, rag)['images'][0]
        self.assertEqual(item['evidenceScope'], 'document')
        self.assertIsNone(item['componentId'])
        self.assertFalse(item['componentMappingVerified'])

    def test_all_evidence_indexed_size_filter_only_controls_copy(self):
        seed, rag = fixture()
        small = copy.deepcopy(seed['sources'][0]['evidence'][0])
        small.update(id='logo-2', width=100, height=50)
        seed['sources'][0]['evidence'].append(small)
        items = catalogue.build_annotations(seed, rag)['images']
        self.assertEqual(len(items), 2)
        self.assertEqual(sum(x['selectedBySize'] for x in items), 1)
        self.assertIsNone(next(x for x in items if x['evidenceId'] == 'logo-2')['datasetPath'])
        self.assertEqual(len({x['duplicateGroupSha256'] for x in items}), 1)

    def test_csv_json_multi_label_roundtrip_and_spreadsheet_safe_fields(self):
        seed, rag = fixture()
        seed['sources'][0]['filename'] = '=HYPERLINK("bad")'
        data = catalogue.build_annotations(seed, rag)
        encoded = catalogue.encode_csv(data['images'])
        rows = list(csv.DictReader(io.StringIO(encoded.decode('utf-8-sig'))))
        self.assertEqual(len(rows), 1)
        self.assertTrue(rows[0]['sourceFilename'].startswith("'="))
        import json
        self.assertEqual(json.loads(rows[0]['candidateProblemClasses']), ['golpes', 'rayaduras'])
        self.assertEqual(json.loads(rows[0]['imageVerifiedLabels']), [])
        self.assertEqual(rows[0]['imageSha256'], data['images'][0]['imageSha256'])

    def test_duplicate_evidence_id_is_rejected(self):
        seed, rag = fixture()
        seed['sources'][0]['evidence'].append(copy.deepcopy(seed['sources'][0]['evidence'][0]))
        with self.assertRaises(ValueError):
            catalogue.build_annotations(seed, rag)

    def test_copy_is_verified_and_existing_original_never_modified(self):
        seed, rag = fixture()
        scratch = MODULE_PATH.parent.parent / '.local' / 'validation' / 'image-tests'
        scratch.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=scratch) as temporary:
            root = Path(temporary).resolve()
            self.assertTrue(root.is_relative_to(scratch.resolve()))
            source = root / 'data' / 'images' / 'original.jpg'
            source.parent.mkdir(parents=True)
            source.write_bytes(b'original-image-bytes')
            data = catalogue.build_annotations(seed, rag)
            catalogue.copy_selected(data['images'], root / 'data', root / 'dataset')
            destination = root / 'dataset' / data['images'][0]['datasetPath']
            self.assertEqual(destination.read_bytes(), source.read_bytes())
            self.assertEqual(source.read_bytes(), b'original-image-bytes')
            source.write_bytes(b'tampered')
            with self.assertRaises(ValueError):
                catalogue.copy_selected(data['images'], root / 'data', root / 'dataset')


if __name__ == '__main__':
    unittest.main()
