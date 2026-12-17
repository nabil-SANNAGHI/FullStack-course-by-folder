# file: examples/3.11/deploy-app/variants/ca-base/Dockerfile
# Sandbox only: the node image plus the egress proxy's CA certificate.
FROM node:26.14.0-bookworm-slim
COPY ca-bundle.crt /usr/local/share/ca-certificates/ca-bundle.crt
ENV NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/ca-bundle.crt
