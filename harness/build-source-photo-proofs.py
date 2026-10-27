"""Index verified local derivative manifests; never infer a source from OT or names."""
import argparse
import hashlib
import json
import os
import re
import tempfile
import time
import uuid
from pathlib import Path


def sha(data):
    return hashlib.sha256(data).hexdigest()


def validate(value):
    if set(value) != {'schemaVersion', 'entries'} or value['schemaVersion'] != 1 or not isinstance(value['entries'], list) or len(value['entries']) > 5000:
        raise ValueError('Indice de procedencia invalido')
    for entry in value['entries']:
        if set(entry) != {'sourceId', 'sourceSha256', 'photoSha256', 'page', 'manifestSha256', 'assetName'}:
            raise ValueError('Campos de procedencia invalidos')
        if str(uuid.UUID(entry['sourceId'])) != entry['sourceId'] or any(not re.fullmatch('[a-f0-9]{64}', entry[k]) for k in ['sourceSha256', 'photoSha256', 'manifestSha256']):
            raise ValueError('Identidad o hash invalidos')
        if type(entry['page']) is not int or not 1 <= entry['page'] <= 100000 or not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}\.(png|jpe?g)', entry['assetName']):
            raise ValueError('Pagina o nombre de imagen invalido')


def build(manifests, data_dir, output):
    data_dir, output = Path(data_dir).resolve(), Path(output).resolve()
    if not output.is_relative_to(data_dir) or output.parent != data_dir:
        raise ValueError('El indice debe estar directamente dentro de DATA_DIR')
    result = json.loads(output.read_text(encoding='utf-8')) if output.exists() else {'schemaVersion': 1, 'entries': []}
    validate(result)
    original_count = len(result['entries'])
    for manifest_path in manifests:
        manifest_path = Path(manifest_path).resolve()
        if not manifest_path.is_relative_to(data_dir):
            raise ValueError('Manifiesto fuera de DATA_DIR')
        raw = manifest_path.read_bytes()
        manifest = json.loads(raw)
        content, source_sha = manifest['content'], manifest['sourceSha256']
        source_id = str(uuid.UUID(content['sourceId']))
        if manifest['schemaVersion'] != 1 or not re.fullmatch('[a-f0-9]{64}', source_sha):
            raise ValueError('Manifiesto de origen invalido')
        original = data_dir / 'originals' / (source_sha + '.pdf')
        if sha(original.read_bytes()) != source_sha:
            raise ValueError('El PDF original no coincide')
        if content.get('sourceSha256', source_sha) != source_sha or content.get('sourceDocument', {}).get('id', source_id) != source_id or content.get('sourceDocument', {}).get('sha256', source_sha) != source_sha:
            raise ValueError('Identidades de documento contradictorias')
        hashes = json.loads((manifest_path.parent / 'asset-hashes.json').read_text(encoding='utf-8'))
        base = manifest['assetsBase']
        if not base.startswith('/api/local/') or not base.endswith('/'):
            raise ValueError('Base de recursos no local')
        photos = [content.get('recepcionFoto')] + [p for c in content.get('componentesEvaluados', []) for p in c.get('fotos', [])] + content.get('galeriaFotos', [])
        for photo in filter(None, photos):
            url = photo.get('dataUrl', '')
            if not url.startswith(base):
                continue  # Other images have no derivative claim in this manifest.
            name = url[len(base):]
            if not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}\.(png|jpe?g)', name):
                raise ValueError('Ruta de imagen no admitida')
            file = manifest_path.parent / name
            if not file.resolve().is_relative_to(manifest_path.parent):
                raise ValueError('Imagen fuera del manifiesto')
            image_sha = sha(file.read_bytes())
            if hashes.get(name) != image_sha:
                raise ValueError('La imagen no coincide con su recibo')
            page = photo.get('sourcePage')
            if page is None:
                match = re.search(r'página\s+([1-9][0-9]*)$', photo.get('nombre', ''))
                if not match:
                    raise ValueError('Falta pagina explicita de la imagen')
                page = int(match.group(1))
            result['entries'].append({'sourceId': source_id, 'sourceSha256': source_sha, 'photoSha256': image_sha, 'page': page, 'manifestSha256': sha(raw), 'assetName': name})
    unique = {json.dumps(e, sort_keys=True): e for e in result['entries']}
    result['entries'] = [unique[k] for k in sorted(unique)]
    validate(result)
    encoded = (json.dumps(result, sort_keys=True, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    if len(encoded) > 2_000_000:
        raise ValueError('Indice demasiado grande')
    if output.exists() and output.read_bytes() == encoded:
        return {'entries': len(result['entries']), 'added': 0, 'reused': True}
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=data_dir, prefix='source-proof-', suffix='.tmp', delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(encoded)
            stream.flush()
            os.fsync(stream.fileno())
        for attempt in range(5):
            try:
                os.replace(temporary, output)
                break
            except PermissionError:
                if attempt == 4:
                    raise
                time.sleep(.1)
    finally:
        if temporary and temporary.exists():
            temporary.unlink()
    return {'entries': len(result['entries']), 'added': len(result['entries']) - original_count, 'reused': False}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--manifest', type=Path, action='append', required=True)
    parser.add_argument('--data-dir', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    arguments = parser.parse_args()
    print(json.dumps(build(arguments.manifest, arguments.data_dir, arguments.output)))
