FROM node:24-bookworm-slim@sha256:55fb5f5a527ea2c5c4a95f963e48ef90aa38c7b346054fdc8ee9957a2b55d205 AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json vite.config.ts index.html ./
COPY src ./src
COPY public ./public
COPY contracts ./contracts
COPY tests ./tests
RUN npm run build
FROM node:24-bookworm-slim@sha256:55fb5f5a527ea2c5c4a95f963e48ef90aa38c7b346054fdc8ee9957a2b55d205
ENV NODE_ENV=production PORT=4310 STATIC_DIR=/app/dist
WORKDIR /app
COPY --from=build --chown=node:node /app /app
USER node
EXPOSE 4310
CMD ["node","--import","tsx","src/server/index.ts"]
