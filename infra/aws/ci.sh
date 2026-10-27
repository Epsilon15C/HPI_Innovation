#!/usr/bin/env bash
set -euo pipefail
mkdir -p .local/validation
export HPI_DB_PASSWORD="$(openssl rand -hex 32)"
export HPI_RAG_ADMIN_KEY="$(openssl rand -hex 32)"
echo "::add-mask::$HPI_DB_PASSWORD"
echo "::add-mask::$HPI_RAG_ADMIN_KEY"
python3 -m unittest discover -s infra/aws -p 'test_*.py'
docker compose build db api
cleanup() {
  docker compose --profile test logs --no-color test-db > .local/validation/ci-test-db.log 2>&1 || true
  docker compose --profile test rm -s -f test-db
}
trap cleanup EXIT
docker compose --profile test up -d --wait test-db
docker compose --profile test run --rm --no-deps api node tests/run-isolated.mjs
docker build --target audit -f frontend/Dockerfile.local -t hpi-web-audit-ci .
docker run --rm --network none hpi-web-audit-ci
docker build -f frontend/Dockerfile.local -t hpi-web-ci .
