"""Record the CI images and publish those exact image IDs from main."""
import argparse
import json
import os
import re
import subprocess
from pathlib import Path

from release import ACCOUNT, REGION, REGISTRY, BUCKET, SERVICES, package

RECEIPT = Path('.local/validation/ci-images.json')


def run(args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


def record_images(tags):
    commit = run(['git', 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
    images = {
        service: run(['docker', 'image', 'inspect', '--format', '{{.Id}}', tag],
                     capture_output=True, text=True).stdout.strip()
        for service, tag in zip(SERVICES, tags, strict=True)
    }
    RECEIPT.parent.mkdir(parents=True, exist_ok=True)
    RECEIPT.write_text(json.dumps({'commit': commit, 'images': images}), encoding='utf-8')


def read_tested_images(path, commit):
    record = json.loads(path.read_text(encoding='utf-8'))
    if record.get('commit') != commit:
        raise ValueError('El recibo de CI pertenece a otro commit')
    images = record.get('images', {})
    if set(images) != set(SERVICES):
        raise ValueError('CI debe verificar las tres imágenes')
    for service, image_id in images.items():
        if not isinstance(image_id, str) or not re.fullmatch(r'sha256:[a-f0-9]{64}', image_id):
            raise ValueError('Identificador de imagen no verificado: ' + service)
    return images


def summary(message):
    print(message, flush=True)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as output:
            output.write(message + '\n')


def publish():
    if os.environ.get('GITHUB_REF') != 'refs/heads/main':
        raise RuntimeError('Only main can publish releases')
    commit = os.environ['GITHUB_SHA']
    run_id = os.environ['GITHUB_RUN_ID'] + '-' + os.environ['GITHUB_RUN_ATTEMPT']
    tag = commit + '-' + run_id
    tested = read_tested_images(RECEIPT, commit)
    head = run(['gh', 'api', 'repos/' + os.environ['GITHUB_REPOSITORY'] + '/git/ref/heads/main',
                '--jq', '.object.sha'], capture_output=True, text=True, timeout=25).stdout.strip()
    if head != commit:
        summary('Publicación omitida: ' + commit + ' fue reemplazado por ' + head + ' en main.')
        return
    identity = json.loads(run(['aws', 'sts', 'get-caller-identity', '--output', 'json'],
                              capture_output=True, text=True).stdout)
    if identity['Account'] != ACCOUNT:
        raise RuntimeError('Wrong AWS account')
    password = run(['aws', 'ecr', 'get-login-password', '--region', REGION],
                   capture_output=True, text=True).stdout
    run(['docker', 'login', '--username', 'AWS', '--password-stdin', REGISTRY], input=password, text=True)

    images = {}
    for service, image_id in tested.items():
        repository = 'hpi/' + service
        uri = REGISTRY + '/' + repository
        run(['docker', 'tag', image_id, uri + ':' + tag])
        run(['docker', 'push', uri + ':' + tag])
        details = json.loads(run(['aws', 'ecr', 'describe-images', '--repository-name', repository,
                                  '--image-ids', 'imageTag=' + tag, '--region', REGION, '--output', 'json'],
                                 capture_output=True, text=True).stdout)
        images[service] = uri + '@' + details['imageDetails'][0]['imageDigest']

    directory = Path('.local/release')
    directory.mkdir(parents=True, exist_ok=True)
    archive = directory / 'release.tar.gz'
    pointer = package(commit, run_id, images, Path('infra/aws/compose.production.yaml'), archive)
    pointer_file = directory / 'pointer.json'
    pointer_file.write_text(json.dumps(pointer), encoding='utf-8')
    for source, key in [(archive, 'releases/' + commit + '/' + run_id + '.tar.gz'), (pointer_file, 'latest.json')]:
        run(['aws', 's3', 'cp', str(source), 's3://' + BUCKET + '/' + key,
             '--sse', 'AES256', '--only-show-errors', '--region', REGION])
    summary('Release publicada: ' + commit + ' · ' + run_id)
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as output:
            output.write('published=true\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--record-images', nargs=3, metavar=('DB', 'API', 'WEB'))
    args = parser.parse_args()
    if args.record_images:
        record_images(args.record_images)
    else:
        publish()
