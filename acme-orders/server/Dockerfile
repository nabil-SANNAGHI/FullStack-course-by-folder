# file: acme-orders/server/Dockerfile
# Build from acme-orders/:  docker build -f server/Dockerfile -t acme-orders-server .
# The tag names the version; the digest pins the bytes (course/versions.md).
ARG NODE_VERSION=26.14.0
ARG DIGEST=sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c
ARG BASE_IMAGE=node:${NODE_VERSION}-bookworm-slim@${DIGEST}

FROM ${BASE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM ${BASE_IMAGE} AS runner
WORKDIR /app
ENV DATA_DIR=/data PORT=3000 HOST=0.0.0.0
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY server/bin ./server/bin
COPY server/src ./server/src
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", \
  "fetch(`http://127.0.0.1:${process.env.PORT}/livez`).then(r=>process.exit(+!r.ok))"]
# 75 is a measured example (Section 4.11.8), not a rule: measure with your limit.
CMD ["node", "--max-old-space-size-percentage=75", "server/bin/serve-prod.mts"]
