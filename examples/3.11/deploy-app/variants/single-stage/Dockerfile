# file: examples/3.11/deploy-app/variants/single-stage/Dockerfile
ARG BASE_IMAGE=node:26.14.0-bookworm-slim
FROM ${BASE_IMAGE}
WORKDIR /app
COPY . .
RUN npm ci && npm run build
CMD ["npm", "start"]
