"""Deploy the verified release for this run, or recover the latest release on schedule."""
import argparse
import json
import os
import re
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

from release import ACCOUNT, BUCKET, DOCUMENT, INSTANCE, REGION, deploy_window, validate_pointer

DELIVERY_SECONDS = 90
# HpiDeployMain runs for up to 1800 seconds. Allow for delivery and status propagation.
WAIT_SECONDS = DELIVERY_SECONDS + 1800 + 30
IN_PROGRESS = {'Pending', 'InProgress', 'Delayed', 'Cancelling'}
TRANSIENT_ERROR = re.compile(
    r'InvocationDoesNotExist|Throttl|ServiceUnavailable|InternalServerError|'
    r'Read timeout|Connect timeout|Could not connect to the endpoint', re.IGNORECASE
)


def aws(*args, one_attempt=False):
    env = {**os.environ, 'AWS_MAX_ATTEMPTS': '1' if one_attempt else '2'}
    result = subprocess.run(
        ['aws', *args, '--region', REGION, '--output', 'json', '--no-cli-pager',
         '--cli-connect-timeout', '5', '--cli-read-timeout', '10'],
        capture_output=True, text=True, check=True, timeout=22, env=env,
    )
    return json.loads(result.stdout)


def summary(message):
    print(message, flush=True)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as handle:
            handle.write(message + '\n')


def direct_pointer(path, commit, run_id):
    pointer = validate_pointer(json.loads(path.read_text(encoding='utf-8')))
    if (pointer['commit'], pointer['runId']) != (commit, run_id):
        raise ValueError('El manifiesto no corresponde a esta ejecución de main')
    return pointer


def latest_pointer():
    result = subprocess.run(
        ['aws', 's3', 'cp', 's3://' + BUCKET + '/latest.json', '-', '--only-show-errors',
         '--region', REGION, '--cli-connect-timeout', '5', '--cli-read-timeout', '10'],
        capture_output=True, text=True, check=True, timeout=22,
    )
    return validate_pointer(json.loads(result.stdout))


def wait_for_command(command, wait_seconds=WAIT_SECONDS):
    deadline = time.monotonic() + wait_seconds
    previous = None
    while time.monotonic() < deadline:
        try:
            result = aws('ssm', 'get-command-invocation', '--command-id', command,
                         '--instance-id', INSTANCE)
        except subprocess.TimeoutExpired:
            status = 'Consulta SSM agotó su tiempo'
        except subprocess.CalledProcessError as error:
            if not TRANSIENT_ERROR.search(error.stderr or ''):
                raise RuntimeError(f'Falló la consulta del comando SSM {command}') from None
            status = 'Consulta SSM transitoria'
        else:
            status = result['Status']
            if status == 'Success' and result.get('ResponseCode') == 0:
                return
            if status not in IN_PROGRESS:
                raise RuntimeError(f"Despliegue SSM {command}: {result.get('StatusDetails') or status} "
                                   f"(código {result.get('ResponseCode')})")
        if status != previous:
            print(f'SSM {command}: {status}', flush=True)
            previous = status
        remaining = deadline - time.monotonic()
        if remaining > 0:
            time.sleep(min(8, remaining))
    raise RuntimeError(f'Se agotó la espera de SSM {command}. Comprueba su estado antes de reintentar.')


def main(release_file):
    if os.environ.get('GITHUB_REF') != 'refs/heads/main':
        raise RuntimeError('Only main may deploy')
    scheduled = os.environ.get('GITHUB_EVENT_NAME') == 'schedule'
    if scheduled != (release_file is None):
        raise ValueError('Solo el horario automático puede reutilizar latest.json')
    if aws('sts', 'get-caller-identity')['Account'] != ACCOUNT:
        raise RuntimeError('Wrong AWS account')
    if not deploy_window(datetime.now(timezone.utc)):
        summary('Despliegue diferido: ventana de 06:00 a 21:40 Perú. Reintento diario a las 06:15.')
        return
    state = aws('ec2', 'describe-instances', '--instance-ids', INSTANCE)['Reservations'][0]['Instances'][0]['State']['Name']
    if state != 'running':
        summary(f'Despliegue diferido: EC2 {state}. Reintento diario a las 06:15 Perú.')
        return
    pointer = latest_pointer() if scheduled else direct_pointer(
        release_file, os.environ['GITHUB_SHA'], os.environ['GITHUB_RUN_ID'] + '-' + os.environ['GITHUB_RUN_ATTEMPT']
    )
    try:
        response = aws(
            'ssm', 'send-command', '--document-name', DOCUMENT, '--instance-ids', INSTANCE,
            '--parameters', json.dumps({'Commit': [pointer['commit']], 'RunId': [pointer['runId']],
                                        'BundleSha256': [pointer['sha256']]}),
            '--timeout-seconds', str(DELIVERY_SECONDS), '--comment',
            'GitHub main release ' + pointer['commit'], one_attempt=True,
        )
    except (subprocess.TimeoutExpired, subprocess.CalledProcessError):
        raise RuntimeError(f'SSM no confirmó el envío de {pointer["runId"]}. '
                           'Comprueba si existe un comando de esa release antes de reintentar.') from None
    command = response['Command']['CommandId']
    summary('SSM: ' + command + ' · commit ' + pointer['commit'])
    try:
        wait_for_command(command)
    except RuntimeError as error:
        summary(str(error))
        raise
    summary('Desplegado y saludable: ' + pointer['commit'] + ' · ' + pointer['runId'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--release-file', type=Path)
    main(parser.parse_args().release_file)
