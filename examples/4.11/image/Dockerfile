# file: examples/4.11/image/Dockerfile
ARG DIGEST=sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c
FROM node:26.14.0-bookworm-slim@${DIGEST}
WORKDIR /app
COPY health-app.mts check.mts ./
USER node
HEALTHCHECK --interval=1s --timeout=2s --start-period=1s --retries=2 \
  CMD ["node", "check.mts"]
CMD ["node", "health-app.mts"]
