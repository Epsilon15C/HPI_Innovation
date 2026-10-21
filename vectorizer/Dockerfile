FROM node:22-bookworm-slim
WORKDIR /app
COPY vectorizer/package*.json ./
RUN npm ci --ignore-scripts
COPY vectorizer/tsconfig.json ./
COPY vectorizer/src ./src
RUN npm run build
ENV MODEL_CACHE=/models
EXPOSE 3001
CMD ["node","dist/server.js"]
