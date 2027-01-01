# file: acme-orders/api-nest/Dockerfile
# Build from acme-orders/:  docker build -f api-nest/Dockerfile -t acme-orders-nest .
# Three stages: build (tsc, with the dev dependencies), deps (production dependencies
# only) and runner (what ships: node_modules, the compiled app, the core's source that
# the package name "acme-orders" resolves to). The base image is server/Dockerfile's.
ARG NODE_VERSION=26.14.0
ARG DIGEST=sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c
ARG BASE_IMAGE=node:${NODE_VERSION}-bookworm-slim@${DIGEST}

FROM ${BASE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY tsconfig.json ./
COPY src ./src
COPY server ./server
COPY api-express ./api-express
COPY api-nest ./api-nest
RUN npm run build:nest

FROM ${BASE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

FROM ${BASE_IMAGE} AS runner
WORKDIR /app
ENV DATA_DIR=/data PORT=3000 HOST=0.0.0.0
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY --from=build /app/api-nest/dist ./api-nest/dist
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", \
  "fetch(`http://127.0.0.1:${process.env.PORT}/livez`).then(r=>process.exit(+!r.ok))"]
CMD ["node", "--max-old-space-size-percentage=75", \
  "api-nest/dist/api-nest/bin/serve-nest.mjs"]
