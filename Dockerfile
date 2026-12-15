FROM node:24-bookworm-slim AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app/backend
ENV NODE_ENV=production
COPY backend/package*.json ./
RUN npm ci --omit=dev && mkdir -p uploads && chown node:node uploads
COPY backend/src ./src
COPY --from=web /web/dist /app/frontend/dist
CMD ["node", "src/container.js"]
