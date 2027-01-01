#!/usr/bin/env bash
# Installs the pinned packages of Chapter 5.10 into a NEW mktemp folder (never into the
# repository, never into acme-orders) and prints the folder. The caller removes it.
# Exact versions: course/versions.md. Needs the registry through the agent proxy.
# hono is installed for one run of its own API (P11); @swc/core for one transform (P9);
# the packages of acme-orders that the lab prototype needs come last.
set -eu
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
T=$(mktemp -d)
cd "$T"
echo '{"name":"scratch-5-10","private":true,"type":"module"}' > package.json
npm install --no-audit --no-fund --save-exact --ignore-scripts \
  @nestjs/common@12.8.0 @nestjs/core@12.8.0 @nestjs/platform-express@12.8.0 \
  @nestjs/platform-fastify@12.8.0 @nestjs/testing@12.8.0 @nestjs/terminus@12.2.1 \
  fastify@5.12.10 reflect-metadata@0.2.2 \
  rxjs@7.8.2 typescript@6.0.3 @types/node@26.6.6 @types/express@5.0.6 express@5.3.0 \
  hono@5.0.7 @swc/core@1.16.32 \
  @nestjs/microservices@12.8.0 @nestjs/config@12.1.2 @nestjs/schedule@12.0.5 \
  @nestjs/event-emitter@12.0.4 zod@4.6.7 \
  > "$T/npm-install.log" 2>&1
echo "$T"
