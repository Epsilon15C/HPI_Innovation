"""Offline catalogue with literal, weak section labels; never visual diagnoses."""
import argparse
from collections import Counter, defaultdict
import csv
import hashlib
import io
import json
from pathlib import Path
import re

VERSION = 'observation-dataset-v1'
OT2321_SHA = '04522dececd2d4eb7202c3e3a71261627b14f6af1679a6a615e560da508fd7a8'
PROBLEMS = {
    'corrosion': r'\b(?:corrosi[oó]n|corro[ií]d[oa]s?)\b',
    'rayaduras': r'\b(?:rayaduras?|rayas?)\b',
    'golpes': r'\bgolpes?\b',
    'desgaste': r'\bdesgastes?\b',
    'fisuras': r'\b(?:fisuras?|grietas?)\b',
    'deformacion': r'\b(?:deformaci[oó]n|deformad[oa]s?|deformes?)\b',
    'flexion': r'\b(?:flexi[oó]n|flexionad[oa]s?)\b',
    'picaduras': r'\bpicaduras?\b',
    'porosidad': r'\bporosidad\b',
    'holgura': r'\b(?:holguras?|juego\s+excesivo)\b',
    'rotura': r'\b(?:roturas?|rot[oa]s?)\b',
}
NEGATION = re.compile(r'\b(?:no|sin|ning[uú]n[ao]?|ausencia\s+de|libre\s+de|carece\s+de)\b', re.I)
CONDITIONAL = re.compile(r'\b(?:posibles?|probables?|aparentes?|aparentemente|verificar|evaluar|podr[ií]a)\b', re.I)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def encode_json(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2) + '\n').encode('utf-8')


def literal_candidates(detail):
    """Conservative lexical context; no assertion of visibility or severity."""
    text, candidates = detail['literalText'], []
    for label, pattern in PROBLEMS.items():
        for match in re.finditer(pattern, text, flags=re.I):
            line_start = text.rfind('\n', 0, match.start()) + 1
            line_end = text.find('\n', match.end())
            if line_end < 0:
                line_end = len(text)
            context = text[line_start:line_end]
            prefix = text[line_start:match.start()]
            clause = re.split(r'[;,]|\bpero\b|\bsin embargo\b', prefix, flags=re.I)[-1]
            polarity = 'negated' if NEGATION.search(clause) else 'conditional' if CONDITIONAL.search(clause) else 'mentioned'
            candidates.append(dict(
                label=label, polarity=polarity, literalText=match.group(),
                startOffset=detail['startOffset'] + match.start(),
                endOffset=detail['startOffset'] + match.end(),
                contextLiteral=context,
                contextStartOffset=detail['startOffset'] + line_start,
                contextEndOffset=detail['startOffset'] + line_end,
                sourceDetailId=detail['id'], sourcePage=detail['page'],
                status='pendiente_revision',
                basis='literal_comment_lexical_mention_not_visual_classification',
            ))
    return sorted(candidates, key=lambda c: (c['startOffset'], c['label']))


def ot2321_mapping(source_sha, evidence):
    """Resource/document association cotejada against the six rendered source pages."""
    if source_sha != OT2321_SHA:
        return None
    match = re.match(r'\d+-(\d+)-', Path(evidence['path']).name)
    if not match:
        return None
    index, page = int(match.group(1)), evidence['page']
    role, component, comment_index = 'pendiente_clasificacion', None, None
    if index == 0:
        role = 'logo'
    elif page == 1:
        if index in (1, 2):
            role = 'firma_historica'
        elif index == 13:
            role, component = 'fotografia', 'recepcion'
        else:
            role = 'fragmento_grafico'
    elif page == 2 and 1 <= index <= 4:
        role, component, comment_index = 'fotografia', 'ot2321-camisa', 0
    elif page == 3 and 1 <= index <= 4:
        role, component, comment_index = 'fotografia', 'ot2321-vastago', 0
    elif page == 3 and index in (5, 6):
        role, component, comment_index = 'fotografia', 'ot2321-tapa', 1
    elif page == 4 and index in (1, 2):
        role, component, comment_index = 'fotografia', 'ot2321-piston', 0
    elif page == 5:
        role = 'esquema_dimensional'
    return dict(role=role, componentId=component, commentIndex=comment_index,
                basis='source_page_layout_review_ot2321_six_pages',
                note='Asociación documental cotejada por el agente; defecto visual pendiente de revisión humana.')


def build_annotations(seed, rag):
    documents = {document['sourceId']: document for document in rag['sourceData']['documents']}
    comments_by_page = defaultdict(list)
    for detail in rag['sourceData']['details']:
        if detail['category'] in ('comentarios', 'comentarios_recomendaciones'):
            comments_by_page[(detail['sourceId'], detail['page'])].append(detail)
    for comments in comments_by_page.values():
        comments.sort(key=lambda d: d['startOffset'])
    images, seen = [], set()
    for source in sorted(seed['sources'], key=lambda s: (s['sha256'], s['id'])):
        source_sha, source_id = source['sha256'], source['id']
        if not re.fullmatch(r'[a-f0-9]{64}', source_sha):
            raise ValueError('Invalid source SHA-256')
        if source_id not in documents:
            raise ValueError('Source absent from RAG details')
        if documents[source_id].get('sha256', source_sha) != source_sha:
            raise ValueError('Contradictory source hash in RAG details')
        for evidence in sorted(source['evidence'], key=lambda e: (e['page'], e['path'], e['id'])):
            if evidence['id'] in seen:
                raise ValueError('Duplicate evidence ID: ' + evidence['id'])
            seen.add(evidence['id'])
            if evidence['source_id'] != source_id or not re.fullmatch(r'[a-f0-9]{64}', evidence['sha256']):
                raise ValueError('Invalid evidence identity or SHA-256')
            selected = evidence['width'] >= 200 and evidence['height'] >= 120
            mapping = ot2321_mapping(source_sha, evidence)
            comments = comments_by_page[(source_id, evidence['page'])]
            scope = 'section' if len(comments) == 1 else 'document'
            role, component_id = 'pendiente_clasificacion', None
            if mapping:
                role, component_id = mapping['role'], mapping['componentId']
                if role != 'fotografia' or mapping['commentIndex'] is None:
                    comments = []
                else:
                    ix = mapping['commentIndex']
                    if ix >= len(comments):
                        raise ValueError('OT2321 component comment mapping no longer matches source details')
                    comments = [comments[ix]]
                    scope = 'section'
            candidates = [candidate for detail in comments for candidate in literal_candidates(detail)]
            classes = sorted({candidate['label'] for candidate in candidates if candidate['polarity'] == 'mentioned'})
            metadata = source.get('metadata', {})
            images.append(dict(
                evidenceId=evidence['id'], sourceId=source_id, sourceSha256=source_sha,
                sourceFilename=source['filename'], sourcePage=evidence['page'],
                reportId=source.get('report', {}).get('id'),
                otHeader=metadata.get('ot_header'), otFilename=metadata.get('ot_filename'),
                imageSha256=evidence['sha256'], duplicateGroupSha256=evidence['sha256'],
                sourcePath=evidence['path'], mime=evidence['mime'], width=evidence['width'], height=evidence['height'],
                selectedBySize=selected,
                datasetPath=f'images/{source_sha}/{Path(evidence["path"]).name}' if selected else None,
                resourceType=role, resourceTypeBasis=mapping['basis'] if mapping else 'unclassified_seed_inventory',
                componentId=component_id, componentMappingVerified=bool(mapping and component_id),
                componentMappingBasis=mapping['note'] if mapping else 'Sin asignación de componente verificada.',
                mainComponentContext=metadata.get('header_fields_detected', {}),
                evidenceScope=scope,
                textAssociation='Contexto documental de sección/página; no acredita defecto visible en esta imagen.',
                sourceDetailIds=[detail['id'] for detail in comments],
                textualLabelCandidates=candidates, candidateProblemClasses=classes,
                imageVerifiedLabels=[], humanReviewStatus='pendiente',
                evaluationGroupId=documents[source_id]['evaluationGroupId'],
                proposedSplit=documents[source_id]['proposedSplit'],
            ))
    return dict(
        schemaVersion=1, kind='hpi-observation-dataset', status='pendiente_revision',
        builder=VERSION, offsetUnit='unicode_code_points',
        capabilities=dict(modelsEnabled=False, embeddingsEnabled=False, externalServicesEnabled=False),
        imageSelectionRule=dict(minWidth=200, minHeight=120, semanticClassification=False),
        labelPolicy=dict(multiLabel=True, emptyVerifiedLabelsMean='sin_revision_no_equivale_a_sin_defectos',
                         candidatesAre='textual_context_only_not_visual_ground_truth'),
        images=images,
    )


CSV_FIELDS = [
    'evidenceId', 'sourceId', 'sourceSha256', 'sourceFilename', 'reportId', 'otHeader', 'otFilename',
    'sourcePage', 'imageSha256', 'duplicateGroupSha256', 'sourcePath', 'datasetPath', 'width', 'height',
    'selectedBySize', 'resourceType', 'resourceTypeBasis', 'componentId', 'componentMappingVerified',
    'evidenceScope', 'candidateProblemClasses', 'imageVerifiedLabels', 'textualLabelCandidates',
    'sourceDetailIds', 'humanReviewStatus', 'evaluationGroupId', 'proposedSplit',
]
CSV_JSON_FIELDS = {'candidateProblemClasses', 'imageVerifiedLabels', 'textualLabelCandidates', 'sourceDetailIds'}


def encode_csv(images):
    buffer = io.StringIO(newline='')
    writer = csv.DictWriter(buffer, fieldnames=CSV_FIELDS, lineterminator='\r\n')
    writer.writeheader()
    for image in images:
        row = {}
        for field in CSV_FIELDS:
            value = image.get(field)
            if field in CSV_JSON_FIELDS:
                value = json.dumps(value, ensure_ascii=False, separators=(',', ':'))
            elif isinstance(value, str) and value.lstrip().startswith(('=', '+', '-', '@', '\t', '\r')):
                value = "'" + value
            row[field] = value
        writer.writerow(row)
    return buffer.getvalue().encode('utf-8-sig')


def copy_selected(images, data_dir, output_dir):
    data_dir, output_dir = Path(data_dir).resolve(), Path(output_dir).resolve()
    checked, copied = 0, 0
    for image in images:
        source = (data_dir / image['sourcePath']).resolve()
        if not source.is_relative_to(data_dir):
            raise ValueError('Evidence path leaves data directory')
        raw = source.read_bytes()
        if sha(raw) != image['imageSha256']:
            raise ValueError('Image bytes differ from seed hash: ' + image['evidenceId'])
        checked += 1
        if image['selectedBySize']:
            destination = (output_dir / image['datasetPath']).resolve()
            if not destination.is_relative_to(output_dir):
                raise ValueError('Dataset path leaves output directory')
            destination.parent.mkdir(parents=True, exist_ok=True)
            if destination.exists() and destination.read_bytes() != raw:
                raise ValueError('Existing copied image differs; preserve and investigate: ' + str(destination))
            if not destination.exists():
                destination.write_bytes(raw)
            if sha(destination.read_bytes()) != image['imageSha256']:
                raise ValueError('Copied image hash verification failed')
            copied += 1
    return dict(sourceImageHashesVerified=checked, copiedImageHashesVerified=copied)


def build_files(data_dir, output_dir):
    data_dir, output_dir = Path(data_dir).resolve(), Path(output_dir).resolve()
    seed_bytes = (data_dir / 'seed.json').read_bytes()
    rag_bytes = (data_dir / 'rag' / 'details-v1.json').read_bytes()
    data = build_annotations(json.loads(seed_bytes), json.loads(rag_bytes))
    checks = copy_selected(data['images'], data_dir, output_dir)
    json_bytes, csv_bytes = encode_json(data), encode_csv(data['images'])
    rows = list(csv.DictReader(io.StringIO(csv_bytes.decode('utf-8-sig'))))
    if len(rows) != len(data['images']):
        raise ValueError('CSV/JSON image counts differ')
    for row, image in zip(rows, data['images']):
        if row['evidenceId'] != image['evidenceId'] or row['imageSha256'] != image['imageSha256']:
            raise ValueError('CSV/JSON evidence identity differs')
        if any(json.loads(row[field]) != image[field] for field in CSV_JSON_FIELDS):
            raise ValueError('CSV/JSON multi-label round trip failed')
    duplicate_counts = Counter(image['imageSha256'] for image in data['images'])
    ot2321 = [image for image in data['images'] if image['sourceSha256'] == OT2321_SHA]
    ot2321_photos = [image for image in ot2321 if image['resourceType'] == 'fotografia']
    if ot2321 and len(ot2321_photos) != 13:
        raise ValueError('OT2321 documented photo count must be 13')
    manifest = dict(
        schemaVersion=1, builder=VERSION, status='pendiente_revision',
        inputHashes={'seed.json': sha(seed_bytes), 'rag/details-v1.json': sha(rag_bytes)},
        outputHashes={'annotations.json': sha(json_bytes), 'annotations.csv': sha(csv_bytes)},
        counts=dict(evidenceIndexed=len(data['images']), selectedImagesCopied=checks['copiedImageHashesVerified'],
                    uniqueImageHashes=len(duplicate_counts), duplicateHashGroups=sum(n > 1 for n in duplicate_counts.values()),
                    duplicateOccurrences=sum(n - 1 for n in duplicate_counts.values()),
                    imagesWithTextualCandidates=sum(bool(i['candidateProblemClasses']) for i in data['images']),
                    visuallyVerifiedDefectLabels=0),
        checks={**checks, 'csvJsonRowsVerified': len(rows), 'uniqueEvidenceIds': len({i['evidenceId'] for i in data['images']})},
        ot2321ResourceTypes=dict(sorted(Counter(i['resourceType'] for i in ot2321).items())),
        ot2321PhotosByComponent=dict(sorted(Counter(i['componentId'] for i in ot2321_photos).items())),
        candidateProblemClasses=dict(sorted(Counter(c for i in data['images'] for c in i['candidateProblemClasses']).items())),
        labelVocabulary=sorted(PROBLEMS),
        proposedVisualFilterPresets=[
            dict(id='original', label='Original', brightnessPercent=100, contrastPercent=100, grayscalePercent=0),
            dict(id='contrast', label='Contraste moderado', brightnessPercent=100, contrastPercent=125, grayscalePercent=0),
            dict(id='gray', label='Escala de grises', brightnessPercent=105, contrastPercent=115, grayscalePercent=100),
        ],
        filterPolicy='Propuestas de visualización no destructiva; no aplicadas a archivos ni usadas para detectar daños.',
        csvPolicy='UTF-8 BOM; listas como JSON por celda; campos directos que empiezan = + - @ se prefijan con apóstrofo.',
        limits=[
            'Las clases son menciones textuales de contexto documental; no etiquetas visuales verificadas.',
            'Las negaciones y condiciones tienen reglas léxicas conservadoras, pendientes de revisión humana.',
            'La selección por tamaño conserva firmas/esquemas que todavía necesitan clasificación.',
            'Agrupar datos de evaluación también por duplicados visuales antes de entrenar, excluyendo recursos comunes como logos.',
            'No se ejecutan modelos, embeddings, detección ni conexiones externas.',
        ],
    )
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / 'annotations.json').write_bytes(json_bytes)
    (output_dir / 'annotations.csv').write_bytes(csv_bytes)
    (output_dir / 'manifest.json').write_bytes(encode_json(manifest))
    return manifest


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data-dir', type=Path, default=Path(__file__).resolve().parent.parent / '.local' / 'data')
    parser.add_argument('--output-dir', type=Path)
    args = parser.parse_args()
    default_output = Path(__file__).resolve().parent.parent / '.local' / 'datasets' / 'observaciones-v1'
    print(json.dumps(build_files(args.data_dir, args.output_dir or default_output), ensure_ascii=True))
