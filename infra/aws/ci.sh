#!/usr/bin/env bash
set -euo pipefail
mkdir -p .local/validation
export HPI_DB_PASSWORD="$(openssl rand -hex 32)"
export HPI_RAG_ADMIN_KEY="$(openssl rand -hex 32)"
echo "::add-mask::$HPI_DB_PASSWORD"
echo "::add-mask::$HPI_RAG_ADMIN_KEY"
python3 -m unittest discover -s infra/aws -p 'test_*.py'
docker compose build db api
fixture="$(python3 infra/aws/ci_fixture.py)"
test_compose=(docker compose -p hpi-ci-tests -f compose.yaml -f "$fixture" --profile test)
cleanup() {
  "${test_compose[@]}" logs --no-color test-db > .local/validation/ci-test-db.log 2>&1 || true
  "${test_compose[@]}" rm -s -f test-db
}
trap cleanup EXIT
"${test_compose[@]}" up -d --wait test-db
"${test_compose[@]}" run --rm --no-deps api node tests/run-isolated.mjs
docker build --target audit -f frontend/Dockerfile.local -t hpi-web-audit-ci .
docker run --rm --network none hpi-web-audit-ci
docker build -f frontend/Dockerfile.local -t hpi-web-ci .
