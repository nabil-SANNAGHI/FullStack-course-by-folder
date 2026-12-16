# file: examples/3.11/deploy-app/variants/secret/Dockerfile
FROM node:26.14.0-bookworm-slim
RUN --mount=type=secret,id=npm_token echo "token bytes: $(wc -c < /run/secrets/npm_token)"
