#!/usr/bin/env bash
# Installs the pinned packages of Chapter 5.8 into a NEW mktemp folder (never into the
# repository, never into acme-orders) and prints the folder. The caller removes it.
# Exact versions: course/versions.md. Needs the registry through the agent proxy.
set -eu
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
T=$(mktemp -d)
cd "$T"
echo '{"name":"scratch-5-8","private":true,"type":"module"}' > package.json
npm install --no-audit --no-fund --save-exact --ignore-scripts \
  @nestjs/common@12.8.0 @nestjs/core@12.8.0 @nestjs/platform-express@12.8.0 \
  @nestjs/testing@12.8.0 @nestjs/config@12.1.2 reflect-metadata@0.2.2 rxjs@7.8.2 \
  zod@4.6.7 typescript@6.0.3 @types/node@26.6.6 @types/express@5.0.6 express@5.3.0 \
  @nestjs/schedule@12.0.5 @nestjs/event-emitter@12.0.4 \
  bullmq@6.9.11 @nestjs/bullmq@12.1.0 ioredis@6.2.0 > "$T/npm-install.log" 2>&1
echo "$T"
