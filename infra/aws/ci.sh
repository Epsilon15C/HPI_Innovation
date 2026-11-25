#!/usr/bin/env bash
set -euo pipefail
mkdir -p .local/validation
rm -f .local/validation/ci-images.json

project="hpi-ci-${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-$$}"
db="$project-db:tested"
api="$project-api:tested"
web="$project-web:tested"
export HPI_DB_PASSWORD="$(openssl rand -hex 32)"
echo "::add-mask::$HPI_DB_PASSWORD"

stage="contratos de infraestructura"
trap 'echo "::error title=CI HPI::Falló $stage"' ERR
python3 -m unittest discover -s infra/aws -p 'test_*.py'

stage="build de PostgreSQL y API"
db_base="postgres:17-alpine@sha256:742f40ea20b9ff2ff31db5458d127452988a2164df9e17441e191f3b72252193"
docker pull "$db_base"
docker tag "$db_base" "$db"
docker build --pull -f backend/Dockerfile.local -t "$api" .

stage="pruebas en PostgreSQL aislado"
fixture="$(python3 infra/aws/ci_fixture.py --root ".local/validation/$project/ci-fixture" --api-image "$api" --db-image "$db")"
test_compose=(docker compose -p "$project" -f compose.yaml -f "$fixture" --profile test)
cleanup() {
  "${test_compose[@]}" logs --no-color test-db > .local/validation/ci-test-db.log 2>&1 || true
  "${test_compose[@]}" down --timeout 8 || true
}
trap cleanup EXIT
"${test_compose[@]}" up -d --no-build --pull never --wait --wait-timeout 60 test-db
"${test_compose[@]}" run --rm --no-deps --pull never api node tests/run-isolated.mjs

stage="build y auditoría web"
docker build --pull -f frontend/Dockerfile.local -t "$web" .

stage="registro de imágenes verificadas"
python3 infra/aws/publish_release.py --record-images "$db" "$api" "$web"
