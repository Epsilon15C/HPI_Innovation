"""Build private, deterministic retrieval details without models or network access.

Offsets are Python Unicode code-point indexes, never PDF coordinates or UTF-16.
The PDF is immutable; this program only reads it to verify its identity.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import unicodedata
import uuid

VERSION = 'literal-details-v1'
HEADING = re.compile(
    r'(?im)^\s*(?:\d+[.)]?\s*)?'
    r'(CONCLUSIONES|COMENTARIOS(?:\s+Y\s+RECOMENDACIONES)?|RECOMENDACIONES|'
    r'MAQUINADOS?(?:\s+Y\s+RECUPERACIONES)?|RECUPERACIONES|TRABAJOS\s+A\s+REALIZAR)'
    r'\s*:?[ \t]*$'
)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def encode_json(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2) + '\n').encode('utf-8')


def stable_id(value):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, 'hpi-rag-details-v1:' + value))


def normalized_ot(value):
    if value is None or not str(value).strip():
        return None
    normalized = re.sub(r'^OT\s*[-:.]?\s*', '', str(value).strip(), flags=re.I).upper()
    normalized = re.sub(r'\s+', ' ', normalized)
    return str(int(normalized)) if normalized.isdigit() else normalized


def category(heading):
    text = ''.join(c for c in unicodedata.normalize('NFD', heading.upper())
                   if unicodedata.category(c) != 'Mn')
    if text.startswith('CONCLUS'):
        return 'conclusiones'
    if re.match(r'MAQUIN|RECUPER|TRABAJOS', text):
        return 'maquinados_recuperaciones'
    if text.startswith('COMENTARIOS') and 'RECOMENDACIONES' in text:
        return 'comentarios_recomendaciones'
    if text.startswith('COMENTARIOS'):
        return 'comentarios'
    if text.startswith('RECOMENDACIONES'):
        return 'recomendaciones'
    return 'sin_clasificar'


def unique_index(items, key, label):
    result = {}
    for item in items:
        identifier = item[key]
        if identifier in result:
            raise ValueError(f'Duplicate {label}: {identifier}')
        result[identifier] = item
    return result


def evaluation_groups(sources):
    """Union all OT aliases before splitting, including header/file discrepancies."""
    parent = {source['id']: source['id'] for source in sources}

    def find(value):
        while parent[value] != value:
            parent[value] = parent[parent[value]]
            value = parent[value]
        return value

    aliases, source_ots = {}, {}
    for source in sources:
        metadata = source.get('metadata', {})
        ots = sorted({v for v in (normalized_ot(metadata.get('ot_header')),
                                  normalized_ot(metadata.get('ot_filename'))) if v})
        source_ots[source['id']] = ots
        for ot in ots:
            if ot in aliases:
                parent[find(source['id'])] = find(aliases[ot])
            else:
                aliases[ot] = source['id']
    members = {}
    for source in sources:
        members.setdefault(find(source['id']), []).append(source)
    assignments, groups = {}, []
    for documents in members.values():
        ots = sorted({ot for source in documents for ot in source_ots[source['id']]})
        hashes = sorted({source['sha256'] for source in documents})
        key = 'ot:' + '|'.join(ots) if ots else 'sha256:' + '|'.join(hashes)
        digest = sha(key.encode('utf-8'))
        bucket = int(digest[:8], 16) % 100
        split = 'train' if bucket < 70 else 'validation' if bucket < 85 else 'test'
        group_id = stable_id('group:' + key)
        source_ids = sorted(source['id'] for source in documents)
        groups.append(dict(id=group_id, groupKey=key, ots=ots, sourceIds=source_ids,
                           proposedSplit=split, status='propuesta'))
        for source_id in source_ids:
            assignments[source_id] = dict(evaluationGroupId=group_id, proposedSplit=split)
    return assignments, sorted(groups, key=lambda g: g['groupKey']), source_ots


def build_details(seed, corpus):
    sources = sorted(seed['sources'], key=lambda s: (s['sha256'], s['id']))
    source_index = unique_index(sources, 'id', 'source ID')
    unique_index(sources, 'sha256', 'source hash')
    seed_chunks = unique_index(seed['corpus'], 'id', 'seed chunk ID')
    corpus_chunks = unique_index(corpus['chunks'], 'id', 'corpus chunk ID')
    if seed_chunks != corpus_chunks:
        raise ValueError('Seed corpus and corpus-green-v1.json differ')
    assignments, groups, source_ots = evaluation_groups(sources)
    pages, page_index, documents = [], {}, []
    for source in sources:
        if not re.fullmatch(r'[a-f0-9]{64}', source['sha256']):
            raise ValueError('Invalid source SHA-256')
        local_pages = unique_index(source['pages'], 'page', 'page')
        if not local_pages or sorted(local_pages) != list(range(1, len(local_pages) + 1)):
            raise ValueError(f'Non-contiguous or absent pages: {source["id"]}')
        metadata = source.get('metadata', {})
        ot_header, ot_filename = metadata.get('ot_header'), metadata.get('ot_filename')
        documents.append(dict(
            sourceId=source['id'], sha256=source['sha256'], filename=source['filename'],
            otHeader=None if ot_header is None else str(ot_header),
            otFilename=None if ot_filename is None else str(ot_filename),
            ots=source_ots[source['id']],
            otDiscrepancy=bool(normalized_ot(ot_header) and normalized_ot(ot_filename)
                               and normalized_ot(ot_header) != normalized_ot(ot_filename)),
            pageCount=len(local_pages), reviewStatus='pendiente_revision',
            evidence=[{key: image[key] for key in ('id', 'sha256', 'page', 'path', 'mime')}
                      for image in sorted(source.get('evidence', []), key=lambda i: i['id'])],
            **assignments[source['id']],
        ))
        for number, original in sorted(local_pages.items()):
            text = original['text']
            if not isinstance(text, str):
                raise ValueError('Page text must be a string')
            page = dict(sourceId=source['id'], sourceSha256=source['sha256'], page=number,
                        text=text, textSha256=sha(text.encode('utf-8')),
                        reviewStatus='pendiente_revision', **assignments[source['id']])
            pages.append(page)
            page_index[(source['id'], number)] = page
    details = []
    seen_regions = set()

    def add(chunk, supplemental=False):
        source_id, number, payload = chunk['source_id'], chunk['page'], chunk['payload']
        source = source_index.get(source_id)
        page = page_index.get((source_id, number))
        if source is None or page is None:
            raise ValueError(f'Chunk refers to absent source/page: {chunk["id"]}')
        start, end = payload['startOffset'], payload['endOffset']
        if (type(start) is not int or type(end) is not int or
                not 0 <= start < end <= len(page['text'])):
            raise ValueError(f'Invalid offsets: {chunk["id"]}')
        if payload['sourceSha256'] != source['sha256'] or payload['page'] != number:
            raise ValueError(f'Contradictory chunk source/hash/page: {chunk["id"]}')
        if page['text'][start:end] != payload['text']:
            raise ValueError(f'Literal text differs from page at offsets: {chunk["id"]}')
        region = (source_id, number, start)
        if region in seen_regions:
            raise ValueError(f'Duplicate literal region: {chunk["id"]}')
        seen_regions.add(region)
        details.append(dict(
            id=stable_id('detail:' + chunk['id']),
            corpusChunkId=None if supplemental else chunk['id'], sourceId=source_id,
            sourceSha256=source['sha256'], sourceFilename=source['filename'],
            page=number, sourcePageTextSha256=page['textSha256'],
            ots=source_ots[source_id], category=category(payload['heading']),
            originalCategory=chunk['category'], heading=payload['heading'],
            literalText=payload['text'], startOffset=start, endOffset=end,
            reviewStatus='pendiente_revision', extractor=payload.get('extractor', 'literal-headings-v1'),
            extractionLimits=[payload.get('limits') or 'Revisar región y límites contra PDF.'],
            **assignments[source_id],
        ))

    for chunk in sorted(corpus_chunks.values(), key=lambda c: (c['source_id'], c['page'], c['payload']['startOffset'])):
        add(chunk)
    for page in pages:
        matches = list(HEADING.finditer(page['text']))
        for index, match in enumerate(matches):
            if (page['sourceId'], page['page'], match.start()) in seen_regions:
                continue
            end = matches[index + 1].start() if index + 1 < len(matches) else len(page['text'])
            add(dict(
                id=stable_id(f'supplement:{page["sourceSha256"]}:{page["page"]}:{match.start()}'),
                source_id=page['sourceId'], page=page['page'], category=category(match.group(1)),
                payload=dict(
                    sourceSha256=page['sourceSha256'], page=page['page'], heading=match.group(1),
                    text=page['text'][match.start():end], startOffset=match.start(), endOffset=end,
                    extractor='literal-headings-v1.1-supplement',
                    limits='Encabezado omitido por extractor inicial. Región literal; puede incluir pie u otra sección. Revisar contra PDF.',
                ),
            ), supplemental=True)
    details.sort(key=lambda d: (d['sourceSha256'], d['page'], d['startOffset'], d['id']))
    return dict(
        schemaVersion=1, kind='hpi-rag-details', status='pendiente_revision', extractor=VERSION,
        offsetUnit='unicode_code_points',
        capabilities=dict(modelsEnabled=False, embeddingsEnabled=False, externalServicesEnabled=False),
        sourceData=dict(documents=documents, pages=pages, details=details),
        evaluationPlan=dict(
            status='propuesta', groupPolicy='transitive_union_of_header_and_filename_ots_else_sha256',
            splitPolicy='sha256_group_key_first_8_hex_mod_100_train_lt70_validation_lt85_else_test',
            groups=groups,
            limitations=[
                'Partición propuesta; no constituye referencia humana ni evaluación de un modelo.',
                'Excluir del índice de entrenamiento todo el grupo OT de la pregunta de evaluación.',
                'Mantener futuras versiones del documento dentro del mismo grupo; revisar aliases nuevos antes de dividir.',
            ],
        ), proposals=[],
    )


def build_files(data_dir, output_dir):
    data_dir, output_dir = Path(data_dir).resolve(), Path(output_dir).resolve()
    seed_bytes = (data_dir / 'seed.json').read_bytes()
    corpus_bytes = (data_dir / 'corpus-green-v1.json').read_bytes()
    seed, corpus = json.loads(seed_bytes), json.loads(corpus_bytes)
    for source in seed['sources']:
        digest = source['sha256']
        if not re.fullmatch(r'[a-f0-9]{64}', digest):
            raise ValueError('Invalid source SHA-256 path')
        original = data_dir / 'originals' / (digest + '.pdf')
        if sha(original.read_bytes()) != digest:
            raise ValueError(f'Original PDF hash differs: {digest}')
    result = build_details(seed, corpus)
    ot_splits = {}
    for document in result['sourceData']['documents']:
        for ot in document['ots']:
            ot_splits.setdefault(ot, set()).add(document['proposedSplit'])
    cross_ot_leaks = sum(len(splits) > 1 for splits in ot_splits.values())
    if cross_ot_leaks:
        raise ValueError('An OT occurs in more than one evaluation partition')
    output_bytes = encode_json(result)
    details = result['sourceData']['details']
    manifest = dict(
        schemaVersion=1, builder=VERSION, status='pendiente_revision',
        inputHashes={'seed.json': sha(seed_bytes), 'corpus-green-v1.json': sha(corpus_bytes)},
        outputHashes={'details-v1.json': sha(output_bytes)},
        pdfHashesVerified=len(seed['sources']),
        counts=dict(documents=len(result['sourceData']['documents']), pages=len(result['sourceData']['pages']),
                    initialChunks=len(corpus['chunks']), details=len(details),
                    supplementalDetails=sum(d['corpusChunkId'] is None for d in details),
                    evaluationGroups=len(result['evaluationPlan']['groups'])),
        categories=dict(sorted(Counter(d['category'] for d in details).items())),
        documentsByProposedSplit=dict(sorted(Counter(d['proposedSplit'] for d in result['sourceData']['documents']).items())),
        groupsByProposedSplit=dict(sorted(Counter(g['proposedSplit'] for g in result['evaluationPlan']['groups']).items())),
        checks=dict(literalOffsetsVerified=len(details), sourcePageHashesVerified=len(result['sourceData']['pages']),
                    initialChunksPreserved=len(corpus['chunks']), crossOtPartitionLeaks=cross_ot_leaks),
        limits=[
            'Todos los datos y etiquetas están pendientes de revisión; clasificación sólo por encabezados.',
            'No se han ejecutado modelos, embeddings ni búsquedas de red.',
            'El texto conserva negaciones y puntuación; los límites pueden incluir otras secciones o pies.',
        ],
    )
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / 'details-v1.json').write_bytes(output_bytes)
    (output_dir / 'manifest-v1.json').write_bytes(encode_json(manifest))
    return manifest


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data-dir', type=Path, default=Path(__file__).resolve().parent.parent / '.local' / 'data')
    parser.add_argument('--output-dir', type=Path)
    args = parser.parse_args()
    print(json.dumps(build_files(args.data_dir, args.output_dir or args.data_dir / 'rag'), ensure_ascii=True))
