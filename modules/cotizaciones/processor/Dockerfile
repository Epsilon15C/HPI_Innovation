FROM node:24-bookworm-slim@sha256:55fb5f5a527ea2c5c4a95f963e48ef90aa38c7b346054fdc8ee9957a2b55d205
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv ffmpeg poppler-utils tesseract-ocr tesseract-ocr-spa tesseract-ocr-eng espeak-ng fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY processor/requirements.txt /app/processor/requirements.txt
RUN python3 -m venv /opt/processor && /opt/processor/bin/pip install --no-cache-dir -r /app/processor/requirements.txt
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY src ./src
COPY contracts ./contracts
COPY processor ./processor
COPY tests/model-contract.test.ts ./tests/model-contract.test.ts
RUN npm run contract:check
ENV PATH="/opt/processor/bin:$PATH" PYTHONUNBUFFERED=1 HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1
USER node
CMD ["node","--import","tsx","processor/runner.ts"]
